import { getCurrentLocale, getTranslations, type Locale } from "@/src/lib/i18n";
import { tidyTitle } from "@/src/lib/typography";
import ContextualLinksServer from "@/src/components/ui/contextual-links-server";
import SectionHeading from "@/src/components/site/section-heading";
import StructuredCopy from "@/src/components/site/structured-copy";
import Reveal from "@/src/components/motion/reveal";

export default async function About() {
  const locale: Locale = await getCurrentLocale();
  const t = await getTranslations(locale, "home");

  const content = (t("About.Content") as unknown) as string[];

  return (
    <section className="w-full bg-background px-5 d-block sm:px-8">
      <div className="mx-auto grid w-full max-w-[1240px] gap-8 lg:grid-cols-[4fr_8fr] lg:gap-12">
        <Reveal className="max-w-3xl">
          <SectionHeading
            eyebrow={(t("About.Eyebrow") as string) || (t("About.Title") as string)}
            title={tidyTitle(t("About.Title") as string)}
            align="left"
          />
        </Reveal>

        <div className="w-full space-y-10 text-left">
          <Reveal>
            <StructuredCopy paragraphs={content} locale={locale} leadCount={3} />
          </Reveal>

          <div className="mt-12 grid gap-x-10 gap-y-8 md:grid-cols-2">
            <Reveal className="space-y-4 border-t border-border pt-5">
              <h3 className="d-h3">
                {tidyTitle(t("About.Quality.Title") as string)}
              </h3>
              <div className="max-w-[38rem] text-[15.5px] leading-7 text-muted-foreground">
                <ContextualLinksServer locale={locale}>
                  {(t("About.Quality.Content") as unknown) as string}
                </ContextualLinksServer>
              </div>
            </Reveal>

            <Reveal
              className="space-y-4 border-t border-border pt-5"
              delay={0.08}
            >
              <h3 className="d-h3">
                {tidyTitle(t("About.Innovation.Title") as string)}
              </h3>
              <div className="max-w-[38rem] text-[15.5px] leading-7 text-muted-foreground">
                <ContextualLinksServer locale={locale}>
                  {(t("About.Innovation.Content") as unknown) as string}
                </ContextualLinksServer>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
