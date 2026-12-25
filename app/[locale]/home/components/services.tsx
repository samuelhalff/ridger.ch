import services from "@/app/[locale]/home/components/services-items";
import Link from "next/link";
import { buildInternalUrl } from "@/src/lib/paths";
import { getTranslations, type Locale } from "@/src/lib/i18n";
import { tidyTitle } from "@/src/lib/typography";
import SectionHeading from "@/src/components/site/section-heading";
import { ArrowUpRight as ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";

interface ServicesProps {
  showSubtitle?: boolean;
  showHeading?: boolean; // controls rendering of the internal heading block
  locale?: string;
  /** Also list the extended services (services hub); the home bento keeps the core services. */
  includeExtended?: boolean;
}

const Services = async ({
  showSubtitle = false,
  showHeading = true,
  locale,
  includeExtended = false,
}: ServicesProps) => {
  const currentLocale = (locale || "fr") as Locale;
  const tHome = await getTranslations(currentLocale, "home");
  const tItems = await getTranslations(currentLocale, "servicesItems");
  const tNav = await getTranslations(currentLocale, "navbar");
  // Without the section heading (services hub, right under the h1) cards are h2.
  const CardHeading = showHeading ? "h3" : "h2";
  const coreServices = services.filter((service) => !service.extended);
  const extendedServices = includeExtended
    ? services.filter((service) => service.extended)
    : [];
  // DESIGN.md: services are lines of the statement (ruled rows), not cards.
  const renderRow = (service: (typeof services)[number]) => {
    const headingId = `service-card-${service.titleKey.replace(/\./g, "-")}`;
    const serviceHref = buildInternalUrl(service.href, currentLocale);
    const description = tItems(service.descriptionKey) as string;
    return (
      <li key={service.titleKey}>
        <Link
          href={serviceHref}
          prefetch={false}
          locale={locale}
          data-service-card
          aria-labelledby={headingId}
          className="group grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-2 px-1 py-6 transition-colors hover:bg-[oklch(var(--surface-warm))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)_auto] md:items-baseline md:px-3"
        >
          <CardHeading id={headingId} className="d-h3 text-foreground">
            {tItems(service.titleKey)}
          </CardHeading>
          <p className="col-span-1 row-start-2 max-w-[60ch] text-[15.5px] leading-[1.6] text-muted-foreground md:col-start-2 md:row-start-1">
            {description}
          </p>
          <ArrowUpRightIcon aria-hidden="true" className="col-start-2 row-start-1 size-5 text-brand-hover transition-transform group-hover:translate-x-0.5 md:col-start-3" />
        </Link>
      </li>
    );
  };

  return (
    <section id="services" className={showHeading ? "w-full px-5 d-block sm:px-8" : "w-full pb-10"}>
      <div className="mx-auto w-full max-w-[1240px]">
        {showHeading && (
          <div className="grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.7fr)] md:items-end">
            <SectionHeading
              title={tidyTitle(tHome("Services.Title") as string)}
              titleClassName="max-w-[20ch]"
            />
            {showSubtitle ? (
              <p className="max-w-[42ch] text-[15.5px] leading-7 text-muted-foreground">
                {tHome("Services.Subtitle")}
              </p>
            ) : null}
          </div>
        )}
        <ul className={`ledger ${showHeading ? "mt-10 sm:mt-14" : "mt-10"}`}>
          {coreServices.map((service) => renderRow(service))}
          {extendedServices.map((service) => renderRow(service))}
        </ul>
        {showHeading ? (
          <p className="mt-8">
            <Link
              href={buildInternalUrl("/services", currentLocale)}
              className="d-link inline-flex items-center gap-1.5 text-[15px] font-medium text-foreground"
            >
              {tNav("AllServices") as string}
              <ArrowUpRightIcon aria-hidden="true" className="size-4" />
            </Link>
          </p>
        ) : null}
      </div>
    </section>
  );
};

export default Services;
