import { buildInternalUrl } from "@/src/lib/paths";
import ReportPreview from "@/src/components/platform/report-preview";
import { buildContactFormStrings } from "@/src/lib/contactFormStrings";
import { type Metadata } from "next";
import { headers } from "next/headers";
import Hero from "@/app/[locale]/home/components/hero";
import ContactForm from "@/src/components/ui/contact-form";
import Services from "@/app/[locale]/home/components/services";
import About from "@/app/[locale]/home/components/about";
import FAQ from "@/app/[locale]/home/components/faq";
import { generateMetadataForPage } from "@/src/lib/metadata";
import HowSteps from "@/src/components/site/how-steps";
import StructuredData from "@/src/components/seo/StructuredData";
import { buildFAQPage } from "@/src/lib/structuredData";
import { getTranslations, isValidLocale, type Locale } from "@/src/lib/i18n";
import type { FAQEntry } from "@/src/lib/structuredData";

export async function generateMetadata(
  props: {
    params: Promise<{ locale: string }>;
  }
): Promise<Metadata> {
  const params = await props.params;

  const {
    locale
  } = params;

  const activeLocale = isValidLocale(locale) ? locale : "fr";
  return await generateMetadataForPage(activeLocale, "/");
}

// Redeploy happens every 48h, so cache the page until next deployment window
export const revalidate = 172800; // 48 hours

export default async function Home(props: { params: Promise<{ locale: string }> }) {
  const params = await props.params;
  const nonce = (await headers()).get("x-nonce") || undefined;
  const requestedLocale = params.locale;
  const activeLocale = isValidLocale(requestedLocale) ? requestedLocale : "fr";
  const homeT = await getTranslations(activeLocale, "home");
  const heroTranslations = {
    "Hero.Title": homeT("Hero.Title"),
    "Hero.Description": homeT("Hero.Description"),
    "Hero.CTA": homeT("Hero.CTA"),
    "Hero.NextStep": homeT("Hero.NextStep"),
    "Hero.SecondaryCTA": homeT("Hero.SecondaryCTA"),
    "Hero.ImageAlt": homeT("Hero.ImageAlt"),
    "Hero.ScrollHint": homeT("Hero.ScrollHint"),
  };
  const platformFacts = homeT("Platform.Facts") as unknown as string[];
  const localePrefix = `/${activeLocale}`;
  // Load FAQ texts for JSON-LD
  const loadFaq = async (locale: Locale) => {
    try {
      const faqModule: { default: Record<string, string> } = await import(
        `@/src/translations/${locale}/faq.json`
      );
      return faqModule.default;
    } catch {
      const fallbackModule: { default: Record<string, string> } = await import(
        "@/src/translations/en/faq.json"
      );
      return fallbackModule.default;
    }
  };
  const faq = await loadFaq(activeLocale);

  // Questions 1..5, all visible on this page (4 under the hero); 6..10 are on /services.
  const faqEntries: FAQEntry[] = Array.from({ length: 5 })
    .map((_, i) => i + 1)
    .filter((i) => faq[`Question${i}`] && faq[`Answer${i}`])
    .map((i) => ({ question: faq[`Question${i}`], answer: faq[`Answer${i}`] }));
  const faqJsonLd = buildFAQPage(faqEntries);

  // The meeting line is already under the hero button, so the form does not repeat it.
  const contactStrings = { ...(await buildContactFormStrings(activeLocale)), meeting: "" };

  return (
    <div className="mx-auto w-full">
      <StructuredData nonce={nonce} data={faqJsonLd} />
      <section id="hero">
        <Hero
          locale={activeLocale}
          translations={heroTranslations}
          preview={
            <ReportPreview locale={activeLocale}>
              <a href={`${localePrefix}/platform/`} className="d-link mt-3 inline-flex min-h-12 items-center gap-2 font-medium">
                {homeT("Platform.CTA") as string} <span aria-hidden="true">→</span>
              </a>
            </ReportPreview>
          }
        />
      </section>

      <section className="d-frame border-t border-border py-8" aria-labelledby="fit-title">
        <h2 id="fit-title" className="d-h3 text-foreground">{faq.Question4}</h2>
        <p className="mt-3 max-w-[70ch] text-base leading-7 text-muted-foreground">{faq.Answer4}</p>
        <a href={buildInternalUrl("/approach", activeLocale)} className="mt-3 inline-flex min-h-11 items-center font-medium underline underline-offset-4">{homeT("Hero.FitLink") as string}</a>
      </section>
      <Services locale={activeLocale} />

      <HowSteps locale={activeLocale} />

      <section id="platform" className="d-ink d-block" aria-labelledby="platform-title">
        <div className="d-frame grid items-center gap-10 lg:grid-cols-[6fr_5fr] lg:gap-16">
          <div>
            <span aria-hidden="true" className="d-rule" />
            <h2 id="platform-title" className="d-h2 mt-4 max-w-[18ch]">
              {homeT("Platform.Title") as string}
            </h2>
            <p className="d-lede mt-5 max-w-[52ch] text-[oklch(0.84_0.015_250)]">
              {homeT("Platform.Body") as string}
            </p>
            <a
              href={`${localePrefix}/platform/`}
              className="d-link mt-8 inline-flex min-h-12 items-center text-[16px] font-medium"
            >
              {homeT("Platform.CTA") as string}
            </a>
          </div>
          <ul className="divide-y divide-white/25 border-y border-white/25">
            {platformFacts.map((fact) => (
              <li key={fact} className="d-h3 py-5">{fact}</li>
            ))}
          </ul>
        </div>
      </section>

      <section id="about">
        <About />
      </section>
      <section aria-label="FAQ">
        {/* Server-rendered (no Defer wrapper): the questions must be in the HTML,
            like the FAQPage JSON-LD built from the same entries. */}
        <FAQ />
      </section>
      <section id="contact" className="d-paper2 px-5 d-block sm:px-8">
        {/* Server-rendered: the form is in the HTML; its controls stay inactive until hydration. */}
        <ContactForm strings={contactStrings} />
      </section>
    </div>
  );
}
