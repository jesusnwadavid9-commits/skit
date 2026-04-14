import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { usePosts, useStories, getFollowingIds, toggleLike, isPostLiked, addComment } from "@/hooks/useFirestore";
import { orderBy, limit } from "firebase/firestore";
import { formatTimeAgo, formatCount } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Plus } from "lucide-react";
import { Link } from "wouter";
import { Timestamp } from "firebase/firestore";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

function StoryRing({ hasStory, size = 56 }: { hasStory: boolean; size?: number }) {
  if (!hasStory) return null;
  return (
    <div
      className="rounded-full p-[2px]"
      style={{
        background: "linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)",
        width: size + 6,
        height: size + 6,
      }}
    />
  );
}

function StoriesBar() {
  const { currentUser, userProfile } = useAuth();
  const [followingIds, setFollowingIds] = useState<string[]>([]);

  useEffect(() => {
    if (currentUser) {
      getFollowingIds(currentUser.uid).then((ids) => setFollowingIds([currentUser.uid, ...ids]));
    }
  }, [currentUser]);

  const { stories } = useStories(followingIds);

  const grouped = stories.reduce<Record<string, typeof stories[0][]>>((acc, s) => {
    if (!acc[s.uid]) acc[s.uid] = [];
    acc[s.uid].push(s);
    return acc;
  }, {});

  const userStories = Object.keys(grouped).map((uid) => grouped[uid][0]);

  return (
    <div className="border-b border-border bg-card py-4 px-4 overflow-x-auto">
      <div className="flex items-center gap-4 min-w-max">
        {/* Own story */}
        <Link href="/create">
          <div className="flex flex-col items-center gap-1 cursor-pointer min-w-[64px]">
            <div className="relative">
              <Avatar className="w-14 h-14 border-2 border-border">
                <AvatarImage src={userProfile?.photoURL ?? undefined} />
                <AvatarFallback>{userProfile?.displayName?.[0] ?? "U"}</AvatarFallback>
              </Avatar>
              <div className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center border-2 border-background">
                <Plus className="w-3 h-3 text-white" />
              </div>
            </div>
            <span className="text-xs truncate max-w-[56px] text-center">Your story</span>
          </div>
        </Link>

        {/* Following stories */}
        {userStories.filter((s) => s.uid !== currentUser?.uid).map((story) => (
          <div key={story.uid} className="flex flex-col items-center gap-1 cursor-pointer min-w-[64px]">
            <div className="relative">
              <div
                className="rounded-full p-[2px]"
                style={{ background: "linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)" }}
              >
                <Avatar className="w-14 h-14 border-2 border-background">
                  <AvatarImage src={story.userPhotoURL ?? undefined} />
                  <AvatarFallback>{story.displayName?.[0] ?? "U"}</AvatarFallback>
                </Avatar>
              </div>
            </div>
            <span className="text-xs truncate max-w-[56px] text-center">{story.username}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PostCard({ post }: { post: ReturnType<typeof usePosts>["posts"][0] }) {
  const { currentUser, userProfile } = useAuth();
  const [liked, setLiked] = useState(false);
  const [localLikes, setLocalLikes] = useState(post.likesCount);
  const [saved, setSaved] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (currentUser) {
      isPostLiked(post.id, currentUser.uid).then(setLiked);
    }
  }, [post.id, currentUser]);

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
    setSubmitting(true);
    try {
      await addComment(post.id, {
        uid: currentUser.uid,
        username: userProfile.username,
        userPhotoURL: userProfile.photoURL,
        displayName: userProfile.displayName,
        text: commentText.trim(),
      });
      setCommentText("");
    } finally {
      setSubmitting(false);
    }
  }

  const createdAt = post.createdAt instanceof Timestamp ? post.createdAt.toDate() : new Date(post.createdAt as unknown as string);

  return (
    <article className="border-b border-border bg-card" data-testid={`card-post-${post.id}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <Link href={`/profile/${post.uid}`}>
          <div className="flex items-center gap-3 cursor-pointer">
            <Avatar className="w-8 h-8">
              <AvatarImage src={post.userPhotoURL ?? undefined} />
              <AvatarFallback>{post.displayName?.[0] ?? "U"}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold leading-tight">{post.username}</p>
              {post.location && <p className="text-xs text-muted-foreground">{post.location}</p>}
            </div>
          </div>
        </Link>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreHorizontal className="w-5 h-5" />
        </Button>
      </div>

      {/* Media */}
      <div className="w-full bg-black aspect-square md:aspect-auto">
        {post.mediaType === "video" ? (
          <video
            src={post.mediaURL}
            className="w-full max-h-[600px] object-contain"
            controls
            playsInline
          />
        ) : (
          <img
            src={post.mediaURL}
            alt={post.caption}
            className="w-full max-h-[600px] object-contain"
          />
        )}
      </div>

      {/* Actions */}
      <div className="px-4 pt-2 pb-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={handleLike} className="p-1 transition-transform active:scale-90" data-testid={`button-like-${post.id}`}>
              <Heart
                className="w-6 h-6"
                fill={liked ? "#e1306c" : "none"}
                stroke={liked ? "#e1306c" : "currentColor"}
              />
            </button>
            <Link href={`/post/${post.id}`}>
              <button className="p-1">
                <MessageCircle className="w-6 h-6" />
              </button>
            </Link>
            <button className="p-1">
              <Send className="w-6 h-6" />
            </button>
          </div>
          <button onClick={() => setSaved((s) => !s)} className="p-1" data-testid={`button-save-${post.id}`}>
            <Bookmark
              className="w-6 h-6"
              fill={saved ? "currentColor" : "none"}
            />
          </button>
        </div>

        {/* Likes */}
        {localLikes > 0 && (
          <p className="text-sm font-semibold mt-1">{formatCount(localLikes)} likes</p>
        )}

        {/* Caption */}
        {post.caption && (
          <p className="text-sm mt-1">
            <span className="font-semibold">{post.username}</span>{" "}
            {post.caption}
          </p>
        )}

        {/* Comments */}
        {post.commentsCount > 0 && (
          <Link href={`/post/${post.id}`}>
            <button className="text-sm text-muted-foreground mt-1">
              View all {post.commentsCount} comments
            </button>
          </Link>
        )}

        {/* Timestamp */}
        <p className="text-xs text-muted-foreground mt-1 uppercase tracking-wide">
          {formatTimeAgo(createdAt)}
        </p>
      </div>

      {/* Comment input */}
      <form onSubmit={handleComment} className="flex items-center gap-2 px-4 py-2 border-t border-border">
        <Avatar className="w-7 h-7 flex-shrink-0">
          <AvatarImage src={userProfile?.photoURL ?? undefined} />
          <AvatarFallback>{userProfile?.displayName?.[0] ?? "U"}</AvatarFallback>
        </Avatar>
        <Input
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Add a comment..."
          className="border-0 bg-transparent text-sm focus-visible:ring-0 h-8 p-0 flex-1"
          data-testid={`input-comment-${post.id}`}
        />
        {commentText && (
          <Button
            type="submit"
            variant="ghost"
            className="text-blue-500 font-semibold text-sm h-auto p-0"
            disabled={submitting}
          >
            Post
          </Button>
        )}
      </form>
    </article>
  );
}

export default function HomePage() {
  const { posts, loading, error } = usePosts([orderBy("createdAt", "desc"), limit(20)]);

  return (
    <div className="max-w-lg mx-auto">
      {error === "permission-denied" && (
        <div className="mx-4 mt-4 p-4 rounded-xl border border-yellow-400 bg-yellow-50 dark:bg-yellow-950 text-yellow-800 dark:text-yellow-200 text-sm">
          <p className="font-semibold mb-1">Firebase rules not configured</p>
          <p>
            Your Firebase Security Rules are blocking access. Go to your{" "}
            <a
              href="https://console.firebase.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-medium"
            >
              Firebase Console
            </a>{" "}
            → Firestore Database → Rules, and set them to allow reads/writes for authenticated users.
          </p>
        </div>
      )}
      <StoriesBar />
      <div>
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="border-b border-border p-4 space-y-3">
              <div className="flex items-center gap-3">
                <Skeleton className="w-10 h-10 rounded-full" />
                <Skeleton className="h-4 w-32" />
              </div>
              <Skeleton className="w-full h-64" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))
        ) : posts.length === 0 && !error ? (
          <div className="text-center py-16 text-muted-foreground">
            <p className="text-lg font-semibold">No posts yet</p>
            <p className="text-sm mt-1">Follow people or create a post to get started</p>
          </div>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </div>
    </div>
  );
}
