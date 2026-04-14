import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SiGoogle } from "react-icons/si";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { signup, loginWithGoogle } = useAuth();
  const [, setLocation] = useLocation();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (username.length < 3) {
      setError("Username must be at least 3 characters");
      return;
    }
    setLoading(true);
    try {
      await signup(email, password, username.toLowerCase(), displayName);
      setLocation("/");
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      if (code === "auth/email-already-in-use") {
        setError("This email is already registered. Please log in instead.");
      } else if (code === "auth/weak-password") {
        setError("Password must be at least 6 characters.");
      } else if (code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else {
        setError((err as Error).message || "Failed to create account");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setLoading(true);
    try {
      await loginWithGoogle();
      setLocation("/");
    } catch (err: unknown) {
      setError((err as Error).message || "Failed to sign in with Google");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1
            className="text-5xl font-bold italic font-serif"
            style={{
              background: "linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            Pixagram
          </h1>
          <p className="text-muted-foreground text-sm mt-2 font-semibold">
            Sign up to see photos and videos from your friends.
          </p>
        </div>

        <div className="border border-border rounded-xl p-8 bg-card shadow-sm">
          <Button
            variant="ghost"
            className="w-full flex items-center gap-2 font-semibold text-blue-500 mb-4"
            onClick={handleGoogle}
            disabled={loading}
            data-testid="button-google-signup"
          >
            <SiGoogle className="w-4 h-4" />
            Sign up with Google
          </Button>

          <div className="my-3 flex items-center gap-3">
            <div className="flex-1 border-t border-border" />
            <span className="text-muted-foreground text-sm font-semibold">OR</span>
            <div className="flex-1 border-t border-border" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <Label htmlFor="email" className="sr-only">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-secondary border-0"
                data-testid="input-email"
              />
            </div>
            <div>
              <Label htmlFor="password" className="sr-only">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-secondary border-0"
                data-testid="input-password"
              />
            </div>
            <div>
              <Label htmlFor="displayName" className="sr-only">Full Name</Label>
              <Input
                id="displayName"
                type="text"
                placeholder="Full Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="bg-secondary border-0"
                data-testid="input-displayname"
              />
            </div>
            <div>
              <Label htmlFor="username" className="sr-only">Username</Label>
              <Input
                id="username"
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ""))}
                required
                className="bg-secondary border-0"
                data-testid="input-username"
              />
            </div>

            {error && <p className="text-destructive text-sm text-center">{error}</p>}

            <Button
              type="submit"
              className="w-full font-semibold"
              disabled={loading}
              data-testid="button-signup"
              style={{
                background: "linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)",
                border: "none",
              }}
            >
              {loading ? "Creating account..." : "Sign up"}
            </Button>
          </form>

          <p className="text-xs text-muted-foreground text-center mt-4">
            By signing up, you agree to our Terms and Privacy Policy.
          </p>
        </div>

        <div className="border border-border rounded-xl p-4 text-center mt-3 bg-card">
          <span className="text-sm text-foreground">Have an account? </span>
          <Link href="/login" className="text-sm font-semibold" style={{ color: "#e1306c" }}>
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}
