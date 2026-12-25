// Server component: no client hooks, translations provided by server
import { Button } from "@/src/components/ui/button";
import TrackedLink from "@/src/components/ui/tracked-link";
// import { useTranslation } from "react-i18next";
// import "@/src/i18n";
import { splitTitle } from "@/src/lib/typography";

interface HeroFact {
  label: string;
  value: string;
  sub: string;
}

interface HeroProps {
  locale?: string;
  heroIndex?: number; // kept for caller compatibility
  translations?: Record<string, string>; // server-provided translations to avoid hydration mismatch
  facts?: HeroFact[];
}

const Hero = ({ locale, heroIndex, translations, facts }: HeroProps) => {
  const currentLocale = (locale || "fr") as string;
  // const { t } = useTranslation("home");
  const t = (key: string) => translations?.[key] || key; // fallback to key if translation missing
  const localePrefix = currentLocale ? `/${currentLocale}` : "/fr";

  const rawTitle = t("Hero.Title") as string;
  const { title, subtitle } = splitTitle(rawTitle);

  return (
    <section className="relative w-full bg-background">
      <div className="d-frame grid gap-10 pb-4 pt-10 sm:pb-16 sm:pt-16 lg:grid-cols-[7fr_5fr] lg:gap-16 lg:pb-24 lg:pt-24">
        <div className="min-w-0">
          <span aria-hidden="true" className="d-rule" />
          <h1 className="d-display mt-6 max-w-[16ch] text-balance hyphens-manual [overflow-wrap:break-word] text-foreground">
            {title}
            {subtitle ? (
              <>
                {" "}
                <span className="text-brand-hover dark:text-brand">{subtitle}</span>
              </>
            ) : null}
          </h1>
          <p className="d-lede mt-6 max-w-[54ch] text-foreground">
            {t("Hero.Description")}
          </p>
          <div className="mt-8 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
            <Button asChild
                size="lg"
                className="btn-main-cta w-full bg-foreground px-6 text-base text-background transition-colors hover:text-white sm:w-auto"
              >
              <TrackedLink
              cta="home_hero_contact"
              href={`${localePrefix}/contact/`}
              className="w-full sm:w-auto"
              locale={locale}
              prefetch={false}
            >
                <span>{t("Hero.CTA")}</span>
              </TrackedLink>
            </Button>
          </div>
          {/* Next step next to the first button (same facts as the contact FAQ). */}
          <p data-next-step="" className="mt-4 max-w-[56ch] text-[15px] leading-6 text-muted-foreground">
            {t("Hero.NextStep")}
          </p>
        </div>
        {facts && facts.length > 0 && (
          <dl className="ledger self-end">
            {facts.map((fact) => (
              <div key={fact.label} className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-5 gap-y-1 py-5">
                <dt className="text-[14px] leading-6 text-muted-foreground">
                  {fact.label.replace(/^\/\/\s*/, "")}
                </dt>
                <dd className="min-w-0">
                  <span className="d-h3 block text-foreground">{fact.value}</span>
                  <span className="mt-1 block text-[14.5px] leading-[1.55] text-muted-foreground">{fact.sub}</span>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
};

export default Hero;
