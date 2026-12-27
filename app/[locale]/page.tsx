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

type HowStep = { Title?: string; Body?: string };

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
  const heroFacts = [
    {
      label: homeT("Hero.Facts.Implantation.Label") as string,
      value: homeT("Hero.Facts.Implantation.Value") as string,
      sub: homeT("Hero.Facts.Implantation.Sub") as string,
    },
    {
      label: homeT("Hero.Facts.Expertises.Label") as string,
      value: homeT("Hero.Facts.Expertises.Value") as string,
      sub: homeT("Hero.Facts.Expertises.Sub") as string,
    },
    {
      label: homeT("Hero.Facts.Solutions.Label") as string,
      value: homeT("Hero.Facts.Solutions.Value") as string,
      sub: homeT("Hero.Facts.Solutions.Sub") as string,
    },
  ];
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

  // Questions 1..5, the ones the FAQ section shows (6..10 are on /services).
  const faqEntries: FAQEntry[] = Array.from({ length: 5 })
    .map((_, i) => i + 1)
    .filter((i) => faq[`Question${i}`] && faq[`Answer${i}`])
    .map((i) => ({ question: faq[`Question${i}`], answer: faq[`Answer${i}`] }));
  const faqJsonLd = buildFAQPage(faqEntries);

  const howSteps = Array.isArray(homeT("How.Steps") as unknown)
    ? (homeT("How.Steps") as unknown as HowStep[])
    : [];

  const trustItems = [
    {
      title: homeT("Trust.DataResidency.Title") as string,
      description: homeT("Trust.DataResidency.Description") as string,
    },
    {
      title: homeT("Trust.Secrecy.Title") as string,
      description: homeT("Trust.Secrecy.Description") as string,
    },
    {
      title: homeT("Trust.Response.Title") as string,
      description: homeT("Trust.Response.Description") as string,
    },
  ];

  const contactStrings = await buildContactFormStrings(activeLocale);

  return (
    <div className="mx-auto w-full">
      <StructuredData nonce={nonce} data={faqJsonLd} />
      <section id="hero">
        <Hero
          locale={activeLocale}
          translations={heroTranslations}
          preview={
            <div className="d-ink border-t-2 border-brand px-5 pb-3 pt-6 sm:px-8 sm:pb-5 sm:pt-8">
              <ReportPreview locale={activeLocale} statement />
              <a href={`${localePrefix}/platform/`} className="d-link mt-3 inline-flex min-h-12 items-center gap-2 font-medium">
                {homeT("Platform.CTA") as string} <span aria-hidden="true">→</span>
              </a>
            </div>
          }
        />
      </section>

      <section className="d-frame border-t border-border py-8" aria-labelledby="fit-title">
        <h2 id="fit-title" className="d-h3 text-foreground">{faq.Question4}</h2>
        <p className="mt-3 max-w-[70ch] text-base leading-7 text-muted-foreground">{faq.Answer4}</p>
        <a href={buildInternalUrl("/approach", activeLocale)} className="mt-3 inline-flex min-h-11 items-center font-medium underline underline-offset-4">{(await getTranslations(activeLocale, "navbar"))("Approach") as string}</a>
      </section>
      <Services locale={activeLocale} />

      {howSteps.length > 0 ? (
        <section id="how-we-work" className="d-paper2 d-block" aria-labelledby="how-we-work-title">
          <div className="d-frame d-split">
            <div>
              <span aria-hidden="true" className="d-rule" />
              <h2 id="how-we-work-title" className="d-h2 mt-4 max-w-[16ch] text-foreground">
                {homeT("How.Title") as string}
              </h2>
            </div>
            <ol className="ledger">
              {howSteps.map((step, index) => (
                <li key={index} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 py-6 sm:grid-cols-[3rem_minmax(0,4fr)_minmax(0,7fr)] sm:gap-x-6">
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
      ) : null}

      <section id="trust" className="d-block" aria-labelledby="trust-title">
        <div className="d-frame d-split">
          <div>
            <span aria-hidden="true" className="d-rule" />
            <h2 id="trust-title" className="d-h2 mt-4 text-foreground">
              {homeT("Trust.Eyebrow") as string}
            </h2>
          </div>
          <dl className="ledger">
            {trustItems.map((item) => (
              <div key={item.title} className="grid gap-x-6 gap-y-1 py-6 sm:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
                <dt className="d-h3 text-foreground">{item.title}</dt>
                <dd className="max-w-[56ch] text-[15.5px] leading-[1.6] text-muted-foreground">{item.description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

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
          <dl className="divide-y divide-white/25 border-y border-white/25">
            {heroFacts.map((fact) => (
              <div key={fact.label} className="grid gap-x-4 gap-y-1 py-5 sm:grid-cols-[2fr_3fr]">
                <dt className="text-sm leading-6 text-muted-foreground">{fact.label.replace(/^\/\/\s*/, "")}</dt>
                <dd className="min-w-0">
                  <span className="d-h3 block">{fact.value}</span>
                  <span className="mt-1 block text-[15px] leading-6 text-muted-foreground">{fact.sub}</span>
                </dd>
              </div>
            ))}
          </dl>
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
