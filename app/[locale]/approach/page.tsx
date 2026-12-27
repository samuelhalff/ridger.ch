import { OperatorRegisterLink } from "@/src/components/platform/reporting-guide";
import PageFaq from "@/src/components/site/page-faq";
import { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { generateMetadataForPage } from "@/src/lib/metadata";
import { getTranslations, type Locale } from "@/src/lib/i18n";
import { localizePath } from "@/src/lib/paths";
import PageHero from "@/src/components/site/page-hero";
import StructuredData from "@/src/components/seo/StructuredData";
import { buildBreadcrumbList } from "@/src/lib/structuredData";
import { Button } from "@/src/components/ui/button";

export const runtime = "nodejs";
export const revalidate = false;

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;
  const { locale } = params;
  return await generateMetadataForPage(locale as Locale, "/approach");
}

type Section = { Title?: string; Body?: string[] };

export default async function ApproachPage(props: {
  params: Promise<{ locale: string }>;
}) {
  const params = await props.params;
  const locale = (params.locale as Locale) || ("fr" as Locale);
  const nonce = (await headers()).get("x-nonce") || undefined;
  const t = await getTranslations(locale, "approach");
  const tNav = await getTranslations(locale, "navbar");
  const tLegal = await getTranslations(locale, "legal");
  const localePrefix = `/${locale}`;
  const baseUrl = "https://ridger.ch";
  const canonicalUrl = `${baseUrl}/${locale}${localizePath("/approach", locale)}/`;

  const title = (t("Hero.Title") as string) || "";
  const intro = (t("Hero.Description") as string) || "";
  const sections = Array.isArray(t("Sections") as unknown)
    ? (t("Sections") as unknown as Section[])
    : [];
  const arkNote = (t("ArkNote") as string) || "";
  const cta =
    (t("CTA") as string) ||
    (locale === "fr"
      ? "Demander un entretien confidentiel"
      : "Request a confidential consultation");

  // Same trail as the visible breadcrumb: Home > Approach.
  const breadcrumbJsonLd = buildBreadcrumbList([
    { name: (tNav("Home") as string) || "Home", item: `https://ridger.ch/${locale}/` },
    { name: title, item: canonicalUrl },
  ]);

  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 py-8 sm:px-8 sm:py-10">
      <StructuredData nonce={nonce} data={breadcrumbJsonLd} />
      <nav aria-label={tNav("Breadcrumb")} className="mb-3">
        <ol className="flex items-center gap-1 text-sm text-muted-foreground">
          <li>
            <Link href={`${localePrefix}/`} className="hover:underline">
              {(tNav("Home") as string) || "Home"}
            </Link>
          </li>
          <li className="flex items-center gap-1">
            <span className="text-muted-foreground">/</span>
            <span aria-current="page" className="font-medium text-foreground">
              {(tNav("Approach") as string) || title}
            </span>
          </li>
        </ol>
      </nav>

      <div className="mb-12 sm:mb-16">
        <PageHero
          eyebrow={(tNav("Approach") as string) || title}
          title={title}
          className="pb-0 pt-8 sm:pb-0 sm:pt-10"
        />
        {intro ? (
          <p className="mt-6 max-w-[62ch] text-base leading-8 text-muted-foreground sm:text-lg">
            {intro}
          </p>
        ) : null}
      </div>

      <div className="grid gap-10 sm:grid-cols-2 lg:gap-x-16">
        {sections.map((section, index) => (
          <section key={index} className="space-y-4">
            {section.Title ? (
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                {section.Title}
              </h2>
            ) : null}
            <div className="space-y-4 text-base leading-8 text-muted-foreground">
              {(Array.isArray(section.Body) ? section.Body : []).map(
                (paragraph, pIndex) => (
                  <p key={pIndex}>{paragraph}</p>
                ),
              )}
            </div>
          </section>
        ))}
      </div>

      <section aria-labelledby="mandate-fees-title" className="mt-14 grid gap-8 border-y border-border py-8 sm:grid-cols-2 sm:gap-12 sm:py-10">
        <div className="space-y-3">
          <h2 id="mandate-fees-title" className="text-2xl font-semibold tracking-tight text-foreground">
            {t("Fees.Title")}
          </h2>
          <p className="text-lg leading-8 text-foreground">{t("Fees.Lead")}</p>
          <p className="text-base leading-7 text-muted-foreground">{t("Fees.Intro")}</p>
          <ul className="list-disc space-y-2 pl-5 text-base leading-7 text-muted-foreground">
            {[0, 1, 2, 3].map((factor) => (
              <li key={factor}>{t(`Fees.Factors.${factor}`)}</li>
            ))}
          </ul>
          <Link href={`${localePrefix}/legal/terms/`} className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">
            {tLegal("Terms.Title")}
          </Link>
        </div>
        <div className="space-y-3 bg-muted/50 p-6 sm:p-8">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">{tNav("CompanyFooter")}</h2>
          <p className="text-base leading-7 text-muted-foreground">
            {arkNote}{" "}
            <a href="https://ark-fid.ch" target="_blank" rel="noopener noreferrer" className="font-medium text-foreground underline underline-offset-4">
              Ark Fiduciaire SA
            </a>.
          </p>
          <p className="text-base leading-7 text-muted-foreground">{tLegal("Terms.Contact.Address")}</p>
          <OperatorRegisterLink locale={locale} />
          <a href="mailto:contact@ridger.ch" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">contact@ridger.ch</a>
        </div>
      </section>

      <div className="mt-12">
        <Button asChild
            size="lg"
            className="btn-main-cta rounded-full bg-foreground px-6 text-base text-background transition-colors hover:text-white"
          >
          <Link href={`${localePrefix}/contact/`} prefetch={false}>
            <span>{cta}</span>
          </Link>
        </Button>
      </div>
      <PageFaq locale={locale} ns="approach" nonce={nonce} />
    </div>
  );
}
