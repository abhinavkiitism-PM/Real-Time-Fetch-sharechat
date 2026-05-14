import OpenAI from "openai";
import { logger } from "./logger";
import type { NewsDataArticle } from "./newsdata";
import type { GoogleTrendItem } from "./google-trends";

const openrouter = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1",
  apiKey: process.env.AI_INTEGRATIONS_OPENROUTER_API_KEY ?? "no-key",
});

const MODEL = "google/gemini-3-flash-preview";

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

const emitTrendingTagsTool: OpenAI.Chat.ChatCompletionTool = {
  type: "function",
  function: {
    name: "emit_trending_tags",
    description: "Emit ranked trending topics for ShareChat India feed",
    parameters: {
      type: "object",
      required: ["trends"],
      properties: {
        trends: {
          type: "array",
          minItems: 20,
          maxItems: 20,
          items: {
            type: "object",
            required: [
              "id", "tagHi", "tagEn", "descriptionHi", "descriptionEn",
              "category", "heatScore", "sources", "articleCount"
            ],
            properties: {
              id: { type: "string", description: "URL-safe slug" },
              tagHi: { type: "string", description: "Hindi Devanagari hashtag e.g. #भारतक्रिकेट" },
              tagEn: { type: "string", description: "English hashtag e.g. #IndiaCricket" },
              descriptionHi: { type: "string", description: "Hindi description max 120 chars" },
              descriptionEn: { type: "string", description: "English description max 120 chars" },
              category: {
                type: "string",
                enum: ["sports", "entertainment", "politics", "business", "technology", "religion", "weather", "crime", "health", "science", "world", "other"]
              },
              heatScore: { type: "number", minimum: 10, maximum: 100 },
              sources: {
                type: "array",
                items: { type: "string", enum: ["news", "social", "search"] }
              },
              imageUrl: { type: ["string", "null"] },
              articleCount: { type: "number" }
            }
          }
        }
      }
    }
  }
};

export async function rankTrendsWithAI(
  articles: NewsDataArticle[],
  googleTrends: GoogleTrendItem[]
): Promise<RankedTrend[]> {
  if (articles.length === 0 && googleTrends.length === 0) return getFallbackTrends();

  const newsLines = articles
    .slice(0, 40)
    .map((a, i) => `N${i + 1}. [${a.category?.[0] ?? "top"}] ${a.title}`);

  const gTrendLines = googleTrends
    .slice(0, 25)
    .map((g, i) => `G${i + 1}. ${g.title} (${g.approxTraffic} searches)${g.relatedQueries.length ? " | related: " + g.relatedQueries.join(", ") : ""}`);

  const prompt = `You are a trending topics analyst for ShareChat India (Hindi-first social platform).

NEWSDATA.IO ARTICLES (India, today):
${newsLines.join("\n")}

GOOGLE TRENDS INDIA (daily, by search volume):
${gTrendLines.join("\n")}

Merge both signal sources. Deduplicate overlapping topics. Produce exactly 20 trending topics ranked by heatScore (90→30). Prioritize: cricket/IPL, Bollywood, politics, national events. Use genuine Devanagari script for Hindi hashtags. Call emit_trending_tags with the results.`;

  try {
    const response = await openrouter.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      tools: [emitTrendingTagsTool],
      tool_choice: { type: "function", function: { name: "emit_trending_tags" } },
      max_tokens: 8192,
    });

    const toolCall = response.choices[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.function.name !== "emit_trending_tags") {
      throw new Error("No tool call returned");
    }

    const parsed = JSON.parse(toolCall.function.arguments) as { trends: RankedTrend[] };
    const trends = parsed.trends;

    return trends
      .map((t, idx) => ({
        ...t,
        rank: idx + 1,
        fetchedAt: new Date().toISOString(),
        categoryHi: CATEGORY_MAP_HI[t.category] ?? "अन्य",
        imageUrl: t.imageUrl ?? null,
      }))
      .slice(0, 20);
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
    description: a.description?.slice(0, 200),
    source: a.source_name,
  }));

  const summaryTool: OpenAI.Chat.ChatCompletionTool = {
    type: "function",
    function: {
      name: "emit_summary",
      description: "Emit bilingual trend summary",
      parameters: {
        type: "object",
        required: ["summaryHi", "summaryEn", "relatedTags"],
        properties: {
          summaryHi: { type: "string", description: "2-3 sentence Hindi summary in Devanagari" },
          summaryEn: { type: "string", description: "2-3 sentence English summary" },
          relatedTags: { type: "array", items: { type: "string" }, description: "3-5 related English hashtags" }
        }
      }
    }
  };

  try {
    const response = await openrouter.chat.completions.create({
      model: MODEL,
      messages: [{
        role: "user",
        content: `Summarize this trending India topic for ShareChat users.

Trend: ${trend.tagEn} (${trend.tagHi}) — ${trend.descriptionEn}
Articles: ${JSON.stringify(relevantArticles)}

Call emit_summary with 2-3 sentence Hindi summary (Devanagari), 2-3 sentence English summary, and 3-5 related English hashtags.`
      }],
      tools: [summaryTool],
      tool_choice: { type: "function", function: { name: "emit_summary" } },
      max_tokens: 8192,
    });

    const toolCall = response.choices[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("No tool call");
    return JSON.parse(toolCall.function.arguments) as { summaryHi: string; summaryEn: string; relatedTags: string[] };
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
  const fallbacks = [
    { id: "ipl-2026", tagHi: "#आईपीएल2026", tagEn: "#IPL2026", descriptionHi: "आईपीएल 2026 के रोमांचक मैचों में दर्शकों की धूम", descriptionEn: "IPL 2026 matches electrify fans across India", category: "sports", heatScore: 92, sources: ["news", "search"], articleCount: 15 },
    { id: "bollywood-box-office", tagHi: "#बॉलीवुड", tagEn: "#Bollywood", descriptionHi: "बड़ी बॉलीवुड फिल्म का बॉक्स ऑफिस पर धमाका", descriptionEn: "Bollywood blockbuster sets box office records", category: "entertainment", heatScore: 86, sources: ["news", "social"], articleCount: 10 },
    { id: "india-politics", tagHi: "#भारतीयराजनीति", tagEn: "#IndianPolitics", descriptionHi: "संसद में बड़ी बहस, सभी की नजरें", descriptionEn: "Major parliamentary debate draws national attention", category: "politics", heatScore: 80, sources: ["news"], articleCount: 8 },
    { id: "india-economy", tagHi: "#भारतअर्थव्यवस्था", tagEn: "#IndiaEconomy", descriptionHi: "भारत की अर्थव्यवस्था में नई उम्मीद", descriptionEn: "India's economy shows strong growth signals", category: "business", heatScore: 74, sources: ["news"], articleCount: 6 },
    { id: "india-tech", tagHi: "#टेकइंडिया", tagEn: "#TechIndia", descriptionHi: "भारत में टेक स्टार्टअप की नई लहर", descriptionEn: "India's tech startup ecosystem booms", category: "technology", heatScore: 68, sources: ["news", "search"], articleCount: 5 },
  ];
  return fallbacks.map((f, i) => ({ ...f, rank: i + 1, imageUrl: null, fetchedAt: now, categoryHi: CATEGORY_MAP_HI[f.category] ?? "अन्य" }));
}
