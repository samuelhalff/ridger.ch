/**
 * Real content dates (sitemap lastmod) of the static, service and location
 * pages: the date of the last commit that changed the page's text, i.e. its
 * translation files (fr + en) listed next to each entry. Never the build date,
 * never one constant for every URL: update an entry only when that page's
 * content changes (scripts/ark-family-guards.test.js checks the shape).
 */
export const PAGE_CONTENT_DATES: Record<string, string> = {
  "/": "2026-12-25", // home, faq
  "/ai-profile": "2026-09-30", // ai-profile
  "/approach": "2026-11-23", // approach
  "/platform": "2026-12-25", // platform
  "/services": "2026-12-25", // services, servicesItems, faq
  "/ressources": "2026-12-05", // ressources
  "/contact": "2026-12-25", // contact
  "/advisers": "2026-12-25", // advisers
  "/legal/terms": "2026-10-26", // legal
  "/legal/privacy": "2026-09-18", // privacy
  "/legal/cookies": "2026-10-26", // cookie
  "/services/consolidated-reporting": "2026-12-25",
  "/services/investment-oversight": "2026-12-25",
  "/services/family-office-coordination": "2026-12-25",
  "/services/governance-succession": "2026-12-25",
  "/services/tax-administration": "2026-12-25",
  "/services/digital-vault": "2026-12-25",
  "/services/real-estate-transactions": "2026-12-25",
  "/services/property-management": "2026-12-25",
  "/services/household-staff": "2026-12-25",
  "/services/relocation-residence": "2026-12-25",
  "/services/domiciliation-mail": "2026-12-25",
  "/family-office": "2026-12-22", // family-office, locations (every city page)
};

/** Content date of a static, service or location path (locations share "/family-office"). */
export function pageContentDate(path: string): string | undefined {
  if (PAGE_CONTENT_DATES[path]) return PAGE_CONTENT_DATES[path];
  if (path.startsWith("/family-office/")) return PAGE_CONTENT_DATES["/family-office"];
  return undefined;
}
