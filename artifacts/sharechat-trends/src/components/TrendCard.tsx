import { type TrendingTag } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Flame } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface TrendCardProps {
  trend: TrendingTag;
  index: number;
  lang: "hi" | "en";
}

const categoryColors: Record<string, string> = {
  sports: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800",
  entertainment: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200 dark:border-purple-800",
  politics: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-800",
  business: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
  technology: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400 border-cyan-200 dark:border-cyan-800",
  religion: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800",
  weather: "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400 border-sky-200 dark:border-sky-800",
  crime: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800",
  health: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800",
  science: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400 border-violet-200 dark:border-violet-800",
  world: "bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-400 border-slate-200 dark:border-slate-800",
};

const rankColors: Record<number, string> = {
  1: "bg-[#FFD700] text-amber-900 shadow-[0_0_15px_rgba(255,215,0,0.4)] border-[#FFD700]",
  2: "bg-[#E3E8EC] text-slate-800 shadow-[0_0_15px_rgba(227,232,236,0.5)] border-[#E3E8EC]",
  3: "bg-[#CD7F32] text-orange-950 shadow-[0_0_15px_rgba(205,127,50,0.4)] border-[#CD7F32]",
};

export function TrendCard({ trend, index, lang }: TrendCardProps) {
  const isTop3 = trend.rank <= 3;
  const rankBadge = rankColors[trend.rank] ?? "bg-muted text-muted-foreground border-border";
  const heatColor = trend.heatScore > 80 ? "text-red-500" : trend.heatScore > 50 ? "text-orange-500" : "text-amber-500";
  const catColor = categoryColors[trend.category.toLowerCase()] ?? "bg-secondary text-secondary-foreground border-secondary-border";

  const primaryTag = lang === "en" ? trend.tagEn : trend.tagHi;
  const secondaryTag = lang === "en" ? trend.tagHi : trend.tagEn;
  const description = lang === "en" ? trend.descriptionEn : trend.descriptionHi;
  const categoryLabel = lang === "en" ? trend.category : trend.categoryHi;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
    >
      <Link href={`/trend?id=${trend.id}`}>
        <div
          className="group block w-full bg-card p-4 sm:p-5 rounded-2xl border border-border hover:border-primary/30 shadow-sm hover:shadow-md transition-all active:scale-[0.98] cursor-pointer"
          data-testid={`card-trend-${trend.id}`}
        >
          <div className="flex gap-4">

            {/* Rank Badge */}
            <div className="flex-shrink-0 pt-1">
              <div className={cn(
                "w-9 h-9 rounded-full flex items-center justify-center font-bold text-lg border",
                rankBadge,
                isTop3 && "animate-pulse-slow"
              )}>
                {trend.rank}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className={cn(
                    "text-xl sm:text-2xl font-bold text-card-foreground truncate leading-tight tracking-tight",
                    lang === "hi" && "font-hindi"
                  )}>
                    {primaryTag}
                  </h3>
                  <p className="text-sm text-muted-foreground font-medium truncate mt-0.5">
                    {secondaryTag}
                  </p>
                </div>

                <div className="flex-shrink-0 flex flex-col items-end">
                  <div className={cn("flex items-center gap-1 font-bold", heatColor)}>
                    <Flame className="w-4 h-4 fill-current" />
                    <span>{trend.heatScore}</span>
                  </div>
                </div>
              </div>

              <p className={cn(
                "text-sm sm:text-base text-card-foreground/80 line-clamp-2 leading-snug",
                lang === "hi" && "font-hindi"
              )}>
                {description}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge variant="outline" className={cn("text-xs font-semibold rounded-lg px-2.5 py-0.5 capitalize", catColor)}>
                  {categoryLabel}
                </Badge>

                {(trend.sources as string[]).map((source: string) => (
                  <Badge key={source} variant="secondary" className="text-[10px] uppercase tracking-wider bg-secondary/40 text-secondary-foreground/70 border-none rounded-lg px-2">
                    {source}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
