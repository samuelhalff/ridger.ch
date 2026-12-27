import { ReportingGuide } from "@/src/components/platform/reporting-guide";
import PageFaq from "@/src/components/site/page-faq";
import { Metadata } from "next";
import Link from "next/link";
import { buildInternalUrl } from "@/src/lib/paths";
import { headers } from "next/headers";
import { generateMetadataForPage } from "@/src/lib/metadata";
import { getTranslations, getTranslationsRecord, type Locale } from "@/src/lib/i18n";
import DashboardMockup, {
  type PlatformStrings,
} from "@/src/components/platform/dashboard-mockup";

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;
  const { locale } = params;
  return await generateMetadataForPage(locale as Locale, "/platform");
}

export default async function PlatformPage(props: {
  params: Promise<{ locale: string }>;
}) {
  const params = await props.params;
  const locale = (params?.locale as Locale) || ("fr" as Locale);
  const t = await getTranslations(locale, "platform");
  const nonce = (await headers()).get("x-nonce") || undefined;
  const strings = getTranslationsRecord(locale, "platform") as unknown as PlatformStrings;
  const tApproach = await getTranslations(locale, "approach");
  const tHome = await getTranslations(locale, "home");

  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 sm:py-14">
      <header className="mx-auto mb-10 max-w-[1080px]">
        <p className="rule-label border-t-0 p-0 text-brand-hover">
          {t("hero.eyebrow") as string}
        </p>
        <h1 className="font-display mt-4 max-w-[20ch] text-3xl leading-tight text-foreground sm:text-4xl md:text-5xl">
          {t("hero.title") as string}
        </h1>
        <p className="mt-5 max-w-[62ch] text-base leading-8 text-muted-foreground sm:text-lg">
          {t("hero.intro") as string}
        </p>
        <p className="mt-4 text-xs uppercase tracking-[0.1em] text-muted-foreground">
          {t("hero.illustration") as string}
        </p>
      </header>

      <DashboardMockup strings={strings} />
      <ReportingGuide locale={locale} />
      {/* Next step right after the illustration: the page otherwise ended without a way to act. */}
      <div className="mx-auto mt-10 max-w-[1080px]" data-platform-cta="">
        <Link
          href={buildInternalUrl("/contact", locale)}
          className="btn-main-cta inline-flex min-h-11 items-center rounded-full bg-foreground px-6 text-base font-medium text-background transition-colors hover:text-white"
        >
          {tApproach("CTA") as string}
        </Link>
        <p data-next-step="" className="mt-4 max-w-[62ch] text-sm leading-6 text-muted-foreground">
          {tHome("Hero.NextStep") as string}
        </p>
      </div>
      <PageFaq locale={locale} ns="platform" nonce={nonce} />
    </div>
  );
}
