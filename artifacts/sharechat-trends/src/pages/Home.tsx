import { useState, useMemo } from "react";
import { useGetTrends, useGetTrendCategories, getGetTrendsQueryKey } from "@workspace/api-client-react";
import { RefreshCcw, Activity, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryFilter } from "@/components/CategoryFilter";
import { TrendCard } from "@/components/TrendCard";
import { HomeSkeleton } from "@/components/Skeletons";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { useLang } from "@/context/LangContext";
import { Link } from "wouter";

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>();
  const queryClient = useQueryClient();
  const { lang, toggle } = useLang();

  const { data: categoriesData } = useGetTrendCategories();

  const { data: trendsData, isLoading, isError, refetch, isRefetching } = useGetTrends({
    lang: "both",
    limit: 20,
    category: selectedCategory
  }, {
    query: {
      queryKey: getGetTrendsQueryKey({ lang: "both", limit: 20, category: selectedCategory })
    }
  });

  const handleRefresh = () => {
    void queryClient.invalidateQueries();
    refetch();
  };

  const categories = useMemo(() => categoriesData?.categories || [], [categoriesData]);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background relative overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-primary text-primary-foreground shadow-md px-4 py-3 sm:py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Link href="/">
            <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-white/20 rounded-full -ml-1">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
            <Activity className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <h1 className="font-bold text-xl sm:text-2xl tracking-tight leading-none">
              {lang === "hi" ? "ट्रेंड्स" : "Trends"}
            </h1>
            <p className="text-primary-foreground/80 text-[10px] sm:text-xs font-medium uppercase tracking-widest mt-0.5">
              {lang === "hi" ? "भारत की धड़कन" : "Live Pulse of India"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Language Toggle */}
          <button
            onClick={toggle}
            className="flex items-center bg-white/15 hover:bg-white/25 active:scale-95 transition-all rounded-full px-3 py-1.5 text-xs font-bold text-primary-foreground border border-white/20 gap-1.5 select-none"
            aria-label="Toggle language"
          >
            <span className={lang === "hi" ? "opacity-100" : "opacity-50"}>हि</span>
            <span className="opacity-30">/</span>
            <span className={lang === "en" ? "opacity-100" : "opacity-50"}>EN</span>
          </button>

          <Button
            variant="ghost"
            size="icon"
            className="text-primary-foreground hover:bg-white/20 hover:text-white rounded-full transition-colors active:scale-95"
            onClick={handleRefresh}
            disabled={isRefetching || isLoading}
            data-testid="button-refresh"
          >
            <RefreshCcw className={`w-5 h-5 ${isRefetching ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </header>

      {/* Category Filter */}
      <CategoryFilter
        categories={categories}
        selectedCategory={selectedCategory}
        onSelect={setSelectedCategory}
        lang={lang}
      />

      {/* Main Content */}
      <main className="flex-1 p-3 sm:p-4 pb-20">

        {/* Status bar */}
        {!isLoading && trendsData && (
          <div className="flex justify-between items-center mb-4 px-1">
            <p className="text-xs sm:text-sm font-medium text-muted-foreground">
              {lang === "hi" ? (
                <><span className="text-foreground font-bold">{trendsData.trends.length}</span> ट्रेंड्स</>
              ) : (
                <>Showing <span className="text-foreground font-bold">{trendsData.trends.length}</span> trends</>
              )}
            </p>
            <p className="text-[10px] sm:text-xs text-muted-foreground flex items-center gap-1">
              {lang === "hi" ? "अपडेट" : "Updated"} {format(new Date(trendsData.fetchedAt), "HH:mm")}
            </p>
          </div>
        )}

        {isLoading ? (
          <HomeSkeleton />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-4">
              <Activity className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold mb-2">
              {lang === "hi" ? "ट्रेंड्स लोड नहीं हो सके" : "Couldn't load trends"}
            </h3>
            <p className="text-muted-foreground text-sm mb-6 max-w-[250px]">
              {lang === "hi" ? "अभी ताज़े टॉपिक लाने में समस्या है।" : "We're having trouble fetching the latest topics right now."}
            </p>
            <Button onClick={handleRefresh} data-testid="button-retry-home" className="rounded-full px-8">
              {lang === "hi" ? "फिर कोशिश करें" : "Try Again"}
            </Button>
          </div>
        ) : trendsData?.trends.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <div className="w-16 h-16 bg-muted text-muted-foreground rounded-full flex items-center justify-center mb-4">
              <Activity className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold mb-2 text-foreground">
              {lang === "hi" ? "कोई ट्रेंड नहीं मिला" : "No trends found"}
            </h3>
            <p className="text-muted-foreground text-sm mb-6 max-w-[250px]">
              {lang === "hi" ? "इस श्रेणी में बाद में देखें।" : "Check back later for new trending topics in this category."}
            </p>
            <Button
              variant="outline"
              onClick={() => setSelectedCategory(undefined)}
              className="rounded-full"
            >
              {lang === "hi" ? "सभी देखें" : "View All Trends"}
            </Button>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            <AnimatePresence mode="popLayout">
              {trendsData?.trends.map((trend, idx) => (
                <TrendCard key={trend.id} trend={trend} index={idx} lang={lang} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}
