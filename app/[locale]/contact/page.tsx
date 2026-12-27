import { buildContactFormStrings } from "@/src/lib/contactFormStrings";
import PageFaq from "@/src/components/site/page-faq";
import { Metadata } from "next";
import dynamic from "next/dynamic";
import { generateMetadataForPage } from "@/src/lib/metadata";
import { RIDGER_MAP_ADDRESS } from "@/src/components/ui/GoogleMap";
import { CalendarIcon } from "@/src/components/icons/CalendarIcon";
import { PhoneIcon } from "@/src/components/icons/PhoneIcon";
import { WhatsAppIcon } from "@/src/components/icons/WhatsAppIcon";
import { getTranslations, type Locale } from "@/src/lib/i18n";
import {
  WHATSAPP_BADGE_FALLBACK,
  WHATSAPP_NUMBER,
  WHATSAPP_URL,
} from "@/src/lib/whatsapp";
import { headers } from "next/headers";
import PageHero from "@/src/components/site/page-hero";
import Reveal from "@/src/components/motion/reveal";
import services from "@/app/[locale]/home/components/services-items";
import { ActionCard } from "@/src/components/ui/surface";

const BOOKING_URL =
  "https://outlook.office.com/bookwithme/user/a21b46e2d9a540cca4c290a48c40119e@ridger.ch/meetingtype/GHNs6ESvEUWN2gUat7rePg2?anonymous&ismsaljsauthenabled&ep=mlink";

const ContactForm = dynamic(() => import("@/src/components/ui/contact-form"), {
  loading: () => (
    <div className="mx-auto w-full max-w-3xl">
      <div className="animate-pulse rounded-2xl bg-muted/30 p-6 sm:p-8">
        <div className="h-6 w-48 rounded bg-foreground/10" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="h-12 rounded bg-foreground/5" />
          <div className="h-12 rounded bg-foreground/5" />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="h-12 rounded bg-foreground/5" />
          <div className="h-12 rounded bg-foreground/5" />
        </div>
        <div className="mt-4 h-28 rounded bg-foreground/5" />
        <div className="mt-6 h-11 w-40 rounded-full bg-foreground/10" />
      </div>
    </div>
  ),
});

export async function generateMetadata(
  props: {
    params: Promise<{ locale: string }>;
  }
): Promise<Metadata> {
  const params = await props.params;

  const {
    locale
  } = params;

  return await generateMetadataForPage(locale as Locale, "/contact");
}

