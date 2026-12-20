"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DeskShell } from "@/components/desk-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { profileUpdateSchema } from "@/lib/schemas";

function csv(value: string) {
  return value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

export default function SettingsPage() {
  const router = useRouter();
  const [me, setMe] = useState<{ id: string; slug: string; name: string; initials: string; app_role: string; account_kind: string } | null>(null);
  const [form, setForm] = useState({
    name: "",
    headline: "",
    roleTitle: "",
    firm: "",
    location: "",
    bio: "",
    websiteUrl: "",
    linkedinUrl: "",
    skills: "",
    practices: "",
    industries: "",
    languages: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [exp, setExp] = useState({ company: "", title: "", summary: "" });

  useEffect(() => {
    const supabase = createBrowserSupabase();
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        router.push("/login");
        return;
      }
      const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).single();
      if (!profile) return;
      setMe({
        id: profile.id,
        slug: profile.slug,
        name: profile.name,
        initials: profile.initials,
        app_role: profile.app_role,
        account_kind: profile.account_kind,
      });
      setForm({
        name: profile.name ?? "",
        headline: profile.headline ?? "",
        roleTitle: profile.role_title ?? "",
        firm: profile.firm ?? "",
        location: profile.location ?? profile.base ?? "",
        bio: profile.bio ?? "",
        websiteUrl: profile.website_url ?? "",
        linkedinUrl: profile.linkedin_url ?? "",
        skills: (profile.skills ?? []).join(", "),
        practices: (profile.practices ?? []).join(", "),
        industries: (profile.industries ?? []).join(", "),
        languages: (profile.languages ?? []).join(", "),
      });
    });
  }, [router]);

  async function upload(kind: "avatars" | "covers", file: File | undefined) {
    if (!file || !me) return null;
    const supabase = createBrowserSupabase();
    const path = `${me.id}/${kind}-${crypto.randomUUID()}`;
    const { error: upErr } = await supabase.storage.from(kind).upload(path, file, { upsert: true });
    if (upErr) {
      setError(upErr.message);
      return null;
    }
    return path;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    const parsed = profileUpdateSchema.safeParse({
      ...form,
      skills: csv(form.skills),
      practices: csv(form.practices),
      industries: csv(form.industries),
      languages: csv(form.languages),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    const json = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(json.error ?? "Could not save.");
      return;
    }
    setSaved(true);
    router.refresh();
  }

  async function addExperience(e: React.FormEvent) {
    e.preventDefault();
    if (!me) return;
    const response = await fetch("/api/profile/experience", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...exp, isCurrent: true }),
    });
    const json = (await response.json()) as { error?: string };
    if (!response.ok) setError(json.error ?? "Could not add the role.");
    else setExp({ company: "", title: "", summary: "" });
  }

  return (
    <DeskShell me={me}>
      <header className="border-b border-[#262626] p-4">
        <h1 className="text-xl font-bold">Edit profile</h1>
        <p className="mt-1 max-w-[40rem] text-sm leading-6 text-[#c8c8c8]">
          Keep this ready for a handover. Do not put client names or unpublished numbers here.
        </p>
      </header>
      <form className="mx-auto max-w-[40rem] space-y-4 p-4" onSubmit={(e) => void save(e)}>
        <div>
          <Label htmlFor="name">Name</Label>
          <Input id="name" className="mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </div>
        <div>
          <Label htmlFor="headline">Headline</Label>
          <Input id="headline" className="mt-1" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="Role at firm" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="role">Role</Label>
            <Input id="role" className="mt-1" value={form.roleTitle} onChange={(e) => setForm({ ...form, roleTitle: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="firm">Firm</Label>
            <Input id="firm" className="mt-1" value={form.firm} onChange={(e) => setForm({ ...form, firm: e.target.value })} />
          </div>
        </div>
        <div>
          <Label htmlFor="location">Location (GCC / KSA city)</Label>
          <Input id="location" className="mt-1" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Riyadh" />
        </div>
        <div>
          <Label htmlFor="bio">About</Label>
          <Textarea id="bio" className="mt-1 min-h-28" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="skills">Skills (comma separated)</Label>
          <Input id="skills" className="mt-1" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="practices">Practice areas</Label>
          <Input id="practices" className="mt-1" value={form.practices} onChange={(e) => setForm({ ...form, practices: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="industries">Industries</Label>
          <Input id="industries" className="mt-1" value={form.industries} onChange={(e) => setForm({ ...form, industries: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="languages">Languages</Label>
          <Input id="languages" className="mt-1" value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="web">Website</Label>
          <Input id="web" className="mt-1" value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="li">LinkedIn</Label>
          <Input id="li" className="mt-1" value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} />
        </div>
        <div>
          <Label htmlFor="avatar">Avatar</Label>
          <Input
            id="avatar"
            className="mt-1"
            type="file"
            accept="image/*"
            onChange={(e) => {
              void upload("avatars", e.target.files?.[0]).then(async (path) => {
                if (!path) return;
                await fetch("/api/profile", {
                  method: "PATCH",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ ...profileUpdateSchema.parse({ ...form, skills: csv(form.skills), practices: csv(form.practices), industries: csv(form.industries), languages: csv(form.languages) }), avatarPath: path }),
                });
              });
            }}
          />
        </div>
        <div>
          <Label htmlFor="cover">Cover image</Label>
          <Input
            id="cover"
            className="mt-1"
            type="file"
            accept="image/*"
            onChange={(e) => {
              void upload("covers", e.target.files?.[0]).then(async (path) => {
                if (!path) return;
                await fetch("/api/profile", {
                  method: "PATCH",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ ...profileUpdateSchema.parse({ ...form, skills: csv(form.skills), practices: csv(form.practices), industries: csv(form.industries), languages: csv(form.languages) }), coverPath: path }),
                });
              });
            }}
          />
        </div>
        {error ? <p className="text-sm text-red-400">{error}</p> : null}
        {saved ? <p className="text-sm text-[#3dda8a]">Saved.</p> : null}
        <Button type="submit">Save profile</Button>
      </form>
      <form className="mx-auto max-w-[40rem] space-y-3 border-t border-[#262626] p-4" onSubmit={(e) => void addExperience(e)}>
        <h2 className="text-lg font-semibold">Add experience</h2>
        <Input value={exp.company} onChange={(e) => setExp({ ...exp, company: e.target.value })} placeholder="Company (EXAMPLE firm)" required />
        <Input value={exp.title} onChange={(e) => setExp({ ...exp, title: e.target.value })} placeholder="Title" required />
        <Textarea value={exp.summary} onChange={(e) => setExp({ ...exp, summary: e.target.value })} placeholder="What you reuse at 1 am" />
        <Button type="submit" variant="outline">
          Add role
        </Button>
      </form>
    </DeskShell>
  );
}
