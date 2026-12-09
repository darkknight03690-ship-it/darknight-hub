import Link from "next/link";
import { BrandMark } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/current-user";
import { redirect } from "next/navigation";

export default async function LandingPage() {
  const me = await getCurrentProfile();
  if (me) redirect("/home");

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8">
      <header className="flex items-center justify-between">
        <BrandMark href="/" />
        <div className="flex gap-2">
          <Button variant="ghost" asChild>
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/login">Join the desk</Link>
          </Button>
        </div>
      </header>
      <main className="flex flex-1 flex-col justify-center py-16">
        <p className="example-banner w-fit">For management consultants · live desk</p>
        <h1 className="mt-6 max-w-[16ch] text-5xl font-bold tracking-tight md:text-7xl">
          The real work happens after dark. <span className="text-[#14c370]">Now with a full desk.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-[#b9b9b9]">
          Night Desk is the social network, news hub, knowledge library and solution tools for the late-night deck, the 2 am model check and the night before the steerco.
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
      </main>
    </div>
  );
}
