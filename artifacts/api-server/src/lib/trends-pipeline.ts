import { db } from "@workspace/db";
import { trendCacheTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";
import { fetchIndiaLatestNews, fetchNewsByKeyword, type NewsDataArticle } from "./newsdata";
import { fetchGoogleTrendsIndia } from "./google-trends";
import { rankTrendsWithAI, generateTrendSummary, type RankedTrend } from "./ai-ranker";

const CACHE_TTL_MINUTES = 15;
const MAIN_CACHE_KEY = "trends:all:both";

interface CachedTrendsData {
  trends: RankedTrend[];
  fetchedAt: string;
  totalCount: number;
}

interface CachedDetailData {
  trend: RankedTrend;
  articles: NewsDataArticle[];
  aiSummaryHi: string;
  aiSummaryEn: string;
  relatedTags: string[];
}

async function getCached<T>(key: string): Promise<T | null> {
  try {
    const [row] = await db
      .select()
      .from(trendCacheTable)
      .where(eq(trendCacheTable.cacheKey, key));
    if (!row) return null;
    if (new Date(row.expiresAt) < new Date()) return null;
    return row.data as T;
  } catch {
    return null;
  }
}

async function setCache(key: string, data: unknown, ttlMinutes: number): Promise<void> {
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);
  try {
    await db
      .insert(trendCacheTable)
      .values({ cacheKey: key, data, expiresAt })
      .onConflictDoUpdate({
        target: trendCacheTable.cacheKey,
        set: { data, expiresAt, createdAt: new Date() },
      });
  } catch (err) {
    logger.warn({ err }, "Failed to set cache");
  }
}

async function fetchAndRankFresh(): Promise<CachedTrendsData> {
  logger.info("Fetching fresh signals from NewsData.io + Google Trends");

  // Fetch NewsData (sequential — free plan rate limit) and Google Trends RSS in parallel
  const [googleTrends, ...newsResults] = await Promise.all([
    fetchGoogleTrendsIndia(),
    fetchIndiaLatestNews({ category: "top", size: 10 }),
    // small delay shims handled per-call below
  ]);

  // Remaining NewsData categories sequentially after the first parallel fetch
  const categories = ["sports", "entertainment", "politics"];
  const allArticles: NewsDataArticle[] = [...(newsResults[0] ?? [])];
  for (const cat of categories) {
    await new Promise((r) => setTimeout(r, 300));
    const articles = await fetchIndiaLatestNews({ category: cat, size: 10 });
    allArticles.push(...articles);
  }

  // Deduplicate by article_id
  const seen = new Set<string>();
  const uniqueArticles = allArticles.filter((a) => {
    if (seen.has(a.article_id)) return false;
    seen.add(a.article_id);
    return true;
  });

  logger.info({ newsCount: uniqueArticles.length, googleCount: googleTrends.length }, "Signals merged");

  const ranked = await rankTrendsWithAI(uniqueArticles, googleTrends);

  const data: CachedTrendsData = {
    trends: ranked,
    fetchedAt: new Date().toISOString(),
    totalCount: ranked.length,
  };

  // Cache the full batch AND each trend individually so detail lookups
  // survive main-cache rotations (IDs change every 15 min with AI)
  await setCache(MAIN_CACHE_KEY, data, CACHE_TTL_MINUTES);
  await Promise.all(
    ranked.map((t) => setCache(`trend:${t.id}`, t, CACHE_TTL_MINUTES * 4))
  );
  logger.info({ count: ranked.length }, "Trends cached");
  return data;
}

/** Pre-warm the cache on server startup so the first user request is instant. */
export async function prewarmCache(): Promise<void> {
  const cached = await getCached<CachedTrendsData>(MAIN_CACHE_KEY);
  if (cached) {
    logger.info("Cache already warm — skipping prewarm");
    return;
  }
  logger.info("Pre-warming trends cache...");
  try {
    await fetchAndRankFresh();
  } catch (err) {
    logger.warn({ err }, "Prewarm failed — first request will trigger fresh fetch");
  }
}

export async function fetchTrendingTags(params: {
  limit?: number;
  category?: string;
  lang?: string;
}): Promise<CachedTrendsData> {
  // Always use the single shared cache key for the full 20-trend set
  const cached = await getCached<CachedTrendsData>(MAIN_CACHE_KEY);
  if (cached) {
    logger.info("Returning cached trends");
    let filtered = cached.trends;
    if (params.category && params.category !== "all") {
      filtered = filtered.filter((t) => t.category === params.category);
    }
    return {
      trends: filtered.slice(0, params.limit ?? 20),
      fetchedAt: cached.fetchedAt,
      totalCount: filtered.length,
    };
  }

  const data = await fetchAndRankFresh();

  let filtered = data.trends;
  if (params.category && params.category !== "all") {
    filtered = filtered.filter((t) => t.category === params.category);
  }

  return {
    trends: filtered.slice(0, params.limit ?? 20),
    fetchedAt: data.fetchedAt,
    totalCount: filtered.length,
  };
}

export async function fetchTrendDetail(trendId: string, lang?: string): Promise<CachedDetailData | null> {
  const cacheKey = `detail:${trendId}`;
  const cached = await getCached<CachedDetailData>(cacheKey);
  if (cached) return cached;

  // Look in the main trends batch first; fall back to the per-trend cache
  // (survives main-cache rotations where IDs change every 15 min)
  const trendsData = await fetchTrendingTags({ lang });
  let trend = trendsData.trends.find((t) => t.id === trendId);
  if (!trend) {
    trend = await getCached<RankedTrend>(`trend:${trendId}`) ?? undefined;
  }
  if (!trend) return null;

  const searchQuery = trend.tagEn.replace("#", "");
  const articles = await fetchNewsByKeyword(searchQuery, 10);
  const { summaryHi, summaryEn, relatedTags } = await generateTrendSummary(trend, articles);

  const data: CachedDetailData = {
    trend,
    articles,
    aiSummaryHi: summaryHi,
    aiSummaryEn: summaryEn,
    relatedTags,
  };

  await setCache(cacheKey, data, CACHE_TTL_MINUTES);
  return data;
}

export async function fetchCategories(): Promise<Array<{ category: string; categoryHi: string; count: number }>> {
  const cacheKey = "categories";
  const cached = await getCached<Array<{ category: string; categoryHi: string; count: number }>>(cacheKey);
  if (cached) return cached;

  const trendsData = await fetchTrendingTags({});
  const categoryMap: Record<string, { categoryHi: string; count: number }> = {};
  for (const trend of trendsData.trends) {
    if (!categoryMap[trend.category]) {
      categoryMap[trend.category] = { categoryHi: trend.categoryHi, count: 0 };
    }
    categoryMap[trend.category].count++;
  }

  const categories = Object.entries(categoryMap).map(([category, { categoryHi, count }]) => ({
    category,
    categoryHi,
    count,
  }));

  await setCache(cacheKey, categories, CACHE_TTL_MINUTES);
  return categories;
}

export async function fetchTrendsSummary() {
  const trendsData = await fetchTrendingTags({});
  const topTrend = trendsData.trends[0];
  const catCounts: Record<string, number> = {};
  for (const t of trendsData.trends) {
    catCounts[t.category] = (catCounts[t.category] ?? 0) + 1;
  }
  const hotCategories = Object.entries(catCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([c]) => c);

  return {
    topTrend,
    totalTrends: trendsData.totalCount,
    hotCategories,
    lastUpdated: trendsData.fetchedAt,
  };
}
