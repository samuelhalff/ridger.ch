"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function FooterGroup({ title, children }: { title: string; children: ReactNode }) {
  const group = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    // Open in the server HTML (links visible before hydration and without JS);
    // folded on mobile once the script runs.
    const desktop = window.matchMedia("(min-width: 640px)");
    const sync = () => {
      if (group.current) group.current.open = desktop.matches;
    };
    sync();
    desktop.addEventListener("change", sync);
    return () => desktop.removeEventListener("change", sync);
  }, []);

  return (
    <nav aria-label={title} className="min-w-0 break-words">
      <details ref={group} open className="border-b border-border sm:border-none">
        <summary className="flex min-h-12 cursor-pointer items-center py-3 text-[15px] font-semibold text-foreground sm:min-h-0">
          {title}
        </summary>
        {children}
      </details>
    </nav>
  );
}
