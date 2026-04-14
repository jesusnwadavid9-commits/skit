import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePosts, getUserProfile, isFollowing, followUser, unfollowUser, getFollowingIds } from "@/hooks/useFirestore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Grid3X3, Play, Bookmark, Settings } from "lucide-react";
import { where, orderBy, limit } from "firebase/firestore";
import { formatCount } from "@/lib/utils";
import { Link } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useUpload } from "@/hooks/useStorage";

interface UserProfileData {
  uid: string;
  username: string;
  displayName: string;
  photoURL: string | null;
  bio: string;
  website: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
}

function EditProfileModal({ profile, onClose }: { profile: UserProfileData; onClose: () => void }) {
  const { currentUser, refreshUserProfile } = useAuth();
  const { uploadFile } = useUpload();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [website, setWebsite] = useState(profile.website);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function handleSave() {
    if (!currentUser) return;
    setSaving(true);
    try {
      let photoURL = profile.photoURL;
      if (photoFile) {
        photoURL = await uploadFile(photoFile, `avatars/${currentUser.uid}`);
      }
      await updateDoc(doc(db, "users", currentUser.uid), {
        displayName,
        bio,
        website,
        photoURL,
      });
      await refreshUserProfile();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-2">
            <Avatar className="w-20 h-20">
              <AvatarImage src={photoPreview ?? profile.photoURL ?? undefined} />
              <AvatarFallback>{profile.displayName?.[0]}</AvatarFallback>
            </Avatar>
            <label className="text-blue-500 font-semibold text-sm cursor-pointer">
              Change photo
              <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </label>
          </div>
          <div>
            <Label>Display Name</Label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div>
            <Label>Bio</Label>
            <Textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} />
          </div>
          <div>
            <Label>Website</Label>
            <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" />
          </div>
          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? "Saving..." : "Save"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PostGrid({ posts }: { posts: ReturnType<typeof usePosts>["posts"] }) {
  return (
    <div className="grid grid-cols-3 gap-0.5">
      {posts.map((post) => (
        <Link key={post.id} href={`/post/${post.id}`}>
          <div className="relative aspect-square cursor-pointer group">
            {post.mediaType === "video" ? (
              <video src={post.mediaURL} className="w-full h-full object-cover" muted />
            ) : (
              <img src={post.mediaURL} alt="" className="w-full h-full object-cover" />
            )}
            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function ProfilePage() {
  const params = useParams() as { uid: string };
  const { uid } = params;
  const { currentUser } = useAuth();
  const isOwnProfile = currentUser?.uid === uid;

  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [following, setFollowing] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  const { posts: allPosts, loading: postsLoading } = usePosts([
    where("uid", "==", uid),
    orderBy("createdAt", "desc"),
    limit(30),
  ]);

  const posts = allPosts.filter((p) => !p.isReel);
  const reels = allPosts.filter((p) => p.isReel || p.mediaType === "video");

  useEffect(() => {
    async function load() {
      const data = await getUserProfile(uid);
      if (data) setProfile(data as UserProfileData);
      setLoadingProfile(false);
    }
    load();
  }, [uid]);

  useEffect(() => {
    if (currentUser && !isOwnProfile) {
      isFollowing(currentUser.uid, uid).then(setFollowing);
    }
  }, [currentUser, uid, isOwnProfile]);

  async function handleFollow() {
    if (!currentUser) return;
    if (following) {
      await unfollowUser(currentUser.uid, uid);
      setFollowing(false);
      setProfile((p) => p ? { ...p, followersCount: p.followersCount - 1 } : p);
    } else {
      await followUser(currentUser.uid, uid);
      setFollowing(true);
      setProfile((p) => p ? { ...p, followersCount: p.followersCount + 1 } : p);
    }
  }

  if (loadingProfile) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <div className="flex items-center gap-6 mb-6">
          <Skeleton className="w-20 h-20 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <div className="text-center py-20 text-muted-foreground">User not found</div>;
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Profile header */}
      <div className="px-4 py-6">
        <div className="flex items-start gap-6 md:gap-12">
          <div
            className="rounded-full p-[3px] flex-shrink-0"
            style={{ background: "linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)" }}
          >
            <Avatar className="w-20 h-20 md:w-28 md:h-28 border-3 border-background">
              <AvatarImage src={profile.photoURL ?? undefined} />
              <AvatarFallback className="text-2xl">{profile.displayName?.[0]}</AvatarFallback>
            </Avatar>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <h2 className="text-xl font-light">{profile.username}</h2>
              {isOwnProfile ? (
                <>
                  <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                    Edit profile
                  </Button>
                  <button className="p-1">
                    <Settings className="w-5 h-5" />
                  </button>
                </>
              ) : (
                <>
                  <Button
                    size="sm"
                    onClick={handleFollow}
                    variant={following ? "outline" : "default"}
                    data-testid="button-follow"
                    style={following ? {} : { background: "#0095f6", border: "none" }}
                  >
                    {following ? "Following" : "Follow"}
                  </Button>
                  <Link href={`/messages`}>
                    <Button variant="outline" size="sm">Message</Button>
                  </Link>
                </>
              )}
            </div>

            <div className="flex gap-6 mb-4">
              <div className="text-center md:text-left">
                <span className="font-semibold">{formatCount(profile.postsCount)}</span>
                <span className="text-muted-foreground text-sm"> posts</span>
              </div>
              <div className="text-center md:text-left">
                <span className="font-semibold">{formatCount(profile.followersCount)}</span>
                <span className="text-muted-foreground text-sm"> followers</span>
              </div>
              <div className="text-center md:text-left">
                <span className="font-semibold">{formatCount(profile.followingCount)}</span>
                <span className="text-muted-foreground text-sm"> following</span>
              </div>
            </div>

            <div>
              <p className="font-semibold text-sm">{profile.displayName}</p>
              {profile.bio && <p className="text-sm whitespace-pre-wrap">{profile.bio}</p>}
              {profile.website && (
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 font-semibold"
                >
                  {profile.website}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="posts" className="border-t border-border">
        <TabsList className="w-full bg-transparent border-b border-border rounded-none h-12">
          <TabsTrigger value="posts" className="flex-1 gap-2 rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent">
            <Grid3X3 className="w-4 h-4" />
            <span className="text-xs uppercase tracking-widest font-semibold hidden md:inline">Posts</span>
          </TabsTrigger>
          <TabsTrigger value="reels" className="flex-1 gap-2 rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent">
            <Play className="w-4 h-4" />
            <span className="text-xs uppercase tracking-widest font-semibold hidden md:inline">Reels</span>
          </TabsTrigger>
          <TabsTrigger value="saved" className="flex-1 gap-2 rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent">
            <Bookmark className="w-4 h-4" />
            <span className="text-xs uppercase tracking-widest font-semibold hidden md:inline">Saved</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="posts" className="mt-0">
          {postsLoading ? (
            <div className="grid grid-cols-3 gap-0.5">
              {Array.from({ length: 9 }).map((_, i) => (
                <Skeleton key={i} className="aspect-square" />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground">No posts yet</div>
          ) : (
            <PostGrid posts={posts} />
          )}
        </TabsContent>

        <TabsContent value="reels" className="mt-0">
          {reels.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground">No reels yet</div>
          ) : (
            <PostGrid posts={reels} />
          )}
        </TabsContent>

        <TabsContent value="saved" className="mt-0">
          {isOwnProfile ? (
            <div className="text-center py-20 text-muted-foreground">Saved posts appear here</div>
          ) : (
            <div className="text-center py-20 text-muted-foreground">This content is private</div>
          )}
        </TabsContent>
      </Tabs>

      {editOpen && <EditProfileModal profile={profile} onClose={() => setEditOpen(false)} />}
    </div>
  );
}
