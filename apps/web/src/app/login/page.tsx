"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createBrowserSupabase } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const google = process.env.NEXT_PUBLIC_OAUTH_GOOGLE === "true";
  const linkedin = process.env.NEXT_PUBLIC_OAUTH_LINKEDIN === "true";

  async function magic(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setBusy(false);
    setMessage(error ? error.message : "Check your inbox (or Mailpit on the local stack) for the magic link.");
  }

  async function withPassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const supabase = createBrowserSupabase();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    router.push("/home");
    router.refresh();
  }

  async function oauth(provider: "google" | "linkedin_oidc") {
    const supabase = createBrowserSupabase();
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <BrandMark href="/" />
      <h1 className="mt-8 text-3xl font-bold">Sign in to the desk</h1>
      <p className="mt-2 text-sm text-[#b9b9b9]">Magic link is the default. Password is for the EXAMPLE test accounts only.</p>
      <form className="mt-8 space-y-4" onSubmit={(e) => void magic(e)}>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" />
        </div>
        <Button type="submit" disabled={busy} className="w-full">
          Send magic link
        </Button>
      </form>
      <form className="mt-6 space-y-3" onSubmit={(e) => void withPassword(e)}>
        <div>
          <Label htmlFor="password">Password (optional)</Label>
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1" />
        </div>
        <Button type="submit" variant="outline" disabled={busy} className="w-full">
          Sign in with password
        </Button>
      </form>
      <div className="mt-6 space-y-2">
        <Button type="button" variant="ghost" className="w-full" disabled={!google} onClick={() => void oauth("google")}>
          Continue with Google {google ? "" : "(placeholder — enable in Supabase)"}
        </Button>
        <Button type="button" variant="ghost" className="w-full" disabled={!linkedin} onClick={() => void oauth("linkedin_oidc")}>
          Continue with LinkedIn {linkedin ? "" : "(placeholder — enable in Supabase)"}
        </Button>
      </div>
      {message ? <p className="mt-4 text-sm text-[#dcdcdc]">{message}</p> : null}
    </div>
  );
}
