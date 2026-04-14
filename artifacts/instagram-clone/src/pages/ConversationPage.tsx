import { useState, useEffect, useRef } from "react";
import { useParams } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useMessages, sendMessage } from "@/hooks/useFirestore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Send, Phone, Video } from "lucide-react";
import { Link } from "wouter";
import { Timestamp, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { formatTimeAgo } from "@/lib/utils";

export default function ConversationPage() {
  const params = useParams() as { conversationId: string };
  const { conversationId } = params;
  const { currentUser } = useAuth();
  const { messages, loading } = useMessages(conversationId);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [otherUser, setOtherUser] = useState<{ username: string; photoURL: string | null; displayName: string; uid: string } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadConversation() {
      const snap = await getDoc(doc(db, "conversations", conversationId));
      if (snap.exists()) {
        const data = snap.data();
        const otherId = data.participants?.find((p: string) => p !== currentUser?.uid);
        if (otherId && data.participantProfiles?.[otherId]) {
          setOtherUser({ ...data.participantProfiles[otherId], uid: otherId });
        }
      }
    }
    if (conversationId && currentUser) loadConversation();
  }, [conversationId, currentUser]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !currentUser || !otherUser) return;
    setSending(true);
    try {
      await sendMessage(conversationId, currentUser.uid, text.trim(), otherUser.uid);
      setText("");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex flex-col h-[100dvh] max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-background sticky top-0 z-10">
        <Link href="/messages">
          <button className="p-1 mr-1">
            <ArrowLeft className="w-5 h-5" />
          </button>
        </Link>
        {otherUser && (
          <>
            <Avatar className="w-8 h-8">
              <AvatarImage src={otherUser.photoURL ?? undefined} />
              <AvatarFallback>{otherUser.displayName?.[0]}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="font-semibold text-sm">{otherUser.username}</p>
            </div>
          </>
        )}
        <div className="flex items-center gap-3 ml-auto">
          <button className="p-1">
            <Phone className="w-5 h-5" />
          </button>
          <button className="p-1">
            <Video className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="w-8 h-8 border-2 border-primary rounded-full animate-spin border-t-transparent" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <p>No messages yet. Say hi!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.senderId === currentUser?.uid;
            const ts = msg.createdAt instanceof Timestamp ? msg.createdAt.toDate() : new Date();
            return (
              <div key={msg.id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                    isOwn
                      ? "bg-blue-500 text-white rounded-br-sm"
                      : "bg-secondary text-foreground rounded-bl-sm"
                  }`}
                  data-testid={`message-${msg.id}`}
                >
                  {msg.text}
                  <p className={`text-xs mt-1 ${isOwn ? "text-blue-100" : "text-muted-foreground"}`}>
                    {formatTimeAgo(ts)}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-3 px-4 py-3 border-t border-border bg-background"
      >
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message..."
          className="flex-1 rounded-full bg-secondary border-0"
          data-testid="input-message"
        />
        {text ? (
          <Button
            type="submit"
            size="icon"
            disabled={sending}
            className="rounded-full"
            style={{ background: "linear-gradient(45deg, #833ab4, #fd1d1d, #fcb045)", border: "none" }}
          >
            <Send className="w-4 h-4" />
          </Button>
        ) : (
          <button type="button" className="p-1 text-blue-500 font-semibold text-sm">
            Heart
          </button>
        )}
      </form>
    </div>
  );
}
