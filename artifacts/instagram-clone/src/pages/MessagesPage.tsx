import { useAuth } from "@/contexts/AuthContext";
import { useConversations } from "@/hooks/useFirestore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTimeAgo } from "@/lib/utils";
import { Link } from "wouter";
import { MessageCircle, PenSquare } from "lucide-react";
import { Timestamp } from "firebase/firestore";

export default function MessagesPage() {
  const { currentUser } = useAuth();
  const { conversations, loading } = useConversations(currentUser?.uid ?? "");

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border sticky top-0 bg-background z-10">
        <h1 className="text-xl font-bold">{currentUser?.displayName || "Messages"}</h1>
        <button className="p-1">
          <PenSquare className="w-6 h-6" />
        </button>
      </div>

      {loading ? (
        Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <Skeleton className="w-14 h-14 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
        ))
      ) : conversations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
          <MessageCircle className="w-16 h-16 opacity-30" />
          <p className="font-semibold text-lg">Your messages</p>
          <p className="text-sm text-center">Send private photos and messages to a friend or group.</p>
        </div>
      ) : (
        <div>
          {conversations.map((conv) => {
            const otherId = conv.participants.find((p) => p !== currentUser?.uid) ?? "";
            const other = conv.participantProfiles?.[otherId];
            const unread = conv.unreadCount?.[currentUser?.uid ?? ""] ?? 0;
            const lastAt = conv.lastMessageAt instanceof Timestamp ? conv.lastMessageAt.toDate() : new Date();

            return (
              <Link key={conv.id} href={`/messages/${conv.id}`}>
                <div
                  className="flex items-center gap-3 px-4 py-3 hover:bg-accent transition-colors cursor-pointer"
                  data-testid={`conversation-${conv.id}`}
                >
                  <Avatar className="w-14 h-14">
                    <AvatarImage src={other?.photoURL ?? undefined} />
                    <AvatarFallback>{other?.displayName?.[0] ?? "?"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${unread > 0 ? "font-bold" : "font-medium"}`}>
                      {other?.username ?? "Unknown"}
                    </p>
                    <p className={`text-sm truncate ${unread > 0 ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                      {conv.lastMessage || "No messages yet"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{formatTimeAgo(lastAt)}</p>
                  </div>
                  {unread > 0 && (
                    <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
                      <span className="text-white text-xs font-bold">{unread}</span>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
