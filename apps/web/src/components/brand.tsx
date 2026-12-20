import Link from "next/link";
import { route } from "@/lib/route";

export function BrandMark({ href = "/home" }: { href?: string }) {
  return (
    <Link href={route(href)} className="flex items-center gap-2.5 no-underline">
      <span className="inline-flex size-9 items-center justify-center rounded-[11px] border border-[#333] bg-[#1c1c1c]">
        <svg viewBox="0 0 48 48" width="24" height="24" aria-hidden className="size-6">
          <path
            fill="#14C370"
            d="M7.5 21C6.5 13.5 12 9.5 18 11.5C20.5 12.3 22 13.5 23.5 13C26 10 32 9.5 36 13C40.5 17 40.5 24 38 29.5C35.5 35 30 39 26 40.5C23 41.6 20.5 40.5 18.5 38.5C13 33 8.5 28 7.5 21Z"
          />
          <ellipse cx="28.2" cy="21.5" rx="1.8" ry="3.4" fill="#0E0E0E" transform="rotate(-12 28.2 21.5)" />
          <ellipse cx="33.6" cy="20.4" rx="1.8" ry="3.4" fill="#0E0E0E" transform="rotate(-12 33.6 20.4)" />
        </svg>
      </span>
      <span>
        <span className="block text-[19px] font-extrabold tracking-tight">Night Desk</span>
        <span className="block text-[11px] font-medium tracking-wide text-[#a3a3a3]">by Dark Night · darknight.online</span>
      </span>
    </Link>
  );
}
