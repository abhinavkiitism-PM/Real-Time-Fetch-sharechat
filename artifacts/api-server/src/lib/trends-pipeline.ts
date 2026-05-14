import { db } from "@workspace/db";
import { trendCacheTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";
import { fetchIndiaLatestNews, fetchNewsByKeyword, type NewsDataArticle } from "./newsdata";
import { rankTrendsWithAI, generateTrendSummary, type RankedTrend } from "./ai-ranker";

const CACHE_TTL_MINUTES = 15; // Refresh every 15 minutes for real-time feel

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

export async function fetchTrendingTags(params: {
  limit?: number;
  category?: string;
  lang?: string;
}): Promise<CachedTrendsData> {
  const cacheKey = `trends:${params.category ?? "all"}:${params.lang ?? "both"}`;
  const cached = await getCached<CachedTrendsData>(cacheKey);
  if (cached) {
    logger.info({ cacheKey }, "Returning cached trends");
    return cached;
  }

  logger.info("Fetching fresh trending data from NewsData.io");

  // Fetch sequentially to avoid rate limits — free plan is strict
  const categories = ["top", "sports", "entertainment", "politics"];
  const allArticles: NewsDataArticle[] = [];
  for (const cat of categories) {
    const articles = await fetchIndiaLatestNews({ category: cat, size: 10 });
    allArticles.push(...articles);
    // Small delay between requests to avoid 429
    await new Promise((r) => setTimeout(r, 300));
  }
  // Remove duplicates by article_id
  const seen = new Set<string>();
  const uniqueArticles = allArticles.filter((a) => {
    if (seen.has(a.article_id)) return false;
    seen.add(a.article_id);
    return true;
  });

  logger.info({ count: uniqueArticles.length }, "Fetched articles from NewsData");

  const ranked = await rankTrendsWithAI(uniqueArticles);

  // Filter by category if requested
  let filtered = ranked;
  if (params.category && params.category !== "all") {
    filtered = ranked.filter((t) => t.category === params.category);
  }

  const limit = params.limit ?? 15;
  const trends = filtered.slice(0, limit);

  const data: CachedTrendsData = {
    trends,
    fetchedAt: new Date().toISOString(),
    totalCount: filtered.length,
  };

  await setCache(cacheKey, data, CACHE_TTL_MINUTES);
  return data;
}

export async function fetchTrendDetail(trendId: string, lang?: string): Promise<CachedDetailData | null> {
  const cacheKey = `detail:${trendId}`;
  const cached = await getCached<CachedDetailData>(cacheKey);
  if (cached) return cached;

  // First get the trend from the trends cache
  const trendsData = await fetchTrendingTags({ lang });
  const trend = trendsData.trends.find((t) => t.id === trendId);
  if (!trend) return null;

  // Fetch related articles
  const searchQuery = trend.tagEn.replace("#", "");
  const articles = await fetchNewsByKeyword(searchQuery, 10);

  // Generate AI summary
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
