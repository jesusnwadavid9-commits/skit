import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useUpload } from "@/hooks/useStorage";
import { db } from "@/lib/firebase";
import { addDoc, collection, serverTimestamp, doc, updateDoc, increment } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { ImagePlus, Video, X, MapPin } from "lucide-react";

export default function CreatePostPage() {
  const { currentUser, userProfile } = useAuth();
  const { uploadFile, progress, uploading } = useUpload();
  const [, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [caption, setCaption] = useState("");
  const [location, setLocation2] = useState("");
  const [isReel, setIsReel] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const type = f.type.startsWith("video/") ? "video" : "image";
    setMediaType(type);
    setFile(f);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(f);
    if (type === "video") setIsReel(true);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (!f) return;
    const type = f.type.startsWith("video/") ? "video" : "image";
    setMediaType(type);
    setFile(f);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(f);
    if (type === "video") setIsReel(true);
  }

  async function handleSubmit() {
    if (!file || !currentUser || !userProfile) return;
    setError("");
    setSubmitting(true);
    try {
      const path = `posts/${currentUser.uid}/${Date.now()}_${file.name}`;
      const mediaURL = await uploadFile(file, path);

      await addDoc(collection(db, "posts"), {
        uid: currentUser.uid,
        username: userProfile.username,
        userPhotoURL: userProfile.photoURL,
        displayName: userProfile.displayName,
        mediaURL,
        mediaType,
        caption,
        location,
        isReel: isReel && mediaType === "video",
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, "users", currentUser.uid), {
        postsCount: increment(1),
      });

      setLocation("/");
    } catch (err: unknown) {
      setError((err as Error).message || "Failed to upload post");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-6">Create new post</h1>

      {!preview ? (
        <div
          className="border-2 border-dashed border-border rounded-2xl p-16 flex flex-col items-center justify-center gap-4 cursor-pointer hover:bg-accent transition-colors"
          onClick={() => fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          data-testid="dropzone-upload"
        >
          <div className="flex gap-4">
            <ImagePlus className="w-12 h-12 text-muted-foreground" />
            <Video className="w-12 h-12 text-muted-foreground" />
          </div>
          <p className="text-xl font-light text-muted-foreground">Drag photos and videos here</p>
          <Button
            onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
            style={{ background: "#0095f6", border: "none" }}
          >
            Select from computer
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Preview */}
          <div className="relative rounded-xl overflow-hidden bg-black">
            <button
              onClick={() => { setPreview(null); setFile(null); }}
              className="absolute top-3 right-3 z-10 bg-black/60 rounded-full p-1"
            >
              <X className="w-4 h-4 text-white" />
            </button>
            {mediaType === "video" ? (
              <video src={preview} controls className="w-full max-h-[400px] object-contain" />
            ) : (
              <img src={preview} alt="Preview" className="w-full max-h-[400px] object-contain" />
            )}
          </div>

          {/* Caption */}
          <div>
            <Label htmlFor="caption">Caption</Label>
            <Textarea
              id="caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a caption..."
              rows={4}
              className="mt-1 resize-none"
              data-testid="input-caption"
            />
          </div>

          {/* Location */}
          <div>
            <Label htmlFor="location">Location</Label>
            <div className="relative mt-1">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation2(e.target.value)}
                placeholder="Add location"
                className="pl-9"
                data-testid="input-location"
              />
            </div>
          </div>

          {/* Reel toggle for videos */}
          {mediaType === "video" && (
            <div className="flex items-center justify-between">
              <Label htmlFor="reel-toggle">Share as Reel</Label>
              <Switch
                id="reel-toggle"
                checked={isReel}
                onCheckedChange={setIsReel}
                data-testid="switch-reel"
              />
            </div>
          )}

          {/* Upload progress */}
          {uploading && (
            <div className="space-y-2">
              <Progress value={progress} />
              <p className="text-sm text-muted-foreground text-center">Uploading... {progress}%</p>
            </div>
          )}

          {error && <p className="text-destructive text-sm">{error}</p>}

          <Button
            onClick={handleSubmit}
            disabled={submitting || uploading}
            className="w-full font-semibold"
            data-testid="button-submit-post"
            style={{ background: "#0095f6", border: "none" }}
          >
            {submitting || uploading ? "Sharing..." : "Share"}
          </Button>
        </div>
      )}
    </div>
  );
}
