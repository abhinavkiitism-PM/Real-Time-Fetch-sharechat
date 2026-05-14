import { type CategoryCount } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";

interface CategoryFilterProps {
  categories: CategoryCount[];
  selectedCategory: string | undefined;
  onSelect: (category: string | undefined) => void;
  lang?: "hi" | "en";
}

export function CategoryFilter({ categories, selectedCategory, onSelect, lang = "hi" }: CategoryFilterProps) {
  return (
    <ScrollArea className="w-full whitespace-nowrap bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10 sticky top-[57px] border-b border-border shadow-sm">
      <div className="flex w-max space-x-2 p-3 px-4">
        <Button
          variant={selectedCategory === undefined ? "default" : "outline"}
          className={cn(
            "rounded-full px-5 font-semibold text-sm transition-all h-9",
            selectedCategory === undefined
              ? "bg-primary text-primary-foreground shadow-md"
              : "bg-background text-muted-foreground hover:bg-secondary/20"
          )}
          onClick={() => onSelect(undefined)}
          data-testid="filter-all"
        >
          {lang === "hi" ? "सभी" : "All"}
        </Button>

        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.category;
          return (
            <Button
              key={cat.category}
              variant={isSelected ? "default" : "outline"}
              className={cn(
                "rounded-full px-5 font-semibold text-sm transition-all h-9 flex items-center gap-1.5",
                lang === "hi" && "font-hindi",
                isSelected
                  ? "bg-secondary text-secondary-foreground shadow-md"
                  : "bg-background text-muted-foreground hover:bg-secondary/20"
              )}
              onClick={() => onSelect(cat.category)}
              data-testid={`filter-${cat.category}`}
            >
              {lang === "hi" ? cat.categoryHi : cat.category}
            </Button>
          );
        })}
      </div>
      <ScrollBar orientation="horizontal" className="hidden" />
    </ScrollArea>
  );
}
