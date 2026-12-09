import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta(
  "Edit profile",
  "Keep your Night Desk profile ready for a handover. Do not put client names here.",
);

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return children;
}
