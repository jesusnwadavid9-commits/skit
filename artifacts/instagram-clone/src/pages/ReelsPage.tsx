import { useState, useRef, useEffect } from "react";
import { usePosts } from "@/hooks/useFirestore";
import { orderBy, limit, where } from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { toggleLike, isPostLiked, addComment } from "@/hooks/useFirestore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Heart, MessageCircle, Send, Bookmark, Music2, Play } from "lucide-react";
import { formatCount } from "@/lib/utils";
import { Link } from "wouter";

function ReelCard({ post, active }: { post: ReturnType<typeof usePosts>["posts"][0]; active: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { currentUser, userProfile } = useAuth();
  const [liked, setLiked] = useState(false);
  const [localLikes, setLocalLikes] = useState(post.likesCount);
  const [playing, setPlaying] = useState(true);
  const [showComment, setShowComment] = useState(false);
  const [commentText, setCommentText] = useState("");

  useEffect(() => {
    if (currentUser) isPostLiked(post.id, currentUser.uid).then(setLiked);
  }, [post.id, currentUser]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (active) {
      video.play().catch(() => {});
      setPlaying(true);
    } else {
      video.pause();
      video.currentTime = 0;
    }
  }, [active]);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  }

  async function handleLike() {
    if (!currentUser) return;
    const newLiked = !liked;
    setLiked(newLiked);
    setLocalLikes((n) => n + (newLiked ? 1 : -1));
    await toggleLike(post.id, currentUser.uid);
  }

  async function handleComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim() || !currentUser || !userProfile) return;
    await addComment(post.id, {
      uid: currentUser.uid,
      username: userProfile.username,
      userPhotoURL: userProfile.photoURL,
      displayName: userProfile.displayName,
      text: commentText.trim(),
    });
    setCommentText("");
    setShowComment(false);
  }

  return (
    <div className="relative w-full h-[100dvh] bg-black flex items-center justify-center snap-start snap-always">
      {post.mediaURL ? (
        <video
          ref={videoRef}
          src={post.mediaURL}
          className="h-full w-full object-cover"
          loop
          playsInline
          muted={false}
          onClick={togglePlay}
        />
      ) : (
        <img src={post.mediaURL} alt="" className="h-full w-full object-cover" />
      )}

      {!playing && (
        <button onClick={togglePlay} className="absolute inset-0 flex items-center justify-center">
          <Play className="w-16 h-16 text-white opacity-80 fill-white" />
        </button>
      )}

      {/* Right actions */}
      <div className="absolute right-3 bottom-24 flex flex-col items-center gap-6">
        <button onClick={handleLike} className="flex flex-col items-center gap-1">
          <Heart
            className="w-7 h-7"
            fill={liked ? "#e1306c" : "none"}
            stroke={liked ? "#e1306c" : "white"}
          />
          <span className="text-white text-xs font-semibold">{formatCount(localLikes)}</span>
        </button>
        <button
          onClick={() => setShowComment((s) => !s)}
          className="flex flex-col items-center gap-1"
        >
          <MessageCircle className="w-7 h-7 text-white" />
          <span className="text-white text-xs font-semibold">{formatCount(post.commentsCount)}</span>
        </button>
        <button className="flex flex-col items-center gap-1">
          <Send className="w-7 h-7 text-white" />
        </button>
        <button className="flex flex-col items-center gap-1">
          <Bookmark className="w-7 h-7 text-white" />
        </button>
        <div
          className="w-10 h-10 rounded-full border-2 border-white bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center animate-spin"
          style={{ animationDuration: "4s" }}
        >
          <Music2 className="w-4 h-4 text-white" />
        </div>
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-16 left-3 right-16 text-white">
        <Link href={`/profile/${post.uid}`}>
          <div className="flex items-center gap-2 mb-2">
            <Avatar className="w-9 h-9 border-2 border-white">
              <AvatarImage src={post.userPhotoURL ?? undefined} />
              <AvatarFallback>{post.displayName?.[0]}</AvatarFallback>
            </Avatar>
            <span className="font-semibold text-sm">{post.username}</span>
            <span className="text-sm opacity-80">•</span>
            <button className="text-sm font-semibold">Follow</button>
          </div>
        </Link>
        {post.caption && <p className="text-sm line-clamp-2">{post.caption}</p>}
        <div className="flex items-center gap-1 mt-1">
          <Music2 className="w-3 h-3" />
          <span className="text-xs opacity-80">Original audio</span>
        </div>
      </div>

      {/* Comment overlay */}
      {showComment && (
        <form
          onSubmit={handleComment}
          className="absolute bottom-4 left-4 right-4 flex items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <Avatar className="w-7 h-7 flex-shrink-0">
            <AvatarImage src={userProfile?.photoURL ?? undefined} />
            <AvatarFallback>{userProfile?.displayName?.[0]}</AvatarFallback>
          </Avatar>
          <Input
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Add a comment..."
            className="flex-1 bg-white/20 text-white placeholder:text-white/60 border-white/30"
            autoFocus
          />
          {commentText && (
            <button type="submit" className="text-white font-semibold text-sm">
              Post
            </button>
          )}
        </form>
      )}
    </div>
  );
}

export default function ReelsPage() {
  const { posts, loading } = usePosts([orderBy("createdAt", "desc"), limit(30)]);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.index);
            setActiveIndex(idx);
          }
        });
      },
      { threshold: 0.6 }
    );
    const items = container.querySelectorAll("[data-index]");
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [posts]);

  const reelPosts = posts.filter((p) => p.mediaType === "video" || p.isReel);

  if (loading) {
    return (
      <div className="h-[100dvh] bg-black flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-white rounded-full animate-spin border-t-transparent" />
      </div>
    );
  }

  if (reelPosts.length === 0) {
    return (
      <div className="h-[100dvh] bg-black flex items-center justify-center text-white text-center">
        <div>
          <p className="text-lg font-semibold">No reels yet</p>
          <p className="text-sm opacity-60 mt-1">Create a video post to see it here</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-[100dvh] overflow-y-scroll snap-y snap-mandatory"
      style={{ scrollbarWidth: "none" }}
    >
      {reelPosts.map((post, i) => (
        <div key={post.id} data-index={i}>
          <ReelCard post={post} active={i === activeIndex} />
        </div>
      ))}
    </div>
  );
}
