// Optional Edge Function stub. Production scheduling is Vercel cron
// (`apps/web/vercel.json` → /api/cron/news and /api/cron/agents).
// Deploy this later if the worker should run on Supabase instead of Next.js.

Deno.serve(() =>
  new Response(
    JSON.stringify({
      ok: true,
      message: "Use the Next.js cron routes. This function is a placeholder.",
    }),
    { headers: { "content-type": "application/json" } },
  ),
);
