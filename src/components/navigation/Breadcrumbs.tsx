"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";

interface Crumb {
  label: string;
  href: string;
}

interface BreadcrumbsProps {
  /** Label applied to first dynamic segment (e.g. Services, Resources) */
  baseLabel?: string;
  /** Optional label for the root (locale) landing page. Defaults to "Home". */
  rootLabel?: string;
  /** Optional override labels for specific path segments */
  segments?: { segment: string; label?: string; skip?: boolean }[];
  ariaLabel?: string;
  className?: string;
  /** When true, if first crumb label === rootLabel, the root link is hidden to avoid duplication. */
  hideRootWhenDuplicate?: boolean;
}

// Basic label fallback: capitalize + replace hyphens
function fallbackLabel(part: string) {
  return part
    .split("-")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

export default function Breadcrumbs({
  ariaLabel = "Breadcrumb",
  baseLabel = "Home",
  rootLabel = "Home",
  segments,
  className,
  hideRootWhenDuplicate = true,
}: BreadcrumbsProps) {
  const pathname = usePathname();

  const crumbs: Crumb[] = useMemo(() => {
    if (!pathname) return [];
    const parts = pathname.split("/").filter(Boolean); // remove empty
    // Expect locale as first part
    if (parts.length === 0) return [];
    const locale = parts[0];
    const dynamicParts = parts.slice(1); // rest

    const acc: Crumb[] = [];
    let cumulative = `/${locale}`;

    if (dynamicParts.length === 0) {
      // root locale page => no breadcrumbs
      return [];
    }

    dynamicParts.forEach((part, idx) => {
      cumulative += `/${part}`;
      const segment = segments?.find((s) => s.segment === part);
      if (segment?.skip) return;
      const override = segment?.label;
      acc.push({
        label:
          override ||
          (idx === 0 ? baseLabel || fallbackLabel(part) : fallbackLabel(part)),
        href: cumulative + "/",
      });
    });
    return acc;
  }, [pathname, segments, baseLabel]);

  if (crumbs.length === 0) return null;

  const localeFromFirst = crumbs[0].href.split("/")[1] || "";
  const rootHref = `/${localeFromFirst}/`;
  const showRoot = !hideRootWhenDuplicate || crumbs[0].label !== rootLabel;

  return (
    <nav aria-label={ariaLabel} className={className}>
      <ol
        className="flex flex-wrap items-center gap-x-1 gap-y-0.5 px-1 text-sm text-muted-foreground"
      >
        {showRoot && (
          <li className="shrink-0">
            <Link
              href={rootHref}
              className="hover:underline focus:outline-none focus:ring-2 focus:ring-primary rounded-sm"
            >
              {rootLabel}
            </Link>
          </li>
        )}
        {crumbs.map((c, i) => {
          // Full labels, wrapped: a breadcrumb is never cut (Ark family checklist).
          const full = c.label;
          return (
            <li
              key={c.href}
              className={i === crumbs.length - 1 ? "flex min-w-0 items-center gap-1" : "flex shrink-0 items-center gap-1"}
            >
              {(showRoot || i > 0) && (
                <span className="select-none text-muted-foreground">/</span>
              )}
              {i === crumbs.length - 1 ? (
                <span
                  aria-current="page"
                  className="font-medium text-foreground"
                >
                  {full}
                </span>
              ) : (
                <Link
                  href={c.href}
                  className="hover:underline focus:outline-none focus:ring-2 focus:ring-primary rounded-sm"
                >
                  {full}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
