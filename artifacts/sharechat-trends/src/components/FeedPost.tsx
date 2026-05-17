import { Heart, MessageCircle, Share2, Bookmark, MoreHorizontal, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { MockPost } from "@/data/mockPosts";

function formatCount(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "k";
  return String(n);
}

export function FeedPost({ post }: { post: MockPost }) {
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likes);

  const handleLike = () => {
    setLiked((v) => !v);
    setLikeCount((c) => (liked ? c - 1 : c + 1));
  };

  const avatarUrl = `https://i.pravatar.cc/80?u=${post.user.avatarSeed}`;

  return (
    <article className="bg-card border-b border-border/40 pb-1">
      {/* Post Header */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-3">
        <div className="relative flex-shrink-0">
          <img
            src={avatarUrl}
            alt={post.user.name}
            className="w-10 h-10 rounded-full object-cover ring-2 ring-primary/20"
            loading="lazy"
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <span className="font-semibold text-sm text-foreground truncate">{post.user.name}</span>
            {post.user.verified && (
              <CheckCircle2 className="w-3.5 h-3.5 text-primary flex-shrink-0" />
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">@{post.user.handle}</span>
            <span className="text-muted-foreground/40 text-xs">·</span>
            <span className="text-xs text-muted-foreground">{post.timeAgo}</span>
          </div>
        </div>
        <button className="text-muted-foreground/60 hover:text-foreground p-1 rounded-full hover:bg-muted/50 transition-colors">
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="px-4 pb-3">
        <p className="text-sm leading-relaxed text-foreground font-hindi">
          {post.content}
        </p>
      </div>

      {/* Image */}
      {post.imageUrl && (
        <div className="mx-4 mb-3 rounded-2xl overflow-hidden bg-muted">
          <img
            src={post.imageUrl}
            alt="post"
            className="w-full object-cover max-h-[280px]"
            loading="lazy"
          />
        </div>
      )}

      {/* Engagement Bar */}
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-5">
          <button
            onClick={handleLike}
            className={cn(
              "flex items-center gap-1.5 text-sm transition-all active:scale-90",
              liked ? "text-red-500" : "text-muted-foreground hover:text-red-400"
            )}
          >
            <Heart className={cn("w-5 h-5 transition-all", liked && "fill-current scale-110")} />
            <span className="text-xs font-medium">{formatCount(likeCount)}</span>
          </button>

          <button className="flex items-center gap-1.5 text-muted-foreground hover:text-primary text-sm transition-colors">
            <MessageCircle className="w-5 h-5" />
            <span className="text-xs font-medium">{formatCount(post.comments)}</span>
          </button>

          <button className="flex items-center gap-1.5 text-muted-foreground hover:text-green-500 text-sm transition-colors">
            <Share2 className="w-5 h-5" />
            <span className="text-xs font-medium">{formatCount(post.shares)}</span>
          </button>
        </div>

        <button
          onClick={() => setSaved((v) => !v)}
          className={cn(
            "transition-all active:scale-90",
            saved ? "text-primary" : "text-muted-foreground hover:text-primary"
          )}
        >
          <Bookmark className={cn("w-5 h-5", saved && "fill-current")} />
        </button>
      </div>
    </article>
  );
}
