import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function innerHtml(html: string): string {
  const body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (body) return body[1].replace(/<script[\s\S]*?<\/script>/gi, "");
  return html.replace(/<script[\s\S]*?<\/script>/gi, "");
}

export async function GET(_request: Request, context: { params: Promise<{ appId: string; version: string }> }) {
  const { appId, version } = await context.params;
  let html = "<h1>Night clock</h1><p id='t'></p>";
  let css = "body{font-family:sans-serif;background:#0E0E0E;color:#DCDCDC;padding:24px}";
  let js = "setInterval(()=>{const el=document.getElementById('t'); if(el) el.textContent=new Date().toISOString()},1000)";

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { data } = await supabase
      .from("web_app_versions")
      .select("html, css, js")
      .eq("app_id", appId)
      .eq("version", Number(version))
      .maybeSingle();
    if (data) {
      html = innerHtml(data.html || html);
      css = data.css || css;
      js = data.js || js;
    }
  }

  const page = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<title>Sandboxed app</title>
<style>${css}</style>
</head>
<body>
${html}
<script src="/sandbox/sdk.js"></script>
<script>${js}</script>
</body>
</html>`;

  return new NextResponse(page, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy":
        "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'self'; connect-src 'none'; img-src data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'",
      "x-frame-options": "SAMEORIGIN",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    },
  });
}
