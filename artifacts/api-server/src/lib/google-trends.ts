import { logger } from "./logger";

export interface GoogleTrendItem {
  title: string;
  approxTraffic: string;
  relatedQueries: string[];
}

export async function fetchGoogleTrendsIndia(): Promise<GoogleTrendItem[]> {
  try {
    const res = await fetch(
      "https://trends.google.com/trends/trendingsearches/daily/rss?geo=IN",
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) {
      logger.warn({ status: res.status }, "Google Trends RSS non-OK");
      return [];
    }
    const xml = await res.text();
    return parseRss(xml);
  } catch (err) {
    logger.warn({ err }, "Failed to fetch Google Trends RSS");
    return [];
  }
}

function parseRss(xml: string): GoogleTrendItem[] {
  const items: GoogleTrendItem[] = [];

  const itemBlocks = xml.match(/<item>([\s\S]*?)<\/item>/g) ?? [];
  for (const block of itemBlocks.slice(0, 25)) {
    const title = extractTag(block, "title") ?? extractCdata(block, "title");
    const traffic = extractTag(block, "ht:approx_traffic") ?? "";

    const relatedMatches =
      block.match(/<ht:related_queries>([\s\S]*?)<\/ht:related_queries>/)?.[1] ?? "";
    const relatedQueries = relatedMatches
      .match(/<ht:query>([\s\S]*?)<\/ht:query>/g)
      ?.map((q) => q.replace(/<\/?ht:query>/g, "").trim()) ?? [];

    if (title) {
      items.push({
        title: title.trim(),
        approxTraffic: traffic.trim(),
        relatedQueries: relatedQueries.slice(0, 5),
      });
    }
  }

  logger.info({ count: items.length }, "Fetched Google Trends India");
  return items;
}

function extractTag(xml: string, tag: string): string | null {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = xml.match(new RegExp(`<${escaped}>([^<]*)<\\/${escaped}>`));
  return m?.[1] ?? null;
}

function extractCdata(xml: string, tag: string): string | null {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = xml.match(new RegExp(`<${escaped}><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${escaped}>`));
  return m?.[1] ?? null;
}
