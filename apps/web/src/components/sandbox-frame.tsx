"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { sanitizeText } from "@/lib/sanitize";

export function SandboxFrame({
  appId,
  version,
  me,
}: {
  appId: string;
  version: number;
  me: { id: string; slug: string; name: string; initials: string } | null;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [consent, setConsent] = useState<string | null>(null);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; requestId?: string; text?: string };
      if (data?.type === "nd:getUser") {
        ref.current?.contentWindow?.postMessage(
          {
            type: "nd:user",
            requestId: data.requestId,
            user: me ? { id: me.id, slug: me.slug, name: me.name, initials: me.initials } : null,
          },
          window.location.origin,
        );
      }
      if (data?.type === "nd:requestPost") {
        setConsent(data.text ?? "");
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [me]);

  async function allowPost() {
    if (!me || !consent) return;
    const supabase = createBrowserSupabase();
    await supabase.from("posts").insert({
      author_id: me.id,
      body: sanitizeText(consent),
      embedded_app_id: appId,
    });
    setConsent(null);
  }

  return (
    <div className="p-4">
      <iframe
        ref={ref}
        title="Sandboxed Night Desk app"
        src={`/sandbox/apps/${appId}/${version}`}
        className="h-[480px] w-full rounded-[18px] border border-[#262626] bg-black"
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
      />
      {consent ? (
        <div className="mt-3 rounded-[18px] border border-[#262626] bg-[#161616] p-3 text-sm">
          <p>This app wants to post:</p>
          <p className="mt-2 text-[#dcdcdc]">{consent}</p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" onClick={() => void allowPost()}>
              Allow post
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConsent(null)}>
              Deny
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
