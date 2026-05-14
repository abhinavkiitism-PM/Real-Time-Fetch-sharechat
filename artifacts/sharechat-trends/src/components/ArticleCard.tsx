import { type RelatedArticle } from "@workspace/api-client-react";
import { formatDistanceToNow } from "date-fns";
import { ExternalLink, Newspaper, Clock } from "lucide-react";
import { motion } from "framer-motion";

interface ArticleCardProps {
  article: RelatedArticle;
  index: number;
}

export function ArticleCard({ article, index }: ArticleCardProps) {
  const publishedDate = new Date(article.publishedAt);
  const timeAgo = formatDistanceToNow(publishedDate, { addSuffix: true });

  return (
    <motion.a
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.1 }}
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block group bg-card border border-border rounded-xl p-3 shadow-sm hover:shadow-md transition-all hover:border-primary/40 active:scale-[0.99]"
      data-testid={`article-link-${index}`}
    >
      <div className="flex gap-4">
        {article.imageUrl ? (
          <div className="flex-shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden bg-muted">
            <img 
              src={article.imageUrl} 
              alt={article.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
          </div>
        ) : (
          <div className="flex-shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
            <Newspaper className="w-8 h-8 opacity-50" />
          </div>
        )}
        
        <div className="flex-1 min-w-0 flex flex-col justify-between py-1">
          <div>
            <h4 className="font-hindi font-bold text-[15px] sm:text-base leading-tight text-card-foreground line-clamp-2 group-hover:text-primary transition-colors">
              {article.titleHi || article.title}
            </h4>
            {article.snippetHi && (
              <p className="font-hindi text-xs sm:text-sm text-muted-foreground line-clamp-2 mt-1.5 leading-snug">
                {article.snippetHi}
              </p>
            )}
          </div>
          
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-secondary flex items-center gap-1">
                {article.source}
              </span>
              <span className="text-[10px] sm:text-xs text-muted-foreground flex items-center gap-1 font-medium">
                <Clock className="w-3 h-3" />
                {timeAgo}
              </span>
            </div>
            <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </div>
        </div>
      </div>
    </motion.a>
  );
}
