import { db } from "@workspace/db";
import { trendCacheTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";
import { fetchIndiaLatestNews, fetchNewsByKeyword, type NewsDataArticle } from "./newsdata";
import { fetchGoogleTrendsIndia } from "./google-trends";
import { rankTrendsWithAI, generateTrendSummary, type RankedTrend } from "./ai-ranker";

const CACHE_TTL_MINUTES = 15;
const DETAIL_CACHE_TTL_MINUTES = 60; // details survive 4× main cache rotations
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

/** Cached articles only — stored during main pipeline, no AI summary yet */
interface CachedArticlesData {
  articles: NewsDataArticle[];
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

/**
 * Given a trend, find the best articles for it from the already-fetched pool.
 * Falls back to a keyword search if the pool has nothing useful.
 */
async function resolveArticlesForTrend(
  trend: RankedTrend,
  articlePool: NewsDataArticle[],
  preAssignedIndices: number[]
): Promise<NewsDataArticle[]> {
  // 1. Use AI-assigned article indices from the ranking step
  if (preAssignedIndices.length > 0) {
    const assigned = preAssignedIndices
      .map((i) => articlePool[i])
      .filter(Boolean);
    if (assigned.length >= 1) return assigned;
  }

  // 2. Keyword match against the pool using ID words + description keywords
  const idWords = trend.id.replace(/_/g, " ").toLowerCase();
  const descWords = trend.descriptionEn.toLowerCase().split(/\s+/).slice(0, 5).join(" ");
  const combined = `${idWords} ${descWords}`;

  const keywords = combined
    .replace(/[#\-_]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3);

  const matched = articlePool.filter((a) => {
    const title = a.title.toLowerCase();
    return keywords.some((kw) => title.includes(kw));
  });

  if (matched.length >= 1) return matched.slice(0, 8);

  // 3. Fallback: NewsData keyword search using the trend description
  const query = trend.id.replace(/_/g, " ").slice(0, 40);
  const fetched = await fetchNewsByKeyword(query, 8);
  return fetched;
}

async function fetchAndRankFresh(): Promise<CachedTrendsData> {
  logger.info("Fetching fresh signals from NewsData.io + Google Trends");

  // Google Trends RSS + first NewsData category in parallel
  const [googleTrends, topArticles] = await Promise.all([
    fetchGoogleTrendsIndia(),
    fetchIndiaLatestNews({ category: "top", size: 10 }),
  ]);

  // Remaining NewsData categories sequentially (free plan rate limit)
  const categories = ["sports", "entertainment", "politics"];
  const allArticles: NewsDataArticle[] = [...topArticles];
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

  const { trends: ranked, articleMap } = await rankTrendsWithAI(uniqueArticles, googleTrends);

  const data: CachedTrendsData = {
    trends: ranked,
    fetchedAt: new Date().toISOString(),
    totalCount: ranked.length,
  };

  // Cache full batch + individual trend lookups
  await setCache(MAIN_CACHE_KEY, data, CACHE_TTL_MINUTES);
  await Promise.all(
    ranked.map((t) => setCache(`trend:${t.id}`, t, DETAIL_CACHE_TTL_MINUTES))
  );

  // Pre-populate article caches for all 20 trends (no extra API calls for AI-assigned ones)
  // This runs in the background so the response isn't blocked
  void prePopulateArticleCaches(ranked, uniqueArticles, articleMap);

  logger.info({ count: ranked.length }, "Trends cached");
  return data;
}

/** Fire-and-forget: pre-fetch + cache articles for all 20 trends */
async function prePopulateArticleCaches(
  trends: RankedTrend[],
  articlePool: NewsDataArticle[],
  articleMap: Map<string, number[]>
): Promise<void> {
  logger.info("Pre-populating article caches for all trends");

  for (const trend of trends) {
    try {
      // Skip if detail cache already exists (e.g. user already clicked)
      const existingDetail = await getCached<CachedDetailData>(`detail:${trend.id}`);
      if (existingDetail) continue;

      const assigned = articleMap.get(trend.id) ?? [];
      const articles = await resolveArticlesForTrend(trend, articlePool, assigned);

      // Store articles cache — detail page reads this before generating AI summary
      await setCache(`articles:${trend.id}`, { articles } satisfies CachedArticlesData, DETAIL_CACHE_TTL_MINUTES);

      // Small delay between any fallback newsdata calls to respect rate limits
      if (assigned.length === 0) {
        await new Promise((r) => setTimeout(r, 400));
      }
    } catch (err) {
      logger.warn({ err, trendId: trend.id }, "Failed to pre-populate articles for trend");
    }
  }

  logger.info("Article pre-population complete");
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
  // 1. Full detail cache (includes AI summary) — fastest path
  const cached = await getCached<CachedDetailData>(`detail:${trendId}`);
  if (cached) return cached;

  // 2. Resolve the trend object
  const trendsData = await fetchTrendingTags({ lang });
  let trend = trendsData.trends.find((t) => t.id === trendId);
  if (!trend) {
    trend = await getCached<RankedTrend>(`trend:${trendId}`) ?? undefined;
  }
  if (!trend) return null;

  // 3. Get articles — prefer pre-populated cache, fallback to live search
  let articles: NewsDataArticle[] = [];
  const cachedArticles = await getCached<CachedArticlesData>(`articles:${trendId}`);
  if (cachedArticles && cachedArticles.articles.length > 0) {
    articles = cachedArticles.articles;
    logger.info({ trendId, count: articles.length }, "Using pre-populated articles");
  } else {
    // Fallback: search using readable query (ID words beat camelCase hashtag)
    const query = trendId.replace(/_/g, " ").slice(0, 40);
    articles = await fetchNewsByKeyword(query, 8);
    logger.info({ trendId, count: articles.length }, "Fetched articles via keyword search");
  }

  // 4. Generate AI summary
  const { summaryHi, summaryEn, relatedTags } = await generateTrendSummary(trend, articles);

  const data: CachedDetailData = {
    trend,
    articles,
    aiSummaryHi: summaryHi,
    aiSummaryEn: summaryEn,
    relatedTags,
  };

  await setCache(`detail:${trendId}`, data, DETAIL_CACHE_TTL_MINUTES);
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
