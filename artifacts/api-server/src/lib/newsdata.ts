import { logger } from "./logger";

const NEWSDATA_API_KEY = process.env.NEWSDATA_API_KEY;
const NEWSDATA_BASE = "https://newsdata.io/api/1";

export interface NewsDataArticle {
  article_id: string;
  title: string;
  link: string;
  keywords: string[] | null;
  creator: string[] | null;
  video_url: string | null;
  description: string | null;
  content: string | null;
  pubDate: string;
  pubDateTZ: string;
  image_url: string | null;
  source_id: string;
  source_name: string;
  source_url: string;
  source_icon: string | null;
  source_priority: number;
  country: string[];
  category: string[];
  language: string;
  sentiment: string | null;
  sentiment_stats: unknown | null;
  ai_tag: string | null;
  ai_region: string | null;
  ai_org: string | null;
  duplicate: boolean;
}

export interface NewsDataResponse {
  status: string;
  totalResults: number;
  results: NewsDataArticle[];
  nextPage: string | null;
}

export async function fetchIndiaLatestNews(params: {
  category?: string;
  language?: string;
  q?: string;
  size?: number;
}): Promise<NewsDataArticle[]> {
  if (!NEWSDATA_API_KEY) {
    logger.warn("NEWSDATA_API_KEY not set, returning empty news");
    return [];
  }

  const url = new URL(`${NEWSDATA_BASE}/latest`);
  url.searchParams.set("apikey", NEWSDATA_API_KEY);
  url.searchParams.set("country", "in");
  url.searchParams.set("language", params.language ?? "hi,en");
  url.searchParams.set("size", String(Math.min(params.size ?? 10, 10)));
  if (params.category) url.searchParams.set("category", params.category);
  if (params.q) url.searchParams.set("q", params.q);

  try {
    const res = await fetch(url.toString());
    if (!res.ok) {
      const text = await res.text();
      logger.error({ status: res.status, body: text }, "NewsData API error");
      return [];
    }
    const data = (await res.json()) as NewsDataResponse;
    return data.results ?? [];
  } catch (err) {
    logger.error({ err }, "Failed to fetch from NewsData");
    return [];
  }
}

export async function fetchNewsByKeyword(
  keyword: string,
  size = 10
): Promise<NewsDataArticle[]> {
  if (!NEWSDATA_API_KEY) return [];

  const url = new URL(`${NEWSDATA_BASE}/latest`);
  url.searchParams.set("apikey", NEWSDATA_API_KEY);
  url.searchParams.set("country", "in");
  url.searchParams.set("language", "hi,en");
  url.searchParams.set("q", keyword);
  url.searchParams.set("size", String(size));

  try {
    const res = await fetch(url.toString());
    if (!res.ok) return [];
    const data = (await res.json()) as NewsDataResponse;
    return data.results ?? [];
  } catch {
    return [];
  }
}
