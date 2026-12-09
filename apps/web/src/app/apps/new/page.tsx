"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { sanitizeText } from "@/lib/sanitize";

const TEMPLATE = {
  html: "<h1>Lantern counter</h1><p>Click to count lanterns on this device only.</p><button id='b'>Light</button><p id='n'>0</p>",
  css: "body{font-family:Inter,system-ui,sans-serif;background:#0E0E0E;color:#DCDCDC;padding:24px}button{background:#14C370;border:0;padding:8px 16px;border-radius:999px}",
  js: "let n=0;document.getElementById('b').onclick=()=>{n+=1;document.getElementById('n').textContent=n;}",
};

export default function NewAppPage() {
  const [title, setTitle] = useState("Lantern counter");
  const [summary, setSummary] = useState("EXAMPLE template: a local counter. No network.");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function publish(e: React.FormEvent) {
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
    const slug = sanitizeText(title, 40).toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + user.id.slice(0, 6);
    const { data: app, error } = await supabase
      .from("web_apps")
      .insert({
        owner_id: user.id,
        slug,
        title: sanitizeText(title, 80),
        summary: sanitizeText(summary, 240),
        template_id: "lantern-counter",
        status: "published",
      })
      .select("id, slug")
      .single();
    if (error || !app) {
      setBusy(false);
      return;
    }
    await supabase.from("web_app_versions").insert({
      app_id: app.id,
      version: 1,
      html: TEMPLATE.html,
      css: TEMPLATE.css,
      js: TEMPLATE.js,
    });
    router.push(`/apps/${app.slug}`);
  }

  return (
    <div className="mx-auto max-w-lg p-6">
      <h1 className="text-2xl font-bold">Publish an app</h1>
      <form className="mt-6 space-y-4" onSubmit={(e) => void publish(e)}>
        <div>
          <Label>Title</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1" />
        </div>
        <div>
          <Label>Summary</Label>
          <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} className="mt-1" />
        </div>
        <Button type="submit" disabled={busy}>
          Publish lantern-counter template
        </Button>
      </form>
    </div>
  );
}
