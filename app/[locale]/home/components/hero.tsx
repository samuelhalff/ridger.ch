// Server component: no client hooks, translations provided by server
import { Button } from "@/src/components/ui/button";
import TrackedLink from "@/src/components/ui/tracked-link";
import { splitTitle } from "@/src/lib/typography";

interface HeroProps {
  locale: string;
  translations: Record<string, string>;
  preview: React.ReactNode;
}

const Hero = ({ locale, translations, preview }: HeroProps) => {
  const currentLocale = locale;
  const t = (key: string) => translations?.[key] || key; // fallback to key if translation missing
  const localePrefix = currentLocale ? `/${currentLocale}` : "/fr";

  const rawTitle = t("Hero.Title") as string;
  const { title, subtitle } = splitTitle(rawTitle);

  return (
    <section className="relative w-full bg-background">
      <div className="d-frame grid gap-10 pb-4 pt-10 sm:pb-16 sm:pt-16 lg:grid-cols-[6fr_5fr] lg:gap-14 lg:pb-16 lg:pt-16">
        <div className="min-w-0">
          <span aria-hidden="true" className="d-rule" />
          <h1 className="d-display mt-5 max-w-[16ch] text-balance hyphens-manual [overflow-wrap:break-word] text-foreground">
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
          <div className="mt-6 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
            <Button asChild
                size="lg"
                className="btn-main-cta min-h-12 h-auto whitespace-normal py-3 text-center w-full bg-foreground px-6 text-base text-background transition-colors hover:text-white sm:w-auto"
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
        <div className="min-w-0 self-center">{preview}</div>
      </div>
    </section>
  );
};

export default Hero;
