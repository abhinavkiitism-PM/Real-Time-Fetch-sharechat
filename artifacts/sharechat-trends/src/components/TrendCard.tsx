import { type TrendingTag } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Flame, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface TrendCardProps {
  trend: TrendingTag;
  index: number;
  lang: "hi" | "en";
}

const categoryColors: Record<string, { text: string; label: string }> = {
  sports:        { text: "text-green-600",  label: "खेल" },
  entertainment: { text: "text-purple-600", label: "मनोरंजन" },
  politics:      { text: "text-orange-500", label: "राजनीति" },
  business:      { text: "text-emerald-600",label: "वित्त" },
  technology:    { text: "text-cyan-600",   label: "टेक" },
  religion:      { text: "text-amber-600",  label: "धर्म" },
  weather:       { text: "text-sky-600",    label: "मौसम" },
  crime:         { text: "text-red-600",    label: "अपराध" },
  health:        { text: "text-teal-600",   label: "स्वास्थ्य" },
  science:       { text: "text-violet-600", label: "विज्ञान" },
  world:         { text: "text-slate-600",  label: "विश्व" },
  news:          { text: "text-blue-600",   label: "समाचार" },
};

const categoryEmoji: Record<string, string> = {
  sports: "🏏", entertainment: "🎬", politics: "🏛️", business: "💰",
  technology: "📱", religion: "🎉", weather: "🌤️", crime: "🚨",
  health: "🏥", science: "🔬", world: "🌍", news: "🗞️",
};

/** Hero card for rank #1 */
function HeroCard({ trend, lang }: { trend: TrendingTag; lang: "hi" | "en" }) {
  const cat = categoryColors[trend.category.toLowerCase()];
  const catLabelHi = cat?.label ?? trend.categoryHi;
  const emoji = categoryEmoji[trend.category.toLowerCase()] ?? "📌";
  const primaryTag = lang === "hi" ? trend.tagHi : trend.tagEn;
  const secondaryTag = lang === "hi" ? trend.tagEn : trend.tagHi;
  const description = lang === "hi" ? trend.descriptionHi : trend.descriptionEn;

  return (
    <Link href={`/trend?id=${trend.id}`}>
      <div
        className="relative overflow-hidden rounded-2xl cursor-pointer active:scale-[0.98] transition-transform"
        style={{ background: "linear-gradient(135deg, #f97316 0%, #ef4444 50%, #dc2626 100%)" }}
        data-testid={`card-trend-${trend.id}`}
      >
        {/* Badge row */}
        <div className="flex items-center justify-between px-4 pt-4 pb-1">
          <div className="flex items-center gap-1.5 bg-white/20 rounded-full px-3 py-1">
            <span className="text-white/90 text-xs font-bold">#1</span>
            <span className="text-white/50 text-xs">•</span>
            <span className="text-xs">{emoji}</span>
            <span className="text-white/90 text-xs font-bold font-hindi">
              {lang === "hi" ? catLabelHi : trend.category}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Flame className="w-4 h-4 text-yellow-300 fill-yellow-300" />
            <span className="text-white font-black text-base">{trend.heatScore}</span>
          </div>
        </div>

        {/* Tag */}
        <div className="px-4 pt-2 pb-1">
          <h2 className={cn("text-white font-black text-2xl leading-tight", lang === "hi" && "font-hindi")}>
            {primaryTag}
          </h2>
          <p className="text-white/70 text-sm font-medium mt-0.5 truncate">{secondaryTag}</p>
        </div>

        {/* Description */}
        <p className={cn("text-white/85 text-sm leading-snug px-4 pb-4 pt-1 line-clamp-2", lang === "hi" && "font-hindi")}>
          {description}
        </p>

        {/* Heat bar */}
        <div className="px-4 pb-4">
          <div className="relative h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div
              className="absolute left-0 top-0 h-full rounded-full bg-gradient-to-r from-yellow-300 to-white"
              style={{ width: `${trend.heatScore}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}

/** List row for ranks 2–20 */
function ListCard({ trend, lang }: { trend: TrendingTag; lang: "hi" | "en" }) {
  const cat = categoryColors[trend.category.toLowerCase()];
  const catLabelHi = cat?.label ?? trend.categoryHi;
  const catText = cat?.text ?? "text-blue-600";
  const emoji = categoryEmoji[trend.category.toLowerCase()] ?? "📌";
  const primaryTag = lang === "hi" ? trend.tagHi : trend.tagEn;
  const secondaryTag = lang === "hi" ? trend.tagEn : trend.tagHi;
  const description = lang === "hi" ? trend.descriptionHi : trend.descriptionEn;

  return (
    <Link href={`/trend?id=${trend.id}`}>
      <div
        className="flex items-start gap-3 bg-card border border-border/50 rounded-2xl px-4 py-3.5 cursor-pointer active:scale-[0.98] transition-transform hover:border-primary/20 hover:shadow-sm"
        data-testid={`card-trend-${trend.id}`}
      >
        {/* Rank */}
        <div className="flex-shrink-0 w-6 pt-0.5 text-center">
          <span className="text-base font-bold text-muted-foreground">{trend.rank}</span>
        </div>

        {/* Category icon box */}
        <div className="flex-shrink-0 w-9 h-9 bg-muted/60 rounded-xl flex items-center justify-center text-lg mt-0.5">
          {emoji}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Header row */}
          <div className="flex items-start justify-between gap-2 mb-0.5">
            <h3 className={cn("font-bold text-base text-foreground leading-tight truncate", lang === "hi" && "font-hindi")}>
              {primaryTag}
            </h3>
            <span className={cn("text-xs font-bold flex-shrink-0 mt-0.5", catText, lang === "hi" && "font-hindi")}>
              {lang === "hi" ? catLabelHi : trend.category}
            </span>
          </div>

          <p className="text-xs text-muted-foreground font-medium truncate mb-1">{secondaryTag}</p>

          <p className={cn("text-xs text-foreground/70 line-clamp-2 leading-snug mb-2.5", lang === "hi" && "font-hindi")}>
            {description}
          </p>

          {/* Heat bar row */}
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-orange-400 to-red-500"
                style={{ width: `${trend.heatScore}%` }}
              />
            </div>
            <div className="flex items-center gap-0.5 flex-shrink-0">
              <Flame className="w-3 h-3 text-red-500 fill-red-500/70" />
              <span className="text-xs font-bold text-red-500">{trend.heatScore}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function TrendCard({ trend, index, lang }: TrendCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.04, 0.5) }}
    >
      {trend.rank === 1 ? (
        <HeroCard trend={trend} lang={lang} />
      ) : (
        <ListCard trend={trend} lang={lang} />
      )}
    </motion.div>
  );
}
