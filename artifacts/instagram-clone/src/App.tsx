import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import NotFound from "@/pages/not-found";

import AppLayout from "@/components/Layout/AppLayout";
import LoginPage from "@/pages/LoginPage";
import SignupPage from "@/pages/SignupPage";
import HomePage from "@/pages/HomePage";
import ExplorePage from "@/pages/ExplorePage";
import ReelsPage from "@/pages/ReelsPage";
import MessagesPage from "@/pages/MessagesPage";
import ConversationPage from "@/pages/ConversationPage";
import ProfilePage from "@/pages/ProfilePage";
import CreatePostPage from "@/pages/CreatePostPage";
import PostDetailPage from "@/pages/PostDetailPage";

const queryClient = new QueryClient();

function Protected({ children }: { children: React.ReactNode }) {
  const { currentUser, loading } = useAuth();
  if (loading) return null;
  if (!currentUser) return <Redirect to="/login" />;
  return <AppLayout>{children}</AppLayout>;
}

function Router() {
  const { currentUser, loading } = useAuth();
  if (loading) return null;

  return (
    <Switch>
      <Route path="/login">
        {currentUser ? <Redirect to="/" /> : <LoginPage />}
      </Route>
      <Route path="/signup">
        {currentUser ? <Redirect to="/" /> : <SignupPage />}
      </Route>

      <Route path="/">
        <Protected><HomePage /></Protected>
      </Route>
      <Route path="/explore">
        <Protected><ExplorePage /></Protected>
      </Route>
      <Route path="/reels">
        <Protected><ReelsPage /></Protected>
      </Route>
      <Route path="/messages">
        <Protected><MessagesPage /></Protected>
      </Route>
      <Route path="/messages/:conversationId">
        <Protected><ConversationPage /></Protected>
      </Route>
      <Route path="/profile/:uid">
        <Protected><ProfilePage /></Protected>
      </Route>
      <Route path="/create">
        <Protected><CreatePostPage /></Protected>
      </Route>
      <Route path="/post/:postId">
        <Protected><PostDetailPage /></Protected>
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
