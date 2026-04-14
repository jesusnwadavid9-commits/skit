import { useState, useEffect } from "react";
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  where,
  getDocs,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  increment,
  setDoc,
  Timestamp,
  QueryConstraint,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

export interface Post {
  id: string;
  uid: string;
  username: string;
  userPhotoURL: string | null;
  displayName: string;
  mediaURL: string;
  mediaType: "image" | "video";
  caption: string;
  likesCount: number;
  commentsCount: number;
  createdAt: Timestamp;
  isReel?: boolean;
  location?: string;
  tags?: string[];
}

export interface Story {
  id: string;
  uid: string;
  username: string;
  userPhotoURL: string | null;
  displayName: string;
  mediaURL: string;
  mediaType: "image" | "video";
  createdAt: Timestamp;
  expiresAt: Timestamp;
  viewedBy: string[];
}

export interface Comment {
  id: string;
  uid: string;
  username: string;
  userPhotoURL: string | null;
  displayName: string;
  text: string;
  createdAt: Timestamp;
  likesCount: number;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  mediaURL?: string;
  createdAt: Timestamp;
  read: boolean;
}

export interface Conversation {
  id: string;
  participants: string[];
  participantProfiles: Record<string, { username: string; photoURL: string | null; displayName: string }>;
  lastMessage: string;
  lastMessageAt: Timestamp;
  unreadCount: Record<string, number>;
}

export function usePosts(constraints: QueryConstraint[] = []) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, "posts"), ...constraints);
    const unsub = onSnapshot(
      q,
      (snap) => {
        setPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Post)));
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error("usePosts error:", err);
        setError(err.code === "permission-denied" ? "permission-denied" : err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  return { posts, loading, error };
}

export function usePost(postId: string) {
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!postId) return;
    const unsub = onSnapshot(
      doc(db, "posts", postId),
      (snap) => {
        if (snap.exists()) setPost({ id: snap.id, ...snap.data() } as Post);
        setLoading(false);
      },
      (err) => {
        console.error("usePost error:", err);
        setLoading(false);
      }
    );
    return unsub;
  }, [postId]);

  return { post, loading };
}

export function useComments(postId: string) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!postId) return;
    const q = query(
      collection(db, "posts", postId, "comments"),
      orderBy("createdAt", "asc")
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setComments(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Comment)));
        setLoading(false);
      },
      (err) => {
        console.error("useComments error:", err);
        setLoading(false);
      }
    );
    return unsub;
  }, [postId]);

  return { comments, loading };
}

export function useStories(followingIds: string[]) {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (followingIds.length === 0) {
      setLoading(false);
      return;
    }
    const now = Timestamp.now();
    const q = query(
      collection(db, "stories"),
      where("uid", "in", followingIds.slice(0, 10)),
      where("expiresAt", ">", now),
      orderBy("expiresAt", "asc")
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setStories(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Story)));
        setLoading(false);
      },
      (err) => {
        console.error("useStories error:", err);
        setLoading(false);
      }
    );
    return unsub;
  }, [followingIds.join(",")]);

  return { stories, loading };
}

export function useConversations(uid: string) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;
    const q = query(
      collection(db, "conversations"),
      where("participants", "array-contains", uid),
      orderBy("lastMessageAt", "desc")
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setConversations(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Conversation)));
        setLoading(false);
      },
      (err) => {
        console.error("useConversations error:", err);
        setLoading(false);
      }
    );
    return unsub;
  }, [uid]);

  return { conversations, loading };
}

export function useMessages(conversationId: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!conversationId) return;
    const q = query(
      collection(db, "conversations", conversationId, "messages"),
      orderBy("createdAt", "asc"),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Message)));
        setLoading(false);
      },
      (err) => {
        console.error("useMessages error:", err);
        setLoading(false);
      }
    );
    return unsub;
  }, [conversationId]);

  return { messages, loading };
}

export async function toggleLike(postId: string, uid: string) {
  const likeRef = doc(db, "posts", postId, "likes", uid);
  const snap = await getDoc(likeRef);
  if (snap.exists()) {
    await deleteDoc(likeRef);
    await updateDoc(doc(db, "posts", postId), { likesCount: increment(-1) });
    return false;
  } else {
    await setDoc(likeRef, { uid, createdAt: serverTimestamp() });
    await updateDoc(doc(db, "posts", postId), { likesCount: increment(1) });
    return true;
  }
}

export async function isPostLiked(postId: string, uid: string) {
  const snap = await getDoc(doc(db, "posts", postId, "likes", uid));
  return snap.exists();
}

export async function addComment(postId: string, comment: Omit<Comment, "id" | "createdAt" | "likesCount">) {
  const ref = await addDoc(collection(db, "posts", postId, "comments"), {
    ...comment,
    createdAt: serverTimestamp(),
    likesCount: 0,
  });
  await updateDoc(doc(db, "posts", postId), { commentsCount: increment(1) });
  return ref.id;
}

export async function deletePost(postId: string, uid: string) {
  await deleteDoc(doc(db, "posts", postId));
  await updateDoc(doc(db, "users", uid), { postsCount: increment(-1) });
}

export async function followUser(currentUid: string, targetUid: string) {
  await setDoc(doc(db, "users", currentUid, "following", targetUid), { createdAt: serverTimestamp() });
  await setDoc(doc(db, "users", targetUid, "followers", currentUid), { createdAt: serverTimestamp() });
  await updateDoc(doc(db, "users", currentUid), { followingCount: increment(1) });
  await updateDoc(doc(db, "users", targetUid), { followersCount: increment(1) });
}

export async function unfollowUser(currentUid: string, targetUid: string) {
  await deleteDoc(doc(db, "users", currentUid, "following", targetUid));
  await deleteDoc(doc(db, "users", targetUid, "followers", currentUid));
  await updateDoc(doc(db, "users", currentUid), { followingCount: increment(-1) });
  await updateDoc(doc(db, "users", targetUid), { followersCount: increment(-1) });
}

export async function isFollowing(currentUid: string, targetUid: string) {
  const snap = await getDoc(doc(db, "users", currentUid, "following", targetUid));
  return snap.exists();
}

export async function getFollowingIds(uid: string): Promise<string[]> {
  const snap = await getDocs(collection(db, "users", uid, "following"));
  return snap.docs.map((d) => d.id);
}

export async function getUserProfile(uid: string) {
  const snap = await getDoc(doc(db, "users", uid));
  if (snap.exists()) return snap.data();
  return null;
}

export async function sendMessage(conversationId: string, senderId: string, text: string, otherUid: string) {
  await addDoc(collection(db, "conversations", conversationId, "messages"), {
    senderId,
    text,
    createdAt: serverTimestamp(),
    read: false,
  });
  await updateDoc(doc(db, "conversations", conversationId), {
    lastMessage: text,
    lastMessageAt: serverTimestamp(),
    [`unreadCount.${otherUid}`]: increment(1),
  });
}

export async function getOrCreateConversation(uid1: string, uid2: string, profiles: Conversation["participantProfiles"]) {
  const q = query(
    collection(db, "conversations"),
    where("participants", "array-contains", uid1)
  );
  const snap = await getDocs(q);
  const existing = snap.docs.find((d) => {
    const participants: string[] = d.data().participants;
    return participants.includes(uid2);
  });
  if (existing) return existing.id;

  const ref = await addDoc(collection(db, "conversations"), {
    participants: [uid1, uid2],
    participantProfiles: profiles,
    lastMessage: "",
    lastMessageAt: serverTimestamp(),
    unreadCount: { [uid1]: 0, [uid2]: 0 },
  });
  return ref.id;
}
