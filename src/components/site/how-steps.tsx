import { getTranslations, type Locale } from "@/src/lib/i18n";

type Step = { Title: string; Body: string };

/** The three steps of a mandate, shown on home and on the approach page. */
export default async function HowSteps({ locale }: { locale: Locale }) {
  const t = await getTranslations(locale, "home");
  const steps = t("How.Steps") as unknown as Step[];
  return (
    <section id="how-we-work" className="d-paper2 d-block" aria-labelledby="how-we-work-title">
      <div className="d-frame d-split">
        <div>
          <span aria-hidden="true" className="d-rule" />
          <h2 id="how-we-work-title" className="d-h2 mt-4 max-w-[16ch] text-foreground">
            {t("How.Title") as string}
          </h2>
        </div>
        <ol className="ledger">
          {steps.map((step, index) => (
            <li key={step.Title} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 py-6 sm:grid-cols-[3rem_minmax(0,4fr)_minmax(0,7fr)] sm:gap-x-6">
              <span aria-hidden="true" className="d-h3 d-num text-brand-hover">{index + 1}</span>
              <p className="d-h3 text-foreground">{step.Title}</p>
              <p className="col-start-2 mt-1 max-w-[56ch] text-[15.5px] leading-[1.6] text-muted-foreground sm:col-start-3 sm:mt-0">
                {step.Body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
