import { useState } from "react";
import { Link } from "wouter";
import { Search, TrendingUp, Bell, Home, Compass, PlusSquare, User, Flame } from "lucide-react";
import { FeedPost } from "@/components/FeedPost";
import { TrendingInterstitial } from "@/components/TrendingInterstitial";
import { MOCK_POSTS } from "@/data/mockPosts";
import { useGetTrends } from "@workspace/api-client-react";
import { useLang } from "@/context/LangContext";
import { motion } from "framer-motion";

type Tab = "home" | "discover" | "notifications" | "profile";

export default function Feed() {
  const [activeTab, setActiveTab] = useState<Tab>("home");
  const { lang } = useLang();
  const { data: trendsData } = useGetTrends({ limit: 3 });
  const topTrend = trendsData?.trends?.[0];

  // Interleave: every 4th slot (after position 3, 7, 11, 15...) is a trending card
  const feedItems: Array<{ type: "post"; postIndex: number } | { type: "trending"; slotIndex: number }> = [];
  let trendSlot = 0;
  for (let i = 0; i < MOCK_POSTS.length; i++) {
    feedItems.push({ type: "post", postIndex: i });
    if ((i + 1) % 3 === 0) {
      feedItems.push({ type: "trending", slotIndex: trendSlot++ });
    }
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-xl border-b border-border/50 shadow-sm">
        <div className="flex items-center justify-between px-4 h-14">
          {/* Brand */}
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-sm">
              <span className="text-white font-black text-sm">SC</span>
            </div>
            <span className="font-black text-lg tracking-tight text-foreground">
              Share<span className="text-primary">Chat</span>
            </span>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-1">
            <button className="p-2 rounded-full hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors">
              <Search className="w-5 h-5" />
            </button>

            <button className="p-2 rounded-full hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
            </button>

            {/* Trending Entry Point */}
            <Link href="/trends">
              <button className="flex items-center gap-1.5 bg-primary/10 hover:bg-primary/20 text-primary px-3 py-1.5 rounded-full transition-all active:scale-95 ml-1 border border-primary/20">
                <Flame className="w-4 h-4 fill-primary/30" />
                <span className="text-xs font-bold">
                  {lang === "hi" ? "ट्रेंड्स" : "Trends"}
                </span>
              </button>
            </Link>
          </div>
        </div>

        {/* Live trending ticker — shows top trending topic */}
        {topTrend && (
          <Link href="/trends">
            <div className="flex items-center gap-2 px-4 py-2 bg-primary/5 border-t border-primary/10 overflow-hidden cursor-pointer hover:bg-primary/10 transition-colors">
              <div className="flex items-center gap-1 flex-shrink-0">
                <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                <span className="text-[10px] font-bold text-red-500 uppercase tracking-wider">LIVE</span>
              </div>
              <div className="flex items-center gap-1.5 overflow-hidden">
                <Flame className="w-3 h-3 text-primary fill-primary/40 flex-shrink-0" />
                <p className="text-xs font-semibold text-foreground truncate font-hindi">
                  {lang === "hi" ? topTrend.tagHi : topTrend.tagEn}
                  <span className="text-muted-foreground font-normal ml-1.5">
                    — {lang === "hi" ? topTrend.descriptionHi : topTrend.descriptionEn}
                  </span>
                </p>
              </div>
            </div>
          </Link>
        )}
      </header>

      {/* Feed */}
      <main className="flex-1 pb-20">
        {feedItems.map((item, idx) => {
          if (item.type === "post") {
            const post = MOCK_POSTS[item.postIndex];
            return (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.3) }}
              >
                <FeedPost post={post} />
              </motion.div>
            );
          }
          return (
            <motion.div
              key={`trending-${item.slotIndex}`}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: Math.min(idx * 0.03, 0.4) }}
            >
              <TrendingInterstitial slotIndex={item.slotIndex * 3} />
            </motion.div>
          );
        })}
      </main>

      {/* Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-30 bg-background/95 backdrop-blur-xl border-t border-border/50 safe-area-pb">
        <div className="flex items-center justify-around px-2 py-2">
          {[
            { id: "home" as Tab, icon: Home, label: lang === "hi" ? "होम" : "Home" },
            { id: "discover" as Tab, icon: Compass, label: lang === "hi" ? "खोजें" : "Discover" },
            { id: "create" as Tab, icon: PlusSquare, label: lang === "hi" ? "बनाएं" : "Create", isCreate: true },
            { id: "notifications" as Tab, icon: Bell, label: lang === "hi" ? "सूचना" : "Alerts" },
            { id: "profile" as Tab, icon: User, label: lang === "hi" ? "प्रोफाइल" : "Profile" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all ${
                (tab as { isCreate?: boolean }).isCreate
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/30 px-5"
                  : activeTab === tab.id
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className={`w-5 h-5 ${(tab as { isCreate?: boolean }).isCreate ? "" : activeTab === tab.id ? "fill-primary/20" : ""}`} />
              <span className="text-[10px] font-semibold">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
