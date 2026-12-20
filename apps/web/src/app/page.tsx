import Link from "next/link";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/current-user";
import { redirect } from "next/navigation";

export const metadata = {
  title: { absolute: "Night Desk" },
  description: "Finish the pack. Find a peer. Keep the handover. A late-night desk for management consultants.",
};

const PAIN = [
  {
    title: "Late nights",
    body: "The feed, chat and packs stay on one desk after 1 am, with type you can still read.",
  },
  {
    title: "Reuse a proven pack",
    body: "Ten solution tools and a cited library so you copy a working SOP instead of rebuilding slides.",
  },
  {
    title: "Find a peer fast",
    body: "Search by city, practice and skill, then open a message from their profile.",
  },
  {
    title: "Handovers that stick",
    body: "Notes, tools and About live on the desk. They do not die in a private inbox.",
  },
];

export default async function LandingPage() {
  const me = await getCurrentProfile();
  if (me) redirect("/home");

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <BrandMark href="/" />
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" asChild>
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/login">Join the desk</Link>
          </Button>
        </div>
      </header>
      <main className="flex flex-1 flex-col justify-center py-12 sm:py-16">
        <p className="w-fit rounded-full border border-[#262626] px-3 py-1 text-sm text-[#c8c8c8]">
          For the consultants, by the consultants
        </p>
        <h1 className="mt-6 max-w-[16ch] text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
          Finish the pack. Find a peer. Keep the handover.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-7 text-[#c8c8c8]">
          Night Desk is the late-night desk for consultants: a feed, a messenger, proven tools and a cited library so the work does not die in a private inbox.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/login">Request a magic link</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/news">Browse news</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/library">Open the library</Link>
          </Button>
        </div>
        <ul className="mt-14 grid gap-4 sm:grid-cols-2">
          {PAIN.map((item) => (
            <li key={item.title} className="rounded-2xl border border-[#262626] bg-[#161616] p-4">
              <h2 className="font-semibold">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-[#c8c8c8]">{item.body}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
