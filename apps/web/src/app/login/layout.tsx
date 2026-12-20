import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta(
  "Sign in",
  "Sign in to Night Desk with a magic link. Password is for EXAMPLE test accounts only.",
);

export default function LoginLayout({ children }: LayoutProps<"/login">) {
  return children;
}
