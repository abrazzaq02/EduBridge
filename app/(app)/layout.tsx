"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/shell/app-shell";
import { useData } from "@/components/providers/data-provider";
import { ErrorState, LoadingState } from "@/components/states";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { status, error, data } = useData();
  const router = useRouter();
  const needsWelcome = status === "ready" && !data.profile;

  useEffect(() => {
    if (needsWelcome) router.replace("/welcome");
  }, [needsWelcome, router]);

  if (status === "error") {
    return (
      <div className="mx-auto max-w-xl p-6">
        <ErrorState message={error ?? "Couldn't open your saved data on this device."} />
      </div>
    );
  }
  if (status === "loading" || needsWelcome) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <LoadingState label="Opening your study space…" />
      </div>
    );
  }
  return <AppShell>{children}</AppShell>;
}
