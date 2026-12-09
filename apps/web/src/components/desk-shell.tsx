"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Bookmark,
  Bot,
  Home,
  Library,
  LogOut,
  MessageCircle,
  Newspaper,
  Search,
  Settings,
  Shield,
  Sparkles,
  User,
  Users,
  Wrench,
  AppWindow,
} from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { route } from "@/lib/route";

const NAV = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/search", label: "Find a peer", icon: Search },
  { href: "/messages", label: "Messages", icon: MessageCircle },
  { href: "/news", label: "News", icon: Newspaper },
  { href: "/library", label: "Library", icon: Library },
  { href: "/tools", label: "Tools", icon: Wrench },
  { href: "/communities", label: "Communities", icon: Users },
  { href: "/notifications", label: "Alerts", icon: Bell },
  { href: "/explore", label: "For you", icon: Sparkles },
  { href: "/agents", label: "Agents", icon: Bot },
  { href: "/apps", label: "Apps", icon: AppWindow },
  { href: "/bookmarks", label: "Saved", icon: Bookmark },
];

const MOBILE_NAV = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/search", label: "Find", icon: Search },
  { href: "/messages", label: "Chat", icon: MessageCircle },
  { href: "/notifications", label: "Alerts", icon: Bell },
];

export function DeskShell({
  children,
  me,
  hideRail = false,
}: {
  children: React.ReactNode;
  me: {
    id: string;
    slug: string;
    name: string;
    initials: string;
    app_role: string;
    account_kind: string;
  } | null;
  hideRail?: boolean;
}) {
  const path = usePathname();
  const router = useRouter();
  const [unread, setUnread] = useState(0);
  const [onlineIds, setOnlineIds] = useState<string[]>([]);
  const inChat = path.startsWith("/messages");

  useEffect(() => {
    if (!me) return;
    const supabase = createBrowserSupabase();
    let cancelled = false;

    void supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("profile_id", me.id)
      .is("read_at", null)
      .then(({ count }) => {
        if (!cancelled) setUnread(count ?? 0);
      });

    const notify = supabase
      .channel(`alerts-${me.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `profile_id=eq.${me.id}` },
        (payload) => {
          const row = payload.new as { body?: string; kind?: string };
          setUnread((n) => n + 1);
          toast(row.kind === "message" ? "New message" : "New alert", { description: row.body });
        },
      )
      .subscribe();

    const presence = supabase.channel("desk-online", { config: { presence: { key: me.id } } });
    presence.on("presence", { event: "sync" }, () => {
      setOnlineIds(Object.keys(presence.presenceState()));
    });
    void presence.subscribe(async (status) => {
      if (status === "SUBSCRIBED") await presence.track({ at: Date.now() });
    });

    return () => {
      cancelled = true;
      void supabase.removeChannel(notify);
      void supabase.removeChannel(presence);
    };
  }, [me]);

  async function signOut() {
    const supabase = createBrowserSupabase();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const navItems = useMemo(() => {
    const extra = [];
    if (me) extra.push({ href: `/u/${me.slug}`, label: "Profile", icon: User });
    extra.push({ href: "/settings", label: "Settings", icon: Settings });
    if (me?.app_role === "admin") extra.push({ href: "/admin", label: "Admin", icon: Shield });
    return [...NAV, ...extra];
  }, [me]);

  function navClass(href: string) {
    const active = href === "/home" ? path === "/home" : path === href || path.startsWith(`${href}/`);
    return `flex min-h-11 items-center gap-3 rounded-full px-3 text-sm ${
      active ? "bg-[#1c1c1c] text-white" : "text-[#c8c8c8] hover:text-[#3dda8a]"
    }`;
  }

  return (
    <div
      className={`mx-auto grid min-h-dvh w-full max-w-[1280px] grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] ${
        hideRail ? "" : "xl:grid-cols-[220px_minmax(0,1fr)_260px]"
      }`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:rounded-full focus:bg-[#14c370] focus:px-3 focus:py-2 focus:text-[#0e0e0e]">
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-4 border-r border-[#262626] p-4 lg:flex">
        <BrandMark />
        <nav aria-label="Desk" className="flex flex-col gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={route(item.href)} className={navClass(item.href)}>
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="flex-1">{item.label}</span>
                {item.href === "/notifications" && unread > 0 ? (
                  <span className="rounded-full bg-[#14c370] px-1.5 text-[11px] font-bold text-[#0e0e0e]">{unread}</span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto space-y-1">
          {me ? (
            <>
              <p className="text-sm font-semibold">{me.name}</p>
              <p className="text-xs text-[#c8c8c8]">@{me.slug}</p>
              <Button variant="ghost" size="sm" onClick={() => void signOut()}>
                <LogOut className="size-3.5" />
                Sign out
              </Button>
            </>
          ) : (
            <Button asChild>
              <Link href="/login">Sign in</Link>
            </Button>
          )}
        </div>
      </aside>
      <main id="main" className={`min-w-0 border-[#262626] lg:border-r ${inChat ? "pb-0" : "pb-16 lg:pb-0"}`}>
        {children}
      </main>
      {!hideRail ? (
        <aside className="hidden p-4 xl:block">
          <div className="rounded-2xl border border-[#262626] bg-[#161616] p-4 text-sm leading-6 text-[#c8c8c8]">
            <p className="mb-2 text-xs font-bold tracking-[0.14em] text-[#3dda8a] uppercase">Tonight</p>
            <p>Reuse a proven pack. Find a peer before 2 am. Do not lose the handover in a private chat.</p>
            <p className="mt-3">News is cached from public RSS. Tools stay private until you share them.</p>
            {onlineIds.length > 1 ? (
              <p className="mt-3 text-xs">{onlineIds.length} people are at the desk now.</p>
            ) : null}
          </div>
        </aside>
      ) : null}
      <nav
        aria-label="Mobile"
        className={`fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#262626] bg-[#0e0e0e]/95 backdrop-blur lg:hidden ${inChat && path !== "/messages" ? "hidden" : ""}`}
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = path === item.href || path.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={route(item.href)}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${active ? "text-white" : "text-[#c8c8c8]"}`}
            >
              <Icon className="size-5" aria-hidden />
              {item.label}
              {item.href === "/notifications" && unread > 0 ? <span className="sr-only">{unread} unread</span> : null}
            </Link>
          );
        })}
        {me ? (
          <Link
            href={`/u/${me.slug}`}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${path.startsWith("/u/") ? "text-white" : "text-[#c8c8c8]"}`}
          >
            <User className="size-5" aria-hidden />
            You
          </Link>
        ) : (
          <Link href="/login" className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] text-[#c8c8c8]">
            <User className="size-5" aria-hidden />
            Sign in
          </Link>
        )}
      </nav>
    </div>
  );
}
