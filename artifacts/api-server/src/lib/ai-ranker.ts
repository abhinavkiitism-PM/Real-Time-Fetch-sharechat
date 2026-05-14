import OpenAI from "openai";
import { logger } from "./logger";
import type { NewsDataArticle } from "./newsdata";

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL ?? "https://api.openai.com/v1",
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY ?? "no-key",
});

export interface RankedTrend {
  id: string;
  tagHi: string;
  tagEn: string;
  descriptionHi: string;
  descriptionEn: string;
  category: string;
  categoryHi: string;
  heatScore: number;
  rank: number;
  sources: string[];
  imageUrl: string | null;
  articleCount: number;
  fetchedAt: string;
}

const CATEGORY_MAP_HI: Record<string, string> = {
  sports: "खेल",
  entertainment: "मनोरंजन",
  politics: "राजनीति",
  business: "व्यापार",
  technology: "तकनीक",
  religion: "धर्म",
  weather: "मौसम",
  crime: "अपराध",
  health: "स्वास्थ्य",
  science: "विज्ञान",
  world: "विश्व",
  other: "अन्य",
};

function mapCategory(newsCategory: string): { category: string; categoryHi: string } {
  const c = newsCategory?.toLowerCase() ?? "other";
  const map: Record<string, string> = {
    sports: "sports",
    entertainment: "entertainment",
    politics: "politics",
    business: "business",
    technology: "technology",
    health: "health",
    science: "science",
    crime: "crime",
    world: "world",
    environment: "weather",
    food: "other",
    tourism: "other",
    education: "other",
    lifestyle: "entertainment",
    top: "other",
  };
  const slug = map[c] ?? "other";
  return { category: slug, categoryHi: CATEGORY_MAP_HI[slug] ?? "अन्य" };
}

export async function rankTrendsWithAI(articles: NewsDataArticle[]): Promise<RankedTrend[]> {
  if (articles.length === 0) return getFallbackTrends();

  // Compress articles — only title + category + image for smaller prompt
  const articleSummaries = articles
    .slice(0, 40)
    .map((a, i) => `${i+1}. [${a.category?.[0] ?? "top"}] ${a.title}${a.image_url ? " [img]" : ""}`);

  const prompt = `You are a trending topics analyst for ShareChat India. Analyze these Indian news headlines and identify 12 TOP TRENDING TOPICS for Hindi-speaking Indians today.

HEADLINES:
${articleSummaries.join("\n")}

Return a raw JSON array (no markdown) with exactly 12 objects:
[{"id":"slug","tagHi":"#देवनागरी","tagEn":"#English","descriptionHi":"हिंदी विवरण","descriptionEn":"English description","category":"sports|entertainment|politics|business|technology|religion|weather|crime|health|other","categoryHi":"खेल","heatScore":85,"rank":1,"sources":["news"],"imageUrl":null,"articleCount":3}]

Rules: rank by heatScore desc, top trend ~90, last ~45, genuine Devanagari hashtags, India-relevant topics only.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      messages: [{ role: "user", content: prompt }],
      max_completion_tokens: 6000,
    });

    const raw = response.choices[0]?.message?.content ?? "[]";
    const cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const trends = JSON.parse(cleaned) as RankedTrend[];

    return trends
      .map((t, idx) => ({
        ...t,
        rank: idx + 1,
        fetchedAt: new Date().toISOString(),
        categoryHi: CATEGORY_MAP_HI[t.category] ?? "अन्य",
      }))
      .slice(0, 15);
  } catch (err) {
    logger.error({ err }, "AI ranking failed, using fallback");
    return getFallbackTrends();
  }
}

export async function generateTrendSummary(
  trend: RankedTrend,
  articles: NewsDataArticle[]
): Promise<{ summaryHi: string; summaryEn: string; relatedTags: string[] }> {
  const relevantArticles = articles.slice(0, 5).map((a) => ({
    title: a.title,
    description: a.description?.slice(0, 300),
    source: a.source_name,
  }));

  const prompt = `You are a journalist summarizing a trending topic for Indian audiences.

Trend: ${trend.tagEn} (${trend.tagHi})
Category: ${trend.category}
Description: ${trend.descriptionEn}

Related articles:
${JSON.stringify(relevantArticles, null, 2)}

Generate:
1. A 2-3 sentence summary IN HINDI (Devanagari script) explaining what's happening and why it matters to Indians
2. A 2-3 sentence summary IN ENGLISH
3. 3-5 related hashtag suggestions in English

Return JSON only:
{
  "summaryHi": "हिंदी सारांश...",
  "summaryEn": "English summary...",
  "relatedTags": ["#Tag1", "#Tag2", "#Tag3"]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5-mini",
      messages: [{ role: "user", content: prompt }],
      max_completion_tokens: 800,
    });

    const raw = response.choices[0]?.message?.content ?? "{}";
    const cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(cleaned);
  } catch (err) {
    logger.error({ err }, "Summary generation failed");
    return {
      summaryHi: trend.descriptionHi,
      summaryEn: trend.descriptionEn,
      relatedTags: [],
    };
  }
}

function getFallbackTrends(): RankedTrend[] {
  const now = new Date().toISOString();
  return [
    {
      id: "india-cricket",
      tagHi: "#भारतीयक्रिकेट",
      tagEn: "#IndianCricket",
      descriptionHi: "भारतीय क्रिकेट टीम का जबरदस्त प्रदर्शन जारी",
      descriptionEn: "Indian cricket team continues dominant performance",
      category: "sports",
      categoryHi: "खेल",
      heatScore: 92,
      rank: 1,
      sources: ["news", "social"],
      imageUrl: null,
      articleCount: 12,
      fetchedAt: now,
    },
    {
      id: "bollywood-release",
      tagHi: "#बॉलीवुड",
      tagEn: "#Bollywood",
      descriptionHi: "बड़ी बॉलीवुड फिल्म का बॉक्स ऑफिस पर धमाका",
      descriptionEn: "Bollywood blockbuster sets box office records",
      category: "entertainment",
      categoryHi: "मनोरंजन",
      heatScore: 85,
      rank: 2,
      sources: ["news", "social", "search"],
      imageUrl: null,
      articleCount: 8,
      fetchedAt: now,
    },
    {
      id: "india-politics",
      tagHi: "#भारतीयराजनीति",
      tagEn: "#IndianPolitics",
      descriptionHi: "संसद में बड़ी बहस, सभी की नजरें",
      descriptionEn: "Major parliamentary debate draws national attention",
      category: "politics",
      categoryHi: "राजनीति",
      heatScore: 78,
      rank: 3,
      sources: ["news"],
      imageUrl: null,
      articleCount: 6,
      fetchedAt: now,
    },
  ];
}
