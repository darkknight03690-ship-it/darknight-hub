"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { sanitizeText } from "@/lib/sanitize";

export default function OnboardingPage() {
  const [name, setName] = useState("");
  const [firm, setFirm] = useState("");
  const [role, setRole] = useState("");
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const supabase = createBrowserSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    await supabase
      .from("profiles")
      .update({
        name: sanitizeText(name, 80),
        firm: sanitizeText(firm, 80),
        role_title: sanitizeText(role, 80),
        bio: sanitizeText(bio, 500),
        onboarding_completed: true,
      })
      .eq("id", user.id);
    router.push("/home");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-lg px-6 py-16">
      <h1 className="text-3xl font-bold">Set up your desk</h1>
      <p className="mt-2 text-sm text-[#b9b9b9]">Firm or role is optional. Do not put client-confidential material in your bio.</p>
      <form className="mt-8 space-y-4" onSubmit={(e) => void save(e)}>
        <div>
          <Label htmlFor="name">Name</Label>
          <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="firm">Firm or organisation</Label>
          <Input id="firm" value={firm} onChange={(e) => setFirm(e.target.value)} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="role">Role</Label>
          <Input id="role" value={role} onChange={(e) => setRole(e.target.value)} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="bio">Bio</Label>
          <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} className="mt-1" />
        </div>
        <Button type="submit" disabled={busy}>
          Continue to the feed
        </Button>
      </form>
    </div>
  );
}
