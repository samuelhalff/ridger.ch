"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { capturePosthogPageview, posthogNeedsChoice, setPosthogConsent, POSTHOG_ENABLED } from "@/src/lib/posthog";
import { posthogCopy } from "@/src/lib/posthog-copy";
import { CookieIcon } from "@/src/components/icons/CookieIcon";
import { cn } from "@/src/lib/utils";
import {
  CONSENT_KEY,
  normaliseStoredConsent,
  readStoredConsentValue,
  rememberConsentChoice,
  syncConsentOnMount,
  updateConsentMode,
  type StoredConsent,
} from "@/src/lib/consent-mode";

type Props = {
  nonce?: string;
  locale?: string;
  labels: {
    Title: string;
    Text: string;
    LearnMore: string;
    Accept: string;
    Decline: string;
    Manage: string;
    Minimal?: string;
    Full?: string;
  };
};

type ConsentValue = StoredConsent;

function getStoredConsent(): ConsentValue | null {
  return readStoredConsentValue();
}

function setConsent(value: ConsentValue) {
  // Set cookie first (always works)
  const maxAge = 60 * 60 * 24 * 365; // 365 days
  try {
    document.cookie = `${CONSENT_KEY}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
  } catch {}

  // Try localStorage as primary storage
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // localStorage blocked (private browsing mode) - cookie fallback is already set
  }
  // Kept in memory if it could not be stored, so a refusal always holds on this page.
  rememberConsentChoice(value);
}

function currentLocalConsent(): StoredConsent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return normaliseStoredConsent(v) ? (v as StoredConsent) : null;
  } catch {
    return null;
  }
}

export default function CookieConsent({ locale = "fr", labels }: Props) {
  const [consent, setConsentState] = useState<ConsentValue | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const manageBtnRef = useRef<HTMLButtonElement | null>(null);
  const pathname = usePathname();
  useEffect(() => { capturePosthogPageview(); }, [pathname]);
  useEffect(() => {
    window.addEventListener("storage", capturePosthogPageview);
    return () => window.removeEventListener("storage", capturePosthogPageview);
  }, []);
  const hideManageButton = /(^|\/)agent(\/|$)/.test(pathname || "");
  // 44px hit area (button) around a 36px neutral disc (span), bottom-left so it
  // never sits on the WhatsApp/chat bubbles or the sticky CTA. Hidden below
  // 640px, where a fixed disc covers text: the footer "Cookies" link opens the
  // same settings there.
  const cookieButtonPositionClasses =
    "fixed left-3 bottom-[var(--floating-whatsapp-bottom)] z-40 max-sm:hidden sm:left-5";
  const cookieButtonLayoutClasses =
    "group flex size-11 items-center justify-center rounded-full";
  const cookieButtonFocusClasses =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
  const cookieDiscClasses =
    "flex size-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors duration-200 group-hover:text-foreground";

  const focusWithoutScroll = (el: HTMLElement | null) => {
    if (!el) return;
    try {
      // @ts-ignore - older TS lib definitions miss FocusOptions
      el.focus({ preventScroll: true });
    } catch {
      const win = typeof window !== "undefined" ? window : null;
      const x = win?.scrollX ?? 0;
      const y = win?.scrollY ?? 0;
      el.focus?.();
      if (win && (win.scrollX !== x || win.scrollY !== y)) {
        win.scrollTo(x, y);
      }
    }
  };

  useEffect(() => {
    const stored = syncConsentOnMount();
    if (stored === "declined") {
      setConsent("minimal");
      setConsentState("minimal");
    } else {
      setConsentState(stored === "accepted" && posthogNeedsChoice(true) ? null : stored);
    }
    const handler = () => setConsentState(null);
    // The bootstrap already updates Google. Sync the banner, GTM loader
    // and attribution storage without sending a second consent update.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== CONSENT_KEY) return;
      // The other tab may have stored it in localStorage only (cookie write
      // refused): read the current localStorage value (never the event's,
      // which can be stale), kept in memory if unreadable here.
      const value = getStoredConsent() ?? currentLocalConsent();
      if (!value) return;
      rememberConsentChoice(value);
      setConsentState(value);
      try {
        window.dispatchEvent(
          new CustomEvent("cookie-consent-changed", { detail: value }),
        );
      } catch {}
    };
    window.addEventListener("open-cookie-settings", handler);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("open-cookie-settings", handler);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  // Minimal focus trap when the dialog is open
  useEffect(() => {
    if (consent !== null) return; // only when banner is visible
    const root = dialogRef.current;
    if (!root) return;
    const focusable = root.querySelectorAll<HTMLElement>(
      'a[href], button, textarea, input, select, [tabindex]:not([tabindex="-1"])',
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    // Focus the panel itself (not the first link, which would show a focus
    // ring on load) and avoid scrolling the page to the bottom.
    focusWithoutScroll(root);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      if (focusable.length === 0) return;
      if (e.shiftKey) {
        if (document.activeElement === first || document.activeElement === root) {
          focusWithoutScroll(last ?? null);
          e.preventDefault();
        }
      } else {
        if (document.activeElement === last) {
          focusWithoutScroll(first ?? null);
          e.preventDefault();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [consent]);

  const accept = () => {
    setConsent("accepted");
    setPosthogConsent(true);
    capturePosthogPageview();
    setConsentState("accepted");
    try {
      window.dispatchEvent(
        new CustomEvent("cookie-consent-changed", { detail: "accepted" }),
      );
    } catch {}
    updateConsentMode("accepted");
    // Return focus to manage button for a11y
    setTimeout(() => focusWithoutScroll(manageBtnRef.current), 0);
  };
  const enableMinimal = () => {
    setConsent("minimal");
    setPosthogConsent(false);
    updateConsentMode("refused");
    setConsentState("minimal");
    try {
      window.dispatchEvent(
        new CustomEvent("cookie-consent-changed", { detail: "minimal" }),
      );
    } catch {}
    setTimeout(() => focusWithoutScroll(manageBtnRef.current), 0);
  };

  const legalCookiesHref = `/${locale}/legal/cookies/`;
  const minimalLabel = labels.Minimal || labels.Decline || "Refuse";
  const fullLabel = labels.Full || labels.Accept || "Full consent";

  return (
    <>
      {/* Floating manage button: available after initial decision, and also before decision if user wants to open banner proactively. Hidden while banner is visible. */}
      {consent !== null && !hideManageButton && (
        <button
          type="button"
          ref={manageBtnRef}
          onClick={() => {
            try {
              window.dispatchEvent(new CustomEvent("open-cookie-settings"));
            } catch {}
          }}
          className={cn(
            cookieButtonPositionClasses,
            cookieButtonLayoutClasses,
            cookieButtonFocusClasses,
          )}
          aria-label={labels.Manage}
        >
          <span className={cookieDiscClasses} aria-hidden="true">
            <CookieIcon className="size-5" />
          </span>
          <span className="sr-only">{labels.Manage}</span>
        </button>
      )}

      {/* Banner */}
      {consent === null && (
        <div
          className="fixed inset-x-0 bottom-0 z-50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-consent-title"
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="w-full border-t border-border bg-card shadow-lg focus:outline-none"
          >
            <div className="mx-auto grid max-w-[1240px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-2 sm:px-8 sm:py-3 md:gap-x-8">
              <p id="cookie-consent-title" className="text-xs font-medium leading-4 sm:text-sm md:col-start-1 md:row-start-1">
                {labels.Title}
              </p>
              <p className="col-span-2 text-xs leading-[1.35] sm:text-[13px] sm:leading-normal md:col-span-1 md:col-start-1 md:row-start-2">
                {labels.Text}{" "}{POSTHOG_ENABLED && posthogCopy(locale).banner}{" "}
                <Link
                  href={legalCookiesHref}
                  className="underline"
                  prefetch={false}
                >
                  {labels.LearnMore}
                </Link>
                .
              </p>
              <div className="col-start-2 row-start-1 flex shrink-0 gap-2 md:row-span-2">
                <button
                  type="button"
                  onClick={enableMinimal}
                  className="inline-flex min-h-11 min-w-[5.5rem] items-center justify-center rounded-md bg-surface-warm px-3 text-sm shadow-sm hover:bg-muted"
                >
                  {minimalLabel}
                </button>
                <button
                  type="button"
                  onClick={accept}
                  className="inline-flex min-h-11 min-w-[5.5rem] items-center justify-center rounded-md bg-primary px-3 text-sm text-primary-foreground hover:opacity-90"
                >
                  {fullLabel}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
