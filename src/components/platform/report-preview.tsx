import { getTranslationsRecord, type Locale } from "@/src/lib/i18n";
import type { PlatformStrings } from "./dashboard-mockup";

export default function ReportPreview({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  const data = getTranslationsRecord(locale, "platform") as unknown as PlatformStrings;
  const { overview } = data;
  return (
    <figure className={compact ? "my-6 hidden lg:block" : "rounded-2xl bg-surface-warm p-6 text-foreground shadow-sm sm:p-8"}>
      <figcaption className="text-xs font-medium tracking-wide">{data.hero.illustration}</figcaption>
      {!compact && (
        <div className="my-6 border-b border-border pb-5">
          <p className="text-sm text-muted-foreground">{overview.netWorthLabel}</p>
          <p className="mt-1 text-2xl font-medium tabular-nums sm:text-3xl">{overview.netWorthValue}</p>
        </div>
      )}
      <p className="mt-3 font-semibold">{overview.allocationTitle}</p>
      <dl className="mt-3 space-y-3 text-sm">
        {overview.allocation.map(({ label, pct }) => (
          <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1" key={label}>
            <dt>{label}</dt>
            <dd className="tabular-nums">{pct}</dd>
            <dd aria-hidden className="col-span-2 h-1 overflow-hidden rounded-full bg-current/10">
              <span className="block h-full rounded-full bg-current" style={{ width: pct }} />
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
