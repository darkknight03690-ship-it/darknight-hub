"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  Shield,
  Sparkles,
  User,
  Wrench,
  AppWindow,
} from "lucide-react";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { route } from "@/lib/route";

const NAV = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/explore", label: "For you", icon: Sparkles },
  { href: "/news", label: "News", icon: Newspaper },
  { href: "/library", label: "Library", icon: Library },
  { href: "/tools", label: "Tools", icon: Wrench },
  { href: "/messages", label: "Messages", icon: MessageCircle },
  { href: "/notifications", label: "Alerts", icon: Bell },
  { href: "/search", label: "Search", icon: Search },
  { href: "/agents", label: "Agents", icon: Bot },
  { href: "/apps", label: "Apps", icon: AppWindow },
  { href: "/bookmarks", label: "Saved", icon: Bookmark },
];

export function DeskShell({
  children,
  me,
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
}) {
  const path = usePathname();
  const router = useRouter();

  async function signOut() {
    const supabase = createBrowserSupabase();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="mx-auto grid min-h-screen w-full max-w-6xl grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)_280px]">
      <aside className="sticky top-0 hidden h-screen flex-col gap-4 border-r border-[#262626] p-4 md:flex">
        <BrandMark />
        <p className="example-banner w-fit">Example content</p>
        <nav className="flex flex-col gap-1 text-sm">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = path === item.href || path.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={route(item.href)}
                className={`flex items-center gap-2 rounded-full px-3 py-2 ${active ? "bg-[#1c1c1c] text-white" : "text-[#b9b9b9] hover:text-[#14c370]"}`}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
          {me ? (
            <Link
              href={`/u/${me.slug}`}
              className={`flex items-center gap-2 rounded-full px-3 py-2 ${path.startsWith("/u/") ? "bg-[#1c1c1c] text-white" : "text-[#b9b9b9] hover:text-[#14c370]"}`}
            >
              <User className="size-4" />
              Profile
            </Link>
          ) : null}
          {me?.app_role === "admin" ? (
            <Link href="/admin" className="flex items-center gap-2 rounded-full px-3 py-2 text-[#b9b9b9] hover:text-[#14c370]">
              <Shield className="size-4" />
              Admin
            </Link>
          ) : null}
        </nav>
        <div className="mt-auto space-y-2">
          {me ? (
            <>
              <p className="text-sm font-semibold">{me.name}</p>
              <p className="text-xs text-[#a3a3a3]">@{me.slug}</p>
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
      <main className="min-w-0 border-[#262626] md:border-r">{children}</main>
      <aside className="hidden p-4 lg:block">
        <div className="rounded-[22px] border border-[#262626] bg-[#161616] p-4 text-sm text-[#b9b9b9]">
          <p className="mb-2 text-xs font-bold tracking-[0.14em] text-[#14c370] uppercase">Tonight</p>
          <p>News is cached from public RSS. Tools are private by default. Library entries cite official sources or are labelled placeholders.</p>
        </div>
      </aside>
    </div>
  );
}