export default async function ContactPage(
  props: {
    params: Promise<{ locale: string }>;
    searchParams: Promise<{ service?: string | string[] }>;
  }
) {
  const params = await props.params;
  const locale = (params?.locale as Locale) || ("fr" as Locale);
  const t = await getTranslations(locale, "contact");
  const tNav = await getTranslations(locale, "navbar");
  const tFaq = await getTranslations(locale, "faq");
  const formStrings = await buildContactFormStrings(locale);
  const tServices = await getTranslations(locale, "servicesItems");
  const requestedService = (await props.searchParams).service;
  const initialServiceInterest = typeof requestedService === "string" &&
    services.some((service) => service.href === `/services/${requestedService}`)
    ? requestedService
    : "";
  const nonce = (await headers()).get("x-nonce") || undefined;
  const baseUrl = "https://ridger.ch";
  const localePrefix = params?.locale ? `/${params.locale}` : "/fr";
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: (tNav("Home") as string) || "Home",
        item: `${baseUrl}${localePrefix}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: t("Title"),
        item: `${baseUrl}${localePrefix}/contact/`,
      },
    ],
  } as const;

  const strings = {
    ...formStrings,
    bookingDescription:
      (t("BookingDescription") as string) ||
      "Best for a planned discussion with our team.",
    orContactUs: (t("OrContactUs") as string) || "or contact us",
    bookingButton: (t("BookingButton") as string) || "Book a call",
    callLabel: (t("CallLabel") as string) || "Call us",
    callDescription:
      (t("CallDescription") as string) || "Speak directly with our team.",
    labels: {
      ...formStrings.labels,
      aumBand: (t("Form.AumBand") as string) || "Patrimoine sous surveillance",
      horizon: (t("Form.Horizon") as string) || "Horizon",
      serviceInterest:
        (t("Form.ServiceInterest") as string) || "Service d'intérêt",
    },
    placeholders: {
      ...formStrings.placeholders,
      select:
        (t("Form.Placeholders.Select") as string) ||
        (locale === "fr" ? "Sélectionner" : "Select"),
    },
    serviceInterests: services.map((service) => ({
      label: tServices(service.titleKey) as string,
      value: service.href.replace("/services/", ""),
    })),
    aumBands: (t("Form.AumBands") as unknown as Array<{
      label: string;
      value: string;
    }>) || [],
    horizons: (t("Form.Horizons") as unknown as Array<{
      label: string;
      value: string;
    }>) || [],
  } as const;
  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 py-8 sm:px-8 sm:py-10">
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <nav aria-label={tNav("Breadcrumb")} className="mb-3 px-0">
        <ol className="flex items-center gap-1 text-sm text-muted-foreground">
          <li>
            <a href={`${localePrefix}/`} className="hover:underline">
              {(tNav("Home") as string) || "Home"}
            </a>
          </li>
          <li className="flex items-center gap-1">
            <span className="text-muted-foreground">/</span>
            <span aria-current="page" className="font-medium text-foreground">
              {strings.title}
            </span>
          </li>
        </ol>
      </nav>
      <Reveal className="mb-4 sm:mb-8">
        <PageHero
          eyebrow={(tNav("Contact") as string) || strings.title}
          title={strings.title}
          className="pb-0 pt-8 sm:pb-0 sm:pt-10"
        />
        {strings.subtitle ? (
          <p
            data-contact-response-note
            className="mt-6 max-w-[58ch] text-base leading-8 text-muted-foreground sm:text-lg"
          >
            {strings.subtitle}
          </p>
        ) : null}
        <a href="#contact-form-section" className="mt-3 inline-flex min-h-11 items-center font-medium underline underline-offset-4 lg:hidden">
          {strings.orContactUs} ↓
        </a>
      </Reveal>
      {/* Mobile: direct channels (booking, WhatsApp, phone) come before the form; desktop: right column. */}
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-start lg:grid-rows-[auto_1fr]">
        <Reveal className="lg:col-start-2 lg:row-start-1" delay={0.1}>
          <div className="grid gap-3 [&_[data-surface]]:p-3 lg:[&_[data-surface]]:p-5" data-contact-channels="">
            <ActionCard
              href={BOOKING_URL}
              external
              channel="booking"
              placement="contact_page"
              variant="contrast"
              icon={<CalendarIcon className="size-5" />}
              title={strings.bookingButton}
              description={strings.bookingDescription}
            />
            <ActionCard
              href={WHATSAPP_URL}
              external
              channel="whatsapp"
              placement="contact_page"
              variant="whatsapp"
              icon={<WhatsAppIcon className="size-5" />}
              title={(t("WhatsApp.Badge") as string) || WHATSAPP_BADGE_FALLBACK}
              description={WHATSAPP_NUMBER}
              className="focus-visible:ring-[#25D366]/40"
            />
            <ActionCard
              variant="plain"
              icon={<PhoneIcon className="size-5" />}
              title={strings.callLabel}
              channel="phone"
              placement="contact_page"
              href="tel:+41225125050"
              ariaLabel={`${strings.callLabel} +41 22 512 50 50`}
              description="+41 22 512 50 50"
            />
          </div>
          {/* Fees, suitability and first meeting, verbatim from the FAQ. */}
          <dl data-decision-facts="" className="mt-4 divide-y divide-border text-sm leading-6">
            {["6", "4", "8"].map((id) => (
              <div key={id} className="py-3">
                <dt className="font-medium">{tFaq(`Question${id}`)}</dt>
                <dd className="mt-2 text-muted-foreground">{tFaq(`Answer${id}`)}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        <div id="contact-form-section" className="min-w-0 scroll-mt-28 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <ContactForm
            key={initialServiceInterest}
            initialServiceInterest={initialServiceInterest}
            showTitle={true}
            showSubtitle={false}
            strings={{
              ...strings,
              title: strings.orContactUs,
            }}
            locale={locale}
            cardClassName="rounded-[24px] bg-card shadow-sm"
          />
        </div>

        <div className="space-y-3 lg:col-start-2 lg:row-start-2">
          <p className="text-sm leading-6">{tFaq("Answer10")}</p>
          <address data-contact-address="" className="rounded-[22px] bg-surface-warm p-5 text-sm not-italic leading-6 text-foreground">
            <span className="font-semibold">Ridger</span>
            <br />
            {RIDGER_MAP_ADDRESS}
            <br />
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(RIDGER_MAP_ADDRESS)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-brand-hover"
            >
              {t("MapOpenExternal") as string}
            </a>
          </address>
        </div>
      </section>
      <PageFaq locale={locale} ns="contact" nonce={nonce} />
    </div>
  );
}
