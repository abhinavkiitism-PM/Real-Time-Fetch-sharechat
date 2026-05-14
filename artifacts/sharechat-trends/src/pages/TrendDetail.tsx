import { useState } from "react";
import { useSearch, Link } from "wouter";
import { useGetTrendDetail, getGetTrendDetailQueryKey } from "@workspace/api-client-react";
import { ArrowLeft, Flame, Share2, Sparkles, Newspaper, Tag, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TrendDetailSkeleton } from "@/components/Skeletons";
import { ArticleCard } from "@/components/ArticleCard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export default function TrendDetail() {
  const search = useSearch();
  const searchParams = new URLSearchParams(search);
  const id = searchParams.get("id");
  
  const [summaryLang, setSummaryLang] = useState<"hi" | "en">("hi");

  const { data, isLoading, isError, refetch } = useGetTrendDetail(
    { id: id || "", lang: "both" }, 
    { 
      query: { 
        enabled: !!id,
        queryKey: getGetTrendDetailQueryKey({ id: id || "", lang: "both" })
      } 
    }
  );

  if (!id) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-4">
        <p className="text-muted-foreground mb-4">No trend selected</p>
        <Link href="/">
          <Button variant="outline">Go Back</Button>
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] bg-background">
        <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-md border-b border-border p-4">
          <Link href="/">
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
        </div>
        <TrendDetailSkeleton />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center p-4">
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h2 className="text-xl font-bold mb-2">Trend not found</h2>
        <p className="text-muted-foreground mb-6 text-center text-sm">
          We couldn't load the details for this trend. It might have expired or there's a network issue.
        </p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => refetch()} data-testid="button-retry-detail">
            Retry
          </Button>
          <Link href="/">
            <Button>Back to Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  const { trend, aiSummaryHi, aiSummaryEn, articles, relatedTags } = data;
  const heatColor = trend.heatScore > 80 ? "text-red-500 bg-red-50 dark:bg-red-950/30" : 
                    trend.heatScore > 50 ? "text-orange-500 bg-orange-50 dark:bg-orange-950/30" : 
                    "text-amber-500 bg-amber-50 dark:bg-amber-950/30";

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col pb-12 overflow-x-hidden">
      {/* Header Nav */}
      <header className="sticky top-0 z-30 bg-background/90 backdrop-blur-xl border-b border-border/50 px-2 py-2 flex items-center justify-between">
        <Link href="/">
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-secondary/20" data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-bold rounded-lg px-2 shadow-sm text-xs">
            #{trend.rank} Trending
          </Badge>
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-secondary/20">
            <Share2 className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="px-4 py-6 sm:py-8 bg-gradient-to-b from-primary/10 to-transparent">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="flex gap-2 items-center mb-3">
              <Badge className="bg-primary hover:bg-primary/90 text-white border-none text-xs rounded-full px-3">
                {trend.categoryHi}
              </Badge>
              <div className={cn("flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-xs shadow-sm border border-border/50", heatColor)}>
                <Flame className="w-3.5 h-3.5 fill-current" />
                <span>Score: {trend.heatScore}</span>
              </div>
            </div>
            
            <h1 className="font-hindi text-3xl sm:text-4xl font-extrabold text-foreground leading-[1.15] mb-2 tracking-tight">
              {trend.tagHi}
            </h1>
            <h2 className="text-lg sm:text-xl text-muted-foreground font-semibold mb-4">
              {trend.tagEn}
            </h2>
            
            <p className="font-hindi text-foreground/80 text-base leading-relaxed">
              {trend.descriptionHi}
            </p>
          </motion.div>
        </section>

        {/* AI Summary Section */}
        {(aiSummaryHi || aiSummaryEn) && (
          <section className="px-4 py-4 mt-2">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="bg-gradient-to-br from-secondary/10 to-transparent border border-secondary/20 rounded-2xl p-5 shadow-sm relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                <Sparkles className="w-24 h-24" />
              </div>
              
              <div className="flex items-center justify-between mb-4 relative z-10">
                <div className="flex items-center gap-2 text-secondary font-bold">
                  <Sparkles className="w-5 h-5 fill-secondary/50" />
                  <h3>AI Summary</h3>
                </div>
                
                <Tabs value={summaryLang} onValueChange={(v) => setSummaryLang(v as "hi"|"en")} className="w-[120px]">
                  <TabsList className="grid w-full grid-cols-2 h-8 rounded-full bg-background/50 backdrop-blur border border-border/50 p-1">
                    <TabsTrigger value="hi" className="rounded-full text-xs font-bold data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground">HI</TabsTrigger>
                    <TabsTrigger value="en" className="rounded-full text-xs font-bold data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground">EN</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
              
              <div className="relative z-10">
                <Tabs value={summaryLang} className="w-full">
                  <TabsContent value="hi" className="mt-0 outline-none">
                    <p className="font-hindi text-base sm:text-lg leading-relaxed text-foreground font-medium">
                      {aiSummaryHi}
                    </p>
                  </TabsContent>
                  <TabsContent value="en" className="mt-0 outline-none">
                    <p className="text-[15px] sm:text-base leading-relaxed text-foreground/90">
                      {aiSummaryEn}
                    </p>
                  </TabsContent>
                </Tabs>
              </div>
            </motion.div>
          </section>
        )}

        {/* Related Articles */}
        {articles && articles.length > 0 && (
          <section className="px-4 py-6 border-t border-border/30 mt-4 bg-muted/30">
            <div className="flex items-center gap-2 mb-5">
              <div className="bg-primary/10 p-2 rounded-xl text-primary">
                <Newspaper className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-lg">Top Coverage</h3>
            </div>
            
            <div className="space-y-4">
              {articles.map((article, idx) => (
                <ArticleCard key={idx} article={article} index={idx} />
              ))}
            </div>
          </section>
        )}

        {/* Related Tags */}
        {relatedTags && relatedTags.length > 0 && (
          <section className="px-4 py-6 border-t border-border/30">
            <div className="flex items-center gap-2 mb-4">
              <Tag className="w-4 h-4 text-muted-foreground" />
              <h3 className="font-bold text-base text-muted-foreground">Related Topics</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {relatedTags.map((tag, idx) => (
                <Badge key={idx} variant="outline" className="text-sm py-1.5 px-3 rounded-full hover:bg-secondary/10 hover:text-secondary cursor-pointer transition-colors border-border/70 text-foreground/80">
                  {tag}
                </Badge>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
