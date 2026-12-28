"use client";

import { capturePosthog } from "./posthog";
import { gaClientIdFromCookies, readGoogleConsentChoice } from "./consent-mode";

/**
 * Safe GA4 event helper.
 *
 * Regional defaults apply until a choice is made. After refusal, skip
 * both layers, including events triggered during client-side navigation.
 *
 * Never let analytics break product flows: this must not throw, and callers
 * must invoke it only after their own critical work succeeded.
 */
export type AnalyticsParams = Record<string, string | number | boolean>;

export function trackEvent(name: string, params?: AnalyticsParams) {
  capturePosthog(name);
  try {
    if (typeof window === "undefined") return;
    const choice = readGoogleConsentChoice();
    if (choice === "refused") return;
    if (name === "generate_lead" && choice === "accepted") mirrorToGtm(name, params);
    const gtag = (window as { gtag?: (...args: unknown[]) => void }).gtag;
    if (typeof gtag !== "function") return;
    gtag("event", name, { transport_type: "beacon", ...params });
  } catch {
    // Analytics must never surface errors to users.
  }
}

/**
 * GTM has its own dataLayer (see ConsentAnalytics) that only exists after the
 * visitor accepted; lead events are copied there while consent is active.
 */
function mirrorToGtm(name: string, params?: AnalyticsParams) {
  try {
    if (typeof window === "undefined") return;
    const layer = (window as { gtmDataLayer?: unknown[] }).gtmDataLayer;
    if (!Array.isArray(layer)) return;
    layer.push({ event: name, ...params });
  } catch {
    // Analytics must never surface errors to users.
  }
}

/**
 * GA client id for lead submissions: sent whenever a _ga cookie exists and
 * the visitor has not refused (see gaClientIdFromCookies).
 */
export function getGaClientId(): string | undefined {
  try {
    if (typeof document === "undefined") return undefined;
    return gaClientIdFromCookies(document.cookie, readGoogleConsentChoice());
  } catch {
    return undefined;
  }
}
