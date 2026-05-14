import { pgTable, text, serial, integer, real, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const trendingTagsTable = pgTable("trending_tags", {
  id: serial("id").primaryKey(),
  trendId: text("trend_id").notNull().unique(),
  tagHi: text("tag_hi").notNull(),
  tagEn: text("tag_en").notNull(),
  descriptionHi: text("description_hi").notNull(),
  descriptionEn: text("description_en").notNull(),
  category: text("category").notNull(),
  categoryHi: text("category_hi").notNull(),
  heatScore: real("heat_score").notNull().default(0),
  rank: integer("rank").notNull().default(0),
  sources: jsonb("sources").notNull().default([]),
  imageUrl: text("image_url"),
  articleCount: integer("article_count").default(0),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTrendingTagSchema = createInsertSchema(trendingTagsTable).omit({ id: true, createdAt: true });
export type InsertTrendingTag = z.infer<typeof insertTrendingTagSchema>;
export type TrendingTag = typeof trendingTagsTable.$inferSelect;

export const trendCacheTable = pgTable("trend_cache", {
  id: serial("id").primaryKey(),
  cacheKey: text("cache_key").notNull().unique(),
  data: jsonb("data").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTrendCacheSchema = createInsertSchema(trendCacheTable).omit({ id: true, createdAt: true });
export type InsertTrendCache = z.infer<typeof insertTrendCacheSchema>;
export type TrendCache = typeof trendCacheTable.$inferSelect;
