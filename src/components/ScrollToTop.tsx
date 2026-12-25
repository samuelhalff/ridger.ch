"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Client-side navigation always opens the new page at the top, except:
 * - links to an anchor (the URL has a #hash): the browser scrolls to it;
 * - back/forward (popstate): the browser restores the previous position.
 * `behavior: "instant"` bypasses the global `scroll-behavior: smooth`.
 */
export default function ScrollToTop() {
  const pathname = usePathname();
  const isFirstRender = useRef(true);
  const fromHistory = useRef(false);

  useEffect(() => {
    const onPop = () => {
      fromHistory.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    // Skip the initial render — the browser already handles the first load.
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (fromHistory.current) {
      fromHistory.current = false;
      return;
    }
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
