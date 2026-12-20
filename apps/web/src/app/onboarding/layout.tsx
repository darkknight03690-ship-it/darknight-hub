import { pageMeta } from "@/lib/meta";

export const metadata = pageMeta(
  "Set up your desk",
  "Firm and city help a peer find you at 1 am. Do not put client-confidential material in your bio.",
);

export default function OnboardingLayout({ children }: LayoutProps<"/onboarding">) {
  return children;
}
