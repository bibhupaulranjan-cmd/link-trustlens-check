import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/site-header";
import { useSessionUser } from "@/hooks/use-session";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthMode = "sign-in" | "register";

function readableAuthError(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error
    ? String(error.code)
    : "";
  if (code.includes("email-already-in-use")) return "An account with this email already exists. Try signing in instead.";
  if (code.includes("invalid-email")) return "Enter a valid email address.";
  if (code.includes("weak-password")) return "Choose a password with at least 6 characters.";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) {
    return "That email and password combination wasn't recognized.";
  }
  if (code.includes("popup-closed-by-user")) return "Google sign-in was closed before it finished.";
  if (code.includes("popup-blocked")) return "Your browser blocked the sign-in window. Allow pop-ups and try again.";
  return "Sign-in couldn't be completed. Please try again.";
}

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — TrustLens" },
      { name: "description", content: "Sign in to TrustLens to save your link checks." },
      { property: "og:title", content: "Sign in — TrustLens" },
      { property: "og:description", content: "Save and revisit your link safety checks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user } = useSessionUser();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (user) void navigate({ to: "/history", replace: true });
  }, [user, navigate]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (mode === "register" && password !== confirmPassword) {
      setError("Your passwords don't match.");
      return;
    }
    if (mode === "register" && !displayName.trim()) {
      setError("Enter your name to create an account.");
      return;
    }
    setBusy(true);
    try {
      const { registerWithEmail, signInWithEmail } = await import("@/lib/firebase-service");
      if (mode === "register") await registerWithEmail(email, password, displayName);
      else await signInWithEmail(email, password);
      await navigate({ to: "/history", replace: true });
    } catch (authError) {
      setError(readableAuthError(authError));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setError(null);
    setBusy(true);
    try {
      const { signInWithGoogle } = await import("@/lib/firebase-service");
      await signInWithGoogle();
      await navigate({ to: "/history", replace: true });
    } catch (authError) {
      setError(readableAuthError(authError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto grid max-w-5xl gap-10 px-5 py-12 sm:px-8 sm:py-20 lg:grid-cols-[1fr_380px] lg:items-center">
        <section className="max-w-xl">
          <div className="mb-7 grid size-12 place-items-center rounded-xl bg-secondary text-accent"><ShieldCheck className="size-6" aria-hidden /></div>
          <p className="font-mono text-[11px] uppercase text-primary">Your link-check history</p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight sm:text-5xl">Pick up where you left off.</h1>
          <p className="mt-5 max-w-lg leading-7 text-muted-foreground">Sign in to keep your checks together and revisit the warning signs you’ve already reviewed.</p>
          <div className="mt-8 flex items-center gap-3 border-t border-border pt-5 text-sm text-muted-foreground"><LockKeyhole className="size-4 shrink-0 text-primary" aria-hidden /> Your saved scans are private to your account.</div>
        </section>
        <section className="border-t border-border pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
          <div className="flex gap-2 border-b border-border" role="tablist" aria-label="Account access">
            <Button
              type="button"
              role="tab"
              aria-selected={mode === "sign-in"}
              variant="ghost"
              onClick={() => { setMode("sign-in"); setError(null); }}
              className={`rounded-none border-b-2 px-2 ${mode === "sign-in" ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}
            >
              Sign in
            </Button>
            <Button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              variant="ghost"
              onClick={() => { setMode("register"); setError(null); }}
              className={`rounded-none border-b-2 px-2 ${mode === "register" ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}
            >
              Create account
            </Button>
          </div>
          <p className="mt-5 text-sm font-semibold">{mode === "register" ? "Create your TrustLens account" : "Welcome back to TrustLens"}</p>
          <p className="mt-1 text-sm text-muted-foreground">Your saved link checks are private to your account.</p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            {mode === "register" && (
              <div className="space-y-2">
                <Label htmlFor="display-name">Name</Label>
                <Input id="display-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" maxLength={100} required />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" maxLength={254} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "register" ? "new-password" : "current-password"} minLength={6} required />
            </div>
            {mode === "register" && (
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm password</Label>
                <Input id="confirm-password" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" minLength={6} required />
              </div>
            )}
            <Button type="submit" disabled={busy} className="h-12 w-full justify-between px-4 text-sm font-semibold">
              {mode === "register" ? "Create account" : "Sign in with email"}
              <ArrowRight aria-hidden />
            </Button>
          </form>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>or</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button
            onClick={google}
            disabled={busy}
            variant="outline"
            className="h-12 w-full justify-between bg-card px-4 text-sm font-semibold"
          >
            <span className="flex items-center gap-3">
              <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
              Continue with Google
            </span>
            <ArrowRight aria-hidden />
          </Button>
          {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
        </section>
      </main>
    </div>
  );
}
