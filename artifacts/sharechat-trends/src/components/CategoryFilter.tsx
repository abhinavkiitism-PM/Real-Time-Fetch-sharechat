import { type CategoryCount } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface CategoryFilterProps {
  categories: CategoryCount[];
  selectedCategory: string | undefined;
  onSelect: (category: string | undefined) => void;
  lang?: "hi" | "en";
}

const categoryEmoji: Record<string, string> = {
  sports: "🏏",
  entertainment: "🎬",
  politics: "🏛️",
  business: "💰",
  technology: "📱",
  religion: "🎉",
  weather: "🌤️",
  crime: "🚨",
  health: "🏥",
  science: "🔬",
  world: "🌍",
  news: "🗞️",
};

export function CategoryFilter({ categories, selectedCategory, onSelect, lang = "hi" }: CategoryFilterProps) {
  return (
    <ScrollArea className="w-full whitespace-nowrap bg-background z-10 sticky top-[73px] border-b border-border/50">
      <div className="flex w-max space-x-2 px-4 py-3">
        {/* All */}
        <button
          onClick={() => onSelect(undefined)}
          data-testid="filter-all"
          className={cn(
            "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-bold transition-all border",
            selectedCategory === undefined
              ? "bg-primary text-primary-foreground border-primary shadow-sm"
              : "bg-background text-foreground border-border/60 hover:bg-muted/50"
          )}
        >
          <span>⭐</span>
          <span className={cn(lang === "hi" && "font-hindi")}>{lang === "hi" ? "सभी" : "All"}</span>
        </button>

        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.category;
          const emoji = categoryEmoji[cat.category.toLowerCase()] ?? "📌";
          return (
            <button
              key={cat.category}
              onClick={() => onSelect(cat.category)}
              data-testid={`filter-${cat.category}`}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-all border",
                lang === "hi" && "font-hindi",
                isSelected
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-background text-foreground border-border/60 hover:bg-muted/50"
              )}
            >
              <span>{emoji}</span>
              <span>{lang === "hi" ? cat.categoryHi : cat.category}</span>
            </button>
          );
        })}
      </div>
      <ScrollBar orientation="horizontal" className="hidden" />
    </ScrollArea>
  );
}
