import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePost, useComments, toggleLike, isPostLiked, addComment } from "@/hooks/useFirestore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal, ArrowLeft } from "lucide-react";
import { formatTimeAgo, formatCount } from "@/lib/utils";
import { Link, useLocation } from "wouter";
import { Timestamp } from "firebase/firestore";

export default function PostDetailPage() {
  const params = useParams() as { postId: string };
  const { postId } = params;
  const { currentUser, userProfile } = useAuth();
  const { post, loading } = usePost(postId);
  const { comments } = useComments(postId);
  const [liked, setLiked] = useState(false);
  const [localLikes, setLocalLikes] = useState(0);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (post) setLocalLikes(post.likesCount);
  }, [post]);

  useEffect(() => {
    if (currentUser && postId) {
      isPostLiked(postId, currentUser.uid).then(setLiked);
    }
  }, [postId, currentUser]);

  async function handleLike() {
    if (!currentUser) return;
    const newLiked = !liked;
    setLiked(newLiked);
    setLocalLikes((n) => n + (newLiked ? 1 : -1));
    await toggleLike(postId, currentUser.uid);
  }

  async function handleComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim() || !currentUser || !userProfile) return;
    setSubmitting(true);
    try {
      await addComment(postId, {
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

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <Skeleton className="w-full h-96" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-4xl mx-auto p-4 text-center py-20 text-muted-foreground">
        <p>Post not found</p>
      </div>
    );
  }

  const createdAt = post.createdAt instanceof Timestamp ? post.createdAt.toDate() : new Date(post.createdAt as unknown as string);

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border md:hidden">
        <button onClick={() => setLocation(-1 as unknown as string)} className="p-1">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="font-semibold">Post</h2>
      </div>

      <div className="flex flex-col md:flex-row border-b border-border bg-card">
        {/* Media */}
        <div className="md:flex-1 bg-black flex items-center justify-center">
          {post.mediaType === "video" ? (
            <video src={post.mediaURL} controls className="w-full max-h-[600px] object-contain" />
          ) : (
            <img src={post.mediaURL} alt={post.caption} className="w-full max-h-[600px] object-contain" />
          )}
        </div>

        {/* Sidebar */}
        <div className="md:w-80 flex flex-col border-l border-border">
          {/* Author header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <Link href={`/profile/${post.uid}`}>
              <div className="flex items-center gap-3 cursor-pointer">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={post.userPhotoURL ?? undefined} />
                  <AvatarFallback>{post.displayName?.[0]}</AvatarFallback>
                </Avatar>
                <p className="font-semibold text-sm">{post.username}</p>
              </div>
            </Link>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="w-5 h-5" />
            </Button>
          </div>

          {/* Comments list */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 max-h-96 md:max-h-none">
            {/* Caption as first comment */}
            {post.caption && (
              <div className="flex items-start gap-3">
                <Avatar className="w-8 h-8 flex-shrink-0">
                  <AvatarImage src={post.userPhotoURL ?? undefined} />
                  <AvatarFallback>{post.displayName?.[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm">
                    <span className="font-semibold">{post.username}</span>{" "}
                    {post.caption}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">{formatTimeAgo(createdAt)}</p>
                </div>
              </div>
            )}

            {comments.map((comment) => {
              const commentAt = comment.createdAt instanceof Timestamp ? comment.createdAt.toDate() : new Date();
              return (
                <div key={comment.id} className="flex items-start gap-3" data-testid={`comment-${comment.id}`}>
                  <Avatar className="w-8 h-8 flex-shrink-0">
                    <AvatarImage src={comment.userPhotoURL ?? undefined} />
                    <AvatarFallback>{comment.displayName?.[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm">
                      <span className="font-semibold">{comment.username}</span>{" "}
                      {comment.text}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">{formatTimeAgo(commentAt)}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="border-t border-border px-4 pt-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-4">
                <button onClick={handleLike} className="p-1 transition-transform active:scale-90">
                  <Heart
                    className="w-6 h-6"
                    fill={liked ? "#e1306c" : "none"}
                    stroke={liked ? "#e1306c" : "currentColor"}
                  />
                </button>
                <button className="p-1">
                  <MessageCircle className="w-6 h-6" />
                </button>
                <button className="p-1">
                  <Send className="w-6 h-6" />
                </button>
              </div>
              <button className="p-1">
                <Bookmark className="w-6 h-6" />
              </button>
            </div>
            {localLikes > 0 && (
              <p className="text-sm font-semibold">{formatCount(localLikes)} likes</p>
            )}
            <p className="text-xs text-muted-foreground uppercase tracking-wide mt-1 mb-3">
              {formatTimeAgo(createdAt)}
            </p>
          </div>

          {/* Comment input */}
          <form onSubmit={handleComment} className="flex items-center gap-2 px-4 py-3 border-t border-border">
            <Input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 border-0 bg-transparent text-sm focus-visible:ring-0 h-8 p-0"
              data-testid="input-post-comment"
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
        </div>
      </div>
    </div>
  );
}
