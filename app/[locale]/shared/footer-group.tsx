"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function FooterGroup({ title, children }: { title: string; children: ReactNode }) {
  const group = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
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
      <details ref={group} className="border-b border-border sm:border-none">
        <summary className="cursor-pointer py-3 text-sm font-semibold uppercase tracking-wider text-[#8f5f4a] dark:text-[#e1a488]">
          {title}
        </summary>
        {children}
      </details>
    </nav>
  );
}
