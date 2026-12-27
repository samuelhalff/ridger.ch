import { getTranslationsRecord, type Locale } from "@/src/lib/i18n";
import type { PlatformStrings } from "./dashboard-mockup";

export default function ReportPreview({ locale, children }: { locale: Locale; children?: React.ReactNode }) {
  const data = getTranslationsRecord(locale, "platform") as unknown as PlatformStrings;
  const { overview } = data;
  // The accessible ledger and its proportional rule share the same translated data.
  const tones = ["#d9b780", "#ecf1f7", "#87abc7", "#9dbaae"];
  return (
    <div className="d-ink border-t-2 border-brand px-5 pb-3 pt-6 sm:px-8 sm:pb-5 sm:pt-8">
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
      {children}
    </div>
  );
}
