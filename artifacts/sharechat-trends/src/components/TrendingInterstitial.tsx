import { Link } from "wouter";
import { Flame, TrendingUp, ArrowRight, Zap } from "lucide-react";
import { useGetTrends } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { useLang } from "@/context/LangContext";

const categoryColors: Record<string, { bg: string; text: string; border: string }> = {
  sports: { bg: "bg-blue-50 dark:bg-blue-950/20", text: "text-blue-700 dark:text-blue-400", border: "border-blue-200/60 dark:border-blue-800/40" },
  entertainment: { bg: "bg-purple-50 dark:bg-purple-950/20", text: "text-purple-700 dark:text-purple-400", border: "border-purple-200/60 dark:border-purple-800/40" },
  politics: { bg: "bg-orange-50 dark:bg-orange-950/20", text: "text-orange-700 dark:text-orange-400", border: "border-orange-200/60 dark:border-orange-800/40" },
  crime: { bg: "bg-red-50 dark:bg-red-950/20", text: "text-red-700 dark:text-red-400", border: "border-red-200/60 dark:border-red-800/40" },
  health: { bg: "bg-green-50 dark:bg-green-950/20", text: "text-green-700 dark:text-green-400", border: "border-green-200/60 dark:border-green-800/40" },
  technology: { bg: "bg-cyan-50 dark:bg-cyan-950/20", text: "text-cyan-700 dark:text-cyan-400", border: "border-cyan-200/60 dark:border-cyan-800/40" },
};

interface TrendingInterstitialProps {
  /** Which trend to show (cycles through the top 20) */
  slotIndex: number;
}

export function TrendingInterstitial({ slotIndex }: TrendingInterstitialProps) {
  const { lang } = useLang();
  const { data } = useGetTrends({ limit: 20 });

  if (!data?.trends?.length) return null;

  // Show different trends per slot — pick 3 to show as a mini row
  const total = data.trends.length;
  const primary = data.trends[slotIndex % total];
  const second = data.trends[(slotIndex + 1) % total];
  const third = data.trends[(slotIndex + 2) % total];
  const preview = [primary, second, third];

  const cat = categoryColors[primary.category] ?? {
    bg: "bg-amber-50 dark:bg-amber-950/20",
    text: "text-amber-700 dark:text-amber-400",
    border: "border-amber-200/60 dark:border-amber-800/40",
  };

  return (
    <div className="mx-0 my-1 border-y border-primary/10 bg-gradient-to-br from-primary/[0.04] to-secondary/[0.04]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <div className="bg-primary/10 p-1.5 rounded-lg">
            <Zap className="w-4 h-4 text-primary fill-primary/30" />
          </div>
          <div>
            <p className="text-xs font-bold text-primary uppercase tracking-wider">
              {lang === "hi" ? "अभी ट्रेंडिंग" : "Trending Now"}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {lang === "hi" ? "भारत में सबसे ज़्यादा चर्चित" : "Most discussed in India"}
            </p>
          </div>
        </div>
        <Link href="/trends">
          <div className="flex items-center gap-1 text-primary text-xs font-semibold hover:underline underline-offset-2">
            {lang === "hi" ? "सभी देखें" : "See all"}
            <ArrowRight className="w-3 h-3" />
          </div>
        </Link>
      </div>

      {/* Featured trend */}
      <Link href={`/trend?id=${primary.id}`}>
        <div className={cn("mx-4 mb-3 p-3.5 rounded-2xl border cursor-pointer active:scale-[0.98] transition-transform", cat.bg, cat.border)}>
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <div className="min-w-0">
              <p className={cn("font-bold text-lg leading-tight font-hindi truncate", cat.text)}>
                {lang === "hi" ? primary.tagHi : primary.tagEn}
              </p>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {lang === "hi" ? primary.tagEn : primary.tagHi}
              </p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Flame className="w-4 h-4 text-red-500 fill-red-500/70" />
              <span className="font-bold text-sm text-red-500">{primary.heatScore}</span>
            </div>
          </div>
          <p className={cn("text-xs leading-snug font-hindi line-clamp-2", cat.text, "opacity-80")}>
            {lang === "hi" ? primary.descriptionHi : primary.descriptionEn}
          </p>
        </div>
      </Link>

      {/* Mini trend pills */}
      <div className="flex gap-2 px-4 pb-3 overflow-x-auto scrollbar-hide">
        {preview.slice(1).map((t) => (
          <Link key={t.id} href={`/trend?id=${t.id}`}>
            <div className="flex-shrink-0 flex items-center gap-1.5 bg-background border border-border/60 rounded-full px-3 py-1.5 cursor-pointer hover:border-primary/40 transition-colors active:scale-95">
              <TrendingUp className="w-3 h-3 text-primary flex-shrink-0" />
              <span className="text-xs font-semibold text-foreground truncate max-w-[100px] font-hindi">
                {lang === "hi" ? t.tagHi : t.tagEn}
              </span>
            </div>
          </Link>
        ))}
        <Link href="/trends">
          <div className="flex-shrink-0 flex items-center gap-1 bg-primary text-primary-foreground rounded-full px-3 py-1.5 cursor-pointer hover:bg-primary/90 transition-colors active:scale-95">
            <span className="text-xs font-bold">
              {lang === "hi" ? "और देखें →" : "More →"}
            </span>
          </div>
        </Link>
      </div>

      {/* CTA bar */}
      <Link href="/trends">
        <div className="flex items-center justify-center gap-2 py-3 border-t border-primary/10 hover:bg-primary/5 transition-colors cursor-pointer">
          <TrendingUp className="w-4 h-4 text-primary" />
          <span className="text-sm font-bold text-primary">
            {lang === "hi" ? "आज के सभी ट्रेंड्स देखें →" : "See more trends today →"}
          </span>
        </div>
      </Link>
    </div>
  );
}
