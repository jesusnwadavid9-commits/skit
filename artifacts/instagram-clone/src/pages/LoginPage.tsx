import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { SiGoogle } from "react-icons/si";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login, loginWithGoogle } = useAuth();
  const [, setLocation] = useLocation();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      setLocation("/");
    } catch (err: unknown) {
      setError((err as Error).message || "Failed to sign in");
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
        {/* Logo */}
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
        </div>

        {/* Card */}
        <div className="border border-border rounded-xl p-8 bg-card shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email" className="sr-only">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="input-email"
                className="bg-secondary border-0"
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
                data-testid="input-password"
                className="bg-secondary border-0"
              />
            </div>
            {error && <p className="text-destructive text-sm text-center">{error}</p>}
            <Button
              type="submit"
              className="w-full font-semibold"
              disabled={loading}
              data-testid="button-login"
              style={{
                background: "linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)",
                border: "none",
              }}
            >
              {loading ? "Signing in..." : "Log in"}
            </Button>
          </form>

          <div className="my-4 flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-muted-foreground text-sm font-semibold">OR</span>
            <Separator className="flex-1" />
          </div>

          <Button
            variant="ghost"
            className="w-full flex items-center gap-2 font-semibold text-blue-500"
            onClick={handleGoogle}
            disabled={loading}
            data-testid="button-google-login"
          >
            <SiGoogle className="w-4 h-4" />
            Log in with Google
          </Button>

          <div className="mt-4 text-center">
            <Link href="#" className="text-sm font-semibold text-muted-foreground hover:underline">
              Forgot password?
            </Link>
          </div>
        </div>

        <div className="border border-border rounded-xl p-4 text-center mt-3 bg-card">
          <span className="text-sm text-foreground">Don&apos;t have an account? </span>
          <Link href="/signup" className="text-sm font-semibold" style={{ color: "#e1306c" }}>
            Sign up
          </Link>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Get the app.
        </p>
      </div>
    </div>
  );
}
