import ReportPreview from "@/src/components/platform/report-preview";
import PageFaq from "@/src/components/site/page-faq";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/src/components/ui/button";
import TrackedLink from "@/src/components/ui/tracked-link";
import ServiceTypicalSituations from "@/src/components/ui/service-typical-situations";
import { servicePillarArticle } from "@/src/lib/servicePillarArticle";
import { getArticle, isGenuineTranslation } from "@/src/lib/articles";
import { getTranslations, type Locale } from "@/src/lib/i18n";
import { buildInternalUrl, localizePath } from "@/src/lib/paths";
import { tidyTitle, splitTitle } from "@/src/lib/typography";
import StructuredData from "@/src/components/seo/StructuredData";
import { arkEntityIds } from "@/src/lib/structuredData";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";

type Pillar = { Title?: string; Body?: string };

interface ServiceDetailProps {
  /** Translation namespace = json filename (e.g. "consolidated-reporting"). */
  namespace: string;
  /** Canonical (English) base path, e.g. "/services/consolidated-reporting". */
  basePath: string;
  /** Entity @id for the Service node in the org graph. */
  serviceEntityId: string;
  imageSrc: string;
  locale: string;
  nonce?: string;
}

const ServiceDetail = async ({
  namespace,
  basePath,
  serviceEntityId,
  imageSrc,
  locale,
  nonce,
}: ServiceDetailProps) => {
  const currentLocale = (locale as Locale) || ("fr" as Locale);
  const t = await getTranslations(currentLocale, namespace);
  const tNav = await getTranslations(currentLocale, "navbar");
  const tHome = await getTranslations(currentLocale, "home");
  const localePrefix = `/${currentLocale}`;
  const baseUrl = "https://ridger.ch";
  const contactHref = `${localePrefix}/contact/?service=${encodeURIComponent(basePath.replace("/services/", ""))}`;
  const canonicalUrl = `${baseUrl}/${currentLocale}${localizePath(
    basePath,
    currentLocale,
  )}/`;

  const rawTitle = (t("Hero.Title") as string) || "";
  const { title, subtitle } = splitTitle(rawTitle);
  const heroDescription = (t("Hero.Description") as string) || "";
  const cta = (t("Hero.CTA") as string) || (currentLocale === "fr" ? "Demander un entretien confidentiel" : "Request a confidential consultation");

  const example = namespace === "family-office-coordination" ? t("Example") as { Title: string; Steps: Pillar[] } : null;
  const intro = Array.isArray(t("Intro") as unknown)
    ? (t("Intro") as unknown as string[])
    : [];
  const pillars = Array.isArray(t("Pillars") as unknown)
    ? (t("Pillars") as unknown as Pillar[])
    : [];
  const perimeter = (t("Perimeter") as string) || "";
  // Optional hero image alt text; a missing key echoes back the key itself,
  // so fall back to a decorative (empty) alt in that case.
  const rawImageAlt = t("Hero.ImageAlt") as string;
  const imageAlt =
    typeof rawImageAlt === "string" && rawImageAlt !== "Hero.ImageAlt"
      ? rawImageAlt
      : "";
  const closingTitle = (t("Closing.Title") as string) || "";
  const closingBody = (t("Closing.Body") as string) || "";
  // Optional "related" note (e.g. a sister site). Missing keys echo back the
  // key itself, so only render when the value is a real URL.
  const relatedHref = t("Related.LinkHref") as string;
  const related =
    typeof relatedHref === "string" && /^https:\/\//.test(relatedHref)
      ? {
          title: t("Related.Title") as string,
          body: t("Related.Body") as string,
          label: t("Related.LinkLabel") as string,
          href: relatedHref,
        }
      : null;

  // Reference article for this service, if it exists in the active locale.
  const pillarSlug = servicePillarArticle[basePath];
  const pillarArticle =
    pillarSlug && isGenuineTranslation(currentLocale, pillarSlug)
      ? getArticle(currentLocale, pillarSlug)
      : undefined;
  const tShared = pillarArticle
    ? await getTranslations(currentLocale, "services")
    : null;
  const pillarLabelRaw = tShared?.("ServiceRelated.PillarLabel");
  const pillarLabel =
    typeof pillarLabelRaw === "string" &&
    pillarLabelRaw !== "ServiceRelated.PillarLabel"
      ? pillarLabelRaw
      : "";

  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": serviceEntityId,
    name: title || rawTitle,
    description: heroDescription,
    provider: { "@id": arkEntityIds.organization },
    areaServed: [
      { "@id": arkEntityIds.areaGeneva },
      { "@type": "Country", name: "Switzerland" },
    ],
    url: canonicalUrl,
  } as const;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: tNav("Home"),
        item: `${baseUrl}${localePrefix}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: (tNav("Services") as string) || "Services",
        item: `${baseUrl}${localePrefix}/services/`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: title || rawTitle,
        item: canonicalUrl,
      },
    ],
  } as const;

  return (
    <div>
      <StructuredData nonce={nonce} data={[breadcrumbJsonLd, serviceJsonLd]} />

      <section className="relative w-full bg-background px-5 py-12 sm:px-8 sm:py-16 lg:py-20">
        <div className="mx-auto grid w-full max-w-[1240px] gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.8fr)] lg:items-center">
          <div className="min-w-0 max-w-3xl">
            <nav aria-label={tNav("Breadcrumb")} className="mb-6">
              <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
                <li>
                  <Link href={`${localePrefix}/`} className="hover:underline">
                    {(tNav("Home") as string) || "Home"}
                  </Link>
                </li>
                <li className="flex items-center gap-1">
                  <span className="text-muted-foreground">/</span>
                  <Link
                    href={`${localePrefix}/services/`}
                    className="hover:underline"
                  >
                    {(tNav("Services") as string) || "Services"}
                  </Link>
                </li>
                <li aria-current="page" className="flex items-center gap-1">
                  <span aria-hidden>/</span> {title || rawTitle}
                </li>
              </ol>
            </nav>
            <h1 className="max-w-full text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-foreground hyphens-manual [overflow-wrap:break-word] sm:max-w-[16ch] sm:text-6xl">
              {tidyTitle(title || rawTitle)}
            </h1>
            {subtitle ? (
              <p className="mt-4 max-w-[40ch] text-xl font-medium leading-8 text-muted-foreground sm:text-2xl">
                {tidyTitle(subtitle)}
              </p>
            ) : null}
            <p className="mt-7 max-w-[58ch] text-base leading-8 text-muted-foreground sm:text-lg">
              {heroDescription}
            </p>
            <div className="mt-10">
              <Button asChild
                  size="lg"
                  className="btn-main-cta rounded-full bg-foreground px-6 text-base text-background transition-colors hover:text-white"
                >
                <TrackedLink
                cta={`service_hero_contact:${namespace}`}
                href={contactHref}
                locale={locale}
                prefetch={false}
              >
                  <span>{cta}</span>
                </TrackedLink>
              </Button>
              {/* Next step next to the first button (same facts as the contact FAQ). */}
              <p data-next-step="" className="mt-4 max-w-[52ch] text-sm leading-6 text-muted-foreground">
                {tHome("Hero.NextStep") as string}
              </p>
            </div>
          </div>
          {namespace === "consolidated-reporting" ? (
            <ReportPreview locale={currentLocale} />
          ) : example ? (
            <figure className="border-t-2 border-brand bg-surface-warm p-6 sm:p-8">
              <figcaption className="text-xl font-semibold">{example.Title}</figcaption>
              <ol className="mt-6 space-y-5 border-l border-border pl-5">
                {example.Steps.map((step) => (
                  <li key={step.Title} className="relative">
                    <span aria-hidden className="absolute -left-[25px] top-2 size-2 rounded-full bg-brand-hover" />
                    <p className="font-semibold">{step.Title}</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{step.Body}</p>
                  </li>
                ))}
              </ol>
            </figure>
          ) : (
            <div className="relative min-h-[320px] w-full overflow-hidden bg-muted/30 sm:min-h-[420px] lg:min-h-[520px]">
              <Image
                src={imageSrc}
                alt={imageAlt}
                className="object-cover"
                sizes="(min-width:1024px) 520px, 90vw"
                priority
                fetchPriority="high"
                quality={60}
                fill
              />
            </div>
          )}
        </div>
      </section>

      <section className="w-full px-5 py-12 sm:px-8 lg:py-16">
        <div className="mx-auto w-full max-w-[1240px]">
          {intro.length > 0 ? (
            <div className="mb-14 max-w-3xl space-y-6">
              {intro.map((paragraph, index) => (
                <p
                  key={index}
                  className="text-base leading-8 text-muted-foreground sm:text-lg"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          ) : null}

          {pillars.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {pillars.map((pillar, index) => (
                <div
                  key={index}
                  className="flex flex-col gap-2 border-t border-foreground/20 pt-5"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle
                      className="size-5 shrink-0 text-brand"
                      weight="fill"
                      aria-hidden="true"
                    />
                    <h2 className="text-lg font-semibold tracking-tight text-foreground">
                      {pillar.Title}
                    </h2>
                  </div>
                  <p className="text-sm leading-7 text-muted-foreground">
                    {pillar.Body}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          <ServiceTypicalSituations locale={currentLocale} ns={namespace} />

          {pillarArticle && pillarLabel ? (
            <aside className="mt-12 max-w-3xl border-t border-foreground/20 pt-5">
              <p className="text-[14px] font-medium text-brand-hover">
                {pillarLabel}
              </p>
              <h2 className="mt-2 text-lg font-semibold tracking-tight text-foreground">
                <Link
                  href={buildInternalUrl(
                    `/ressources/articles/${pillarArticle.slug}`,
                    currentLocale,
                  )}
                  prefetch={false}
                  className="underline-offset-4 hover:underline"
                >
                  {tidyTitle(pillarArticle.title)}
                </Link>
              </h2>
              {pillarArticle.description ? (
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  {pillarArticle.description}
                </p>
              ) : null}
            </aside>
          ) : null}

          {closingTitle || closingBody ? (
            <div className="mt-14 max-w-3xl space-y-4">
              {closingTitle ? (
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                  {tidyTitle(closingTitle)}
                </h2>
              ) : null}
              {closingBody ? (
                <p className="text-base leading-8 text-muted-foreground sm:text-lg">
                  {closingBody}
                </p>
              ) : null}
            </div>
          ) : null}

          {related ? (
            <aside className="mt-12 max-w-3xl border-t border-foreground/20 pt-5">
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                {related.title}
              </h2>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                {related.body}{" "}
                <a
                  href={related.href}
                  className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
                  target="_blank"
                  rel="noopener"
                >
                  {related.label}
                </a>
              </p>
            </aside>
          ) : null}

          {perimeter ? (
            <p className="mt-14 max-w-3xl border-t border-border/50 pt-8 text-sm leading-7 text-muted-foreground">
              {perimeter}
            </p>
          ) : null}

          <div className="mt-12">
            <Button asChild
                size="lg"
                className="btn-main-cta rounded-full bg-foreground px-6 text-base text-background transition-colors hover:text-white"
              >
              <TrackedLink
              cta={`service_bottom_contact:${namespace}`}
              href={contactHref}
              locale={locale}
              prefetch={false}
            >
                <span>{cta}</span>
              </TrackedLink>
            </Button>
          </div>
        </div>
      </section>

      <PageFaq locale={currentLocale} ns={namespace} nonce={nonce} />
    </div>
  );
};

export default ServiceDetail;
