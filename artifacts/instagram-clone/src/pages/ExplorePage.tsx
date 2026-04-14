import { useState } from "react";
import { usePosts } from "@/hooks/useFirestore";
import { orderBy, limit } from "firebase/firestore";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Search, Heart, MessageCircle } from "lucide-react";
import { formatCount } from "@/lib/utils";
import { Link } from "wouter";

export default function ExplorePage() {
  const { posts, loading } = usePosts([orderBy("createdAt", "desc"), limit(60)]);
  const [search, setSearch] = useState("");
  const [selectedPost, setSelectedPost] = useState<(typeof posts)[0] | null>(null);

  const filtered = search
    ? posts.filter(
        (p) =>
          p.username.includes(search.toLowerCase()) ||
          p.caption?.toLowerCase().includes(search.toLowerCase())
      )
    : posts;

  return (
    <div className="max-w-4xl mx-auto px-0 md:px-4 py-4">
      <div className="px-4 md:px-0 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-secondary border-0"
            data-testid="input-search"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-3 gap-0.5">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-square bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-0.5">
          {filtered.map((post, i) => (
            <div
              key={post.id}
              className={`relative cursor-pointer group ${i % 7 === 0 ? "col-span-2 row-span-2" : ""}`}
              onClick={() => setSelectedPost(post)}
              data-testid={`card-explore-${post.id}`}
            >
              {post.mediaType === "video" ? (
                <video
                  src={post.mediaURL}
                  className="w-full h-full object-cover aspect-square"
                  muted
                />
              ) : (
                <img
                  src={post.mediaURL}
                  alt={post.caption}
                  className="w-full h-full object-cover aspect-square"
                />
              )}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 text-white">
                <span className="flex items-center gap-1 font-semibold">
                  <Heart className="w-5 h-5 fill-white" /> {formatCount(post.likesCount)}
                </span>
                <span className="flex items-center gap-1 font-semibold">
                  <MessageCircle className="w-5 h-5 fill-white" /> {formatCount(post.commentsCount)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!selectedPost} onOpenChange={() => setSelectedPost(null)}>
        <DialogContent className="max-w-3xl p-0 gap-0 overflow-hidden">
          {selectedPost && (
            <div className="flex flex-col md:flex-row">
              <div className="flex-1 bg-black flex items-center justify-center">
                {selectedPost.mediaType === "video" ? (
                  <video src={selectedPost.mediaURL} controls className="max-h-[500px] w-full" />
                ) : (
                  <img src={selectedPost.mediaURL} alt="" className="max-h-[500px] w-full object-contain" />
                )}
              </div>
              <div className="w-full md:w-72 p-4">
                <Link href={`/profile/${selectedPost.uid}`} onClick={() => setSelectedPost(null)}>
                  <p className="font-semibold text-sm cursor-pointer hover:underline">{selectedPost.username}</p>
                </Link>
                <p className="text-sm text-muted-foreground mt-1">{selectedPost.caption}</p>
                <div className="flex gap-4 mt-4 text-sm">
                  <span className="flex items-center gap-1">
                    <Heart className="w-4 h-4" /> {formatCount(selectedPost.likesCount)}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageCircle className="w-4 h-4" /> {formatCount(selectedPost.commentsCount)}
                  </span>
                </div>
                <Link href={`/post/${selectedPost.id}`} onClick={() => setSelectedPost(null)}>
                  <button className="text-sm text-blue-500 mt-3 hover:underline">View post</button>
                </Link>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
