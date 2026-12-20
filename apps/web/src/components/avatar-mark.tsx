import { publicObjectUrl } from "@/lib/media";
import { cn } from "cn";

export function AvatarMark({
  name,
  initials,
  avatarPath,
  size = "md",
  online,
}: {
  name: string;
  initials: string;
  avatarPath?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  online?: boolean;
}) {
  const src = publicObjectUrl("avatars", avatarPath);
  const box =
    size === "sm" ? "size-9 text-xs" : size === "lg" ? "size-16 text-xl" : size === "xl" ? "size-24 text-2xl" : "size-11 text-sm";
  return (
    <span className="relative inline-flex shrink-0">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} width={96} height={96} className={cn("rounded-full object-cover", box)} />
      ) : (
        <span
          className={cn(
            "flex items-center justify-center rounded-full border border-[rgba(20,195,112,.38)] bg-[rgba(20,195,112,.12)] font-extrabold text-[#14c370]",
            box,
          )}
          aria-hidden="true"
        >
          {initials || name.slice(0, 1)}
        </span>
      )}
      {online ? (
        <span className="absolute right-0 bottom-0 size-2.5 rounded-full border border-[#0e0e0e] bg-[#14c370]" title="Active" />
      ) : null}
    </span>
  );
}
