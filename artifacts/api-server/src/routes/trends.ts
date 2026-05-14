import { Router, type IRouter } from "express";
import {
  GetTrendsQueryParams,
  GetTrendDetailQueryParams,
  GetTrendsResponse,
  GetTrendDetailResponse,
  GetTrendCategoriesResponse,
  GetTrendsSummaryResponse,
} from "@workspace/api-zod";
import {
  fetchTrendingTags,
  fetchTrendDetail,
  fetchCategories,
  fetchTrendsSummary,
} from "../lib/trends-pipeline";

const router: IRouter = Router();

router.get("/trends", async (req, res): Promise<void> => {
  const parsed = GetTrendsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  try {
    const data = await fetchTrendingTags({
      limit: parsed.data.limit,
      category: parsed.data.category,
      lang: parsed.data.lang,
    });

    res.json(
      GetTrendsResponse.parse({
        trends: data.trends,
        fetchedAt: data.fetchedAt,
        totalCount: data.totalCount,
      })
    );
  } catch (err) {
    req.log.error({ err }, "Failed to fetch trends");
    res.status(500).json({ error: "Failed to fetch trending tags" });
  }
});

router.get("/trends/detail", async (req, res): Promise<void> => {
  const parsed = GetTrendDetailQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { id, lang } = parsed.data;

  try {
    const detail = await fetchTrendDetail(id, lang);
    if (!detail) {
      res.status(404).json({ error: "Trend not found" });
      return;
    }

    res.json(
      GetTrendDetailResponse.parse({
        trend: detail.trend,
        articles: detail.articles.map((a) => ({
          title: a.title,
          titleHi: null,
          url: a.link,
          source: a.source_name,
          publishedAt: a.pubDate,
          imageUrl: a.image_url ?? null,
          snippet: a.description ?? null,
          snippetHi: null,
        })),
        aiSummaryHi: detail.aiSummaryHi,
        aiSummaryEn: detail.aiSummaryEn,
        relatedTags: detail.relatedTags,
      })
    );
  } catch (err) {
    req.log.error({ err }, "Failed to fetch trend detail");
    res.status(500).json({ error: "Failed to fetch trend detail" });
  }
});

router.get("/trends/categories", async (req, res): Promise<void> => {
  try {
    const categories = await fetchCategories();
    res.json(GetTrendCategoriesResponse.parse({ categories }));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch categories");
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

router.get("/trends/summary", async (req, res): Promise<void> => {
  try {
    const summary = await fetchTrendsSummary();
    res.json(GetTrendsSummaryResponse.parse(summary));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch trends summary");
    res.status(500).json({ error: "Failed to fetch trends summary" });
  }
});

export default router;
