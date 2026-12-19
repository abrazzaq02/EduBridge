"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useData } from "@/components/providers/data-provider";

/** Returning students skip the landing page and go straight to Home. */
export function ReturningRedirect() {
  const { status, data } = useData();
  const router = useRouter();
  useEffect(() => {
    if (status === "ready" && data.profile) router.replace("/home");
  }, [status, data.profile, router]);
  return null;
}
