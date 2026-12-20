"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { onboardingSchema } from "@/lib/schemas";
import { sanitizeText } from "@/lib/sanitize";

export default function OnboardingPage() {
  const [name, setName] = useState("");
  const [firm, setFirm] = useState("");
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const parsed = onboardingSchema.safeParse({ name, firm, role, location, bio });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    setBusy(true);
    setError(null);
    const supabase = createBrowserSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const { error: err } = await supabase
      .from("profiles")
      .update({
        name: sanitizeText(parsed.data.name, 80),
        firm: sanitizeText(parsed.data.firm, 80),
        role_title: sanitizeText(parsed.data.role, 80),
        headline: [parsed.data.role, parsed.data.firm].filter(Boolean).join(" at "),
        location: sanitizeText(parsed.data.location, 80),
        bio: sanitizeText(parsed.data.bio, 500),
        onboarding_completed: true,
      })
      .eq("id", user.id);
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    router.push("/home");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-lg px-6 py-12">
      <BrandMark href="/" />
      <h1 className="mt-8 text-3xl font-bold tracking-tight">Set up your desk</h1>
      <p className="mt-2 text-sm leading-6 text-[#c8c8c8]">
        One minute. Firm and city help a peer find you at 1 am. Do not put client-confidential material in your bio.
      </p>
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
          <Label htmlFor="location">City (GCC / KSA)</Label>
          <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} className="mt-1" placeholder="Riyadh" />
        </div>
        <div>
          <Label htmlFor="bio">About</Label>
          <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} className="mt-1" placeholder="What a peer should ask you at 2 am" />
        </div>
        {error ? <p className="text-sm text-red-400">{error}</p> : null}
        <Button type="submit" disabled={busy}>
          Continue to the feed
        </Button>
      </form>
    </div>
  );
}
