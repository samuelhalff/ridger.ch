"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  recordAttributionPage,
  syncAttributionStorage,
  forgetAttribution,
} from "@/src/lib/attribution";
import { readConsentChoice } from "@/src/lib/consent-mode";

/**
 * Keeps the first-party lead attribution (src/lib/attribution.ts) up to date
 * across client-side navigation. Session storage is used only while the
 * visitor has accepted cookies.
 */
export default function AttributionTracker() {
  const pathname = usePathname();

  useEffect(() => {
    // After "Refuser" nothing is recorded, not even in memory.
    if (readConsentChoice() === "refused") return forgetAttribution();
    recordAttributionPage(pathname || "/", readConsentChoice() === "accepted");
  }, [pathname]);

  useEffect(() => {
    const onChange = () => {
      if (readConsentChoice() === "refused") return forgetAttribution();
      syncAttributionStorage(readConsentChoice() === "accepted");
    };
    window.addEventListener("cookie-consent-changed", onChange);
    return () => window.removeEventListener("cookie-consent-changed", onChange);
  }, []);

  return null;
}
