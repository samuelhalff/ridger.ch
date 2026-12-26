import { getTranslationsRecord, type Locale } from "@/src/lib/i18n";
import type { PlatformStrings } from "./dashboard-mockup";

export default function ReportPreview({ locale, compact = false, statement = false }: { locale: Locale; compact?: boolean; statement?: boolean }) {
  const data = getTranslationsRecord(locale, "platform") as unknown as PlatformStrings;
  const { overview } = data;
  if (statement) {
    // The accessible ledger and its proportional rule share the same translated data.
    const tones = ["#d9b780", "#ecf1f7", "#87abc7", "#9dbaae"];
    return (
      <figure>
        <figcaption className="border-b border-white/25 pb-4 text-sm text-muted-foreground">
          {data.hero.illustration}
        </figcaption>
        <p className="mt-5 text-sm text-muted-foreground">{overview.netWorthLabel}</p>
        <p className="d-h2 mt-1 text-balance tabular-nums [overflow-wrap:anywhere]">{overview.netWorthValue}</p>
        <p className="mt-6 font-medium">{overview.allocationTitle}</p>
        <div aria-hidden="true" className="mt-3 flex h-3 gap-1">
          {overview.allocation.map(({ label, pct }, i) => (
            <span key={label} style={{ flex: Number.parseFloat(pct), backgroundColor: tones[i % tones.length] }} />
          ))}
        </div>
        <dl className="mt-3 divide-y divide-white/20 border-b border-white/20">
          {overview.allocation.map(({ label, pct }, i) => (
            <div key={label} className="flex items-center justify-between gap-4 py-2.5 text-[15px]">
              <dt className="flex items-center gap-3">
                <span aria-hidden="true" className="size-2.5 shrink-0" style={{ backgroundColor: tones[i % tones.length] }} />
                {label}
              </dt>
              <dd className="tabular-nums">{pct}</dd>
            </div>
          ))}
        </dl>
      </figure>
    );
  }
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
