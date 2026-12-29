import { getTranslations, type Locale } from "@/src/lib/i18n";

type Step = { Title: string; Body: string };

/** A mandate journey, presented without decorative numbering. */
export default async function HowSteps({ locale }: { locale: Locale }) {
  const t = await getTranslations(locale, "home");
  const steps = t("How.Steps") as unknown as Step[];
  return (
    <section id="how-we-work" className="d-paper2 d-block" aria-labelledby="how-we-work-title">
      <div className="d-frame d-split">
        <div>
          <h2 id="how-we-work-title" className="d-h2 max-w-[16ch] text-foreground">
            {t("How.Title") as string}
          </h2>
        </div>
        <ul className="ledger" role="list">
          {steps.map((step) => (
            <li key={step.Title} className="grid gap-2 py-6 sm:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] sm:gap-x-6">
              <h3 className="d-h3 text-foreground">{step.Title}</h3>
              <p className="max-w-[56ch] text-[15.5px] leading-[1.6] text-muted-foreground">
                {step.Body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
