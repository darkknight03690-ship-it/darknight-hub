import { UNCONFIGURED_MESSAGE, hasPublicEnv } from "@/lib/env";

export function UnconfiguredNotice() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center p-8">
      <p>{UNCONFIGURED_MESSAGE}</p>
    </main>
  );
}

export function unconfiguredNotice() {
  if (hasPublicEnv()) return null;
  return <UnconfiguredNotice />;
}
