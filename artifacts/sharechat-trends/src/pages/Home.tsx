import { useState, useMemo } from "react";
import { useGetTrends, useGetTrendCategories, getGetTrendsQueryKey } from "@workspace/api-client-react";
import { RefreshCcw, ArrowLeft, Search, TrendingUp } from "lucide-react";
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
  const [searchQuery, setSearchQuery] = useState("");
  const queryClient = useQueryClient();
  const { lang, toggle } = useLang();

  const { data: categoriesData } = useGetTrendCategories();

  const { data: trendsData, isLoading, isError, refetch, isRefetching } = useGetTrends({
    lang: "both",
    limit: 20,
    category: selectedCategory,
  }, {
    query: {
      queryKey: getGetTrendsQueryKey({ lang: "both", limit: 20, category: selectedCategory }),
    },
  });

  const handleRefresh = () => {
    void queryClient.invalidateQueries();
    refetch();
  };

  const categories = useMemo(() => categoriesData?.categories || [], [categoriesData]);

  const filteredTrends = useMemo(() => {
    if (!trendsData?.trends) return [];
    if (!searchQuery.trim()) return trendsData.trends;
    const q = searchQuery.toLowerCase();
    return trendsData.trends.filter(
      (t) =>
        t.tagHi.toLowerCase().includes(q) ||
        t.tagEn.toLowerCase().includes(q) ||
        t.descriptionHi.toLowerCase().includes(q) ||
        t.descriptionEn.toLowerCase().includes(q)
    );
  }, [trendsData, searchQuery]);

  const istTime = trendsData
    ? format(new Date(trendsData.fetchedAt), "hh:mm aa") + " IST"
    : null;

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background relative overflow-x-hidden">

      {/* Header — orange gradient matching screenshot */}
      <header className="sticky top-0 z-20 shadow-md">
        <div
          className="flex items-center justify-between px-3 py-3"
          style={{ background: "linear-gradient(135deg, #f97316 0%, #ef4444 80%)" }}
        >
          {/* Left: back + logo + title */}
          <div className="flex items-center gap-2.5">
            <Link href="/">
              <button className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors active:scale-95">
                <ArrowLeft className="w-4 h-4 text-white" />
              </button>
            </Link>
            <img
              src="/sharechat-logo.png"
              alt="ShareChat"
              className="w-9 h-9 rounded-xl object-cover shadow-sm"
            />
            <div>
              <h1 className="font-black text-white text-base leading-tight">
                ShareChat Trends
              </h1>
              <p className="text-white/75 text-[10px] font-medium font-hindi leading-none mt-0.5">
                {lang === "hi" ? "भारत आज क्या देख रहा है" : "What India is watching today"}
              </p>
            </div>
          </div>

          {/* Right: lang toggle + refresh */}
          <div className="flex items-center gap-1">
            <button
              onClick={toggle}
              className="flex items-center bg-white/15 hover:bg-white/25 active:scale-95 transition-all rounded-full px-2.5 py-1.5 text-xs font-bold text-white border border-white/25 gap-1 select-none"
              aria-label="Toggle language"
            >
              <span className={lang === "hi" ? "opacity-100" : "opacity-50"}>हि</span>
              <span className="opacity-30">/</span>
              <span className={lang === "en" ? "opacity-100" : "opacity-50"}>EN</span>
            </button>
            <button
              onClick={handleRefresh}
              disabled={isRefetching || isLoading}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors active:scale-95 disabled:opacity-50"
              data-testid="button-refresh"
            >
              <RefreshCcw className={`w-4 h-4 text-white ${isRefetching ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Search bar */}
        <div className="px-4 py-2.5 bg-[#f97316]" style={{ background: "linear-gradient(135deg, #f97316 0%, #ef4444 80%)" }}>
          <div className="flex items-center gap-2 bg-white rounded-xl px-3 py-2.5 shadow-sm">
            <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === "hi" ? "ट्रेंड खोजें..." : "Search trends..."}
              className="flex-1 text-sm bg-transparent outline-none text-foreground placeholder:text-muted-foreground font-hindi"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="text-muted-foreground hover:text-foreground text-xs"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Category Filter — inside sticky header, no gap */}
        <CategoryFilter
          categories={categories}
          selectedCategory={selectedCategory}
          onSelect={setSelectedCategory}
          lang={lang}
        />
      </header>

      {/* Main Content */}
      <main className="flex-1 px-3 pt-3 pb-20">

        {/* Stats bar */}
        {!isLoading && trendsData && (
          <div className="flex justify-between items-center mb-3 px-1">
            <div className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-primary" />
              <p className="text-xs font-semibold text-foreground font-hindi">
                {lang === "hi"
                  ? <><span className="text-primary font-bold">{filteredTrends.length}</span> ट्रेंडिंग टैग्स</>
                  : <><span className="text-primary font-bold">{filteredTrends.length}</span> Trending Tags</>
                }
              </p>
            </div>
            {istTime && (
              <p className="text-[10px] text-muted-foreground font-medium tabular-nums">{istTime}</p>
            )}
          </div>
        )}

        {isLoading ? (
          <HomeSkeleton />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-4 text-3xl">
              ⚠️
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
        ) : filteredTrends.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <div className="text-5xl mb-4">{searchQuery ? "🔍" : "📭"}</div>
            <h3 className="text-lg font-bold mb-2 text-foreground font-hindi">
              {searchQuery
                ? (lang === "hi" ? "कोई नतीजा नहीं" : "No results found")
                : (lang === "hi" ? "कोई ट्रेंड नहीं मिला" : "No trends found")}
            </h3>
            <p className="text-muted-foreground text-sm mb-6 max-w-[250px] font-hindi">
              {searchQuery
                ? (lang === "hi" ? `"${searchQuery}" के लिए कोई ट्रेंड नहीं मिला।` : `No trends found for "${searchQuery}".`)
                : (lang === "hi" ? "इस श्रेणी में बाद में देखें।" : "Check back later for new trending topics.")}
            </p>
            <Button
              variant="outline"
              onClick={() => { setSelectedCategory(undefined); setSearchQuery(""); }}
              className="rounded-full"
            >
              {lang === "hi" ? "सभी देखें" : "View All Trends"}
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <AnimatePresence mode="popLayout">
              {filteredTrends.map((trend, idx) => (
                <TrendCard key={trend.id} trend={trend} index={idx} lang={lang} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}
