import FooterGroup from "./footer-group";
import { Separator } from "@/src/components/ui/separator";
import { WhatsAppIcon } from "@/src/components/icons/WhatsAppIcon";
import Link from "next/link";
import ContactChannelLink from "@/src/components/ui/contact-channel-link";
import Image from "next/image";
import CookieSettingsLink from "@/src/components/CookieSettingsLink";
import { getTranslations, type Locale } from "@/src/lib/i18n";
import { buildInternalUrl } from "@/src/lib/paths";
import { WHATSAPP_URL } from "@/src/lib/whatsapp";
import locationCities from "@/src/lib/locations.json";

// Replace '#' with real or placeholder URLs for SEO. Update as needed.
const footerSections = [
  {
    titleKey: "Services.Title",
    links: [
      {
        titleKey: "ConsolidatedReporting.Title",
        href: "/services/consolidated-reporting/",
        ns: "servicesItems",
      },
      {
        titleKey: "InvestmentOversight.Title",
        href: "/services/investment-oversight/",
        ns: "servicesItems",
      },
      {
        titleKey: "FamilyOfficeCoordination.Title",
        href: "/services/family-office-coordination/",
        ns: "servicesItems",
      },
      {
        titleKey: "GovernanceSuccession.Title",
        href: "/services/governance-succession/",
        ns: "servicesItems",
      },
      {
        titleKey: "TaxAdministration.Title",
        href: "/services/tax-administration/",
        ns: "servicesItems",
      },
      {
        titleKey: "DigitalVault.Title",
        href: "/services/digital-vault/",
        ns: "servicesItems",
      },
      {
        titleKey: "RealEstateTransactions.Title",
        href: "/services/real-estate-transactions/",
        ns: "servicesItems",
      },
      {
        titleKey: "PropertyManagement.Title",
        href: "/services/property-management/",
        ns: "servicesItems",
      },
      {
        titleKey: "HouseholdStaff.Title",
        href: "/services/household-staff/",
        ns: "servicesItems",
      },
      {
        titleKey: "RelocationResidence.Title",
        href: "/services/relocation-residence/",
        ns: "servicesItems",
      },
      {
        titleKey: "DomiciliationMail.Title",
        href: "/services/domiciliation-mail/",
        ns: "servicesItems",
      },
    ],
  },
  {
    titleKey: "Company.Title",
    links: [
      { titleKey: "Approach", href: "/approach/", ns: "navbar" },
      { titleKey: "Profile", href: "/ai-profile/", ns: "navbar" },
      { titleKey: "Advisers", href: "/advisers/", ns: "footer" },
      { titleKey: "Contact", href: "/contact/", ns: "navbar" },
    ],
  },
  {
    titleKey: "Resources.Title",
    links: [
      { titleKey: "Ressources", href: "/ressources/", ns: "navbar" },
      {
        titleKey: "Social.LinkedIn",
        href: "https://www.linkedin.com/company/ridger-mfo/",
        ns: "footer",
      },
    ],
  },
  {
    titleKey: "Legal.Title",
    links: [
      { titleKey: "Legal.Terms", href: "/legal/terms/", ns: "footer" },
      { titleKey: "Legal.Privacy", href: "/legal/privacy/", ns: "footer" },
      { titleKey: "Legal.Cookies", href: "/legal/cookies/", ns: "footer" },
      { titleKey: "Legal.Settings", href: "#cookie-settings", ns: "footer" },
    ],
  },
];

const Footer = async ({ locale }: { locale?: string }) => {
  const currentLocale = (locale as Locale) || ("fr" as Locale);
  const localePrefix = `/${currentLocale}`;
  const tFooter = await getTranslations(currentLocale, "footer");
  const tNavbar = await getTranslations(currentLocale, "navbar");
  const tItems = await getTranslations(currentLocale, "servicesItems");
  const tContact = await getTranslations(currentLocale, "contact");
  const tLocations = await getTranslations(currentLocale, "locations");
  return (
    <footer
      className="d-paper2 border-t border-foreground/15 text-foreground"
      role="contentinfo"
    >
      <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-start gap-x-6 gap-y-1 px-5 py-8 sm:grid-cols-2 sm:gap-y-8 sm:px-8 lg:grid-cols-[1.3fr_2fr_repeat(3,1fr)]">
        <Link
          href={`${localePrefix}/`}
          aria-label={tNavbar("Home")}
          locale={locale}
          prefetch={false}
          className="mb-4 sm:col-span-2 lg:col-span-full lg:mb-0"
        >
          <span className="block">
            <Image
              className="hidden dark:block"
              src="/assets/ridger--light.svg"
              width={100}
              height={40}
              alt="Logo Ridger"
              sizes="(max-width: 768px) 88px, 100px"
              loading="lazy"
              decoding="async"
            />
            <Image
              className="dark:hidden"
              src="/assets/ridger--color.svg"
              width={100}
              height={40}
              alt="Logo Ridger"
              sizes="(max-width: 768px) 88px, 100px"
              loading="lazy"
              decoding="async"
            />
          </span>
        </Link>

        <div
          className="space-y-3 border-t-2 border-brand pt-4 text-[15px] mb-4 sm:col-span-2 lg:col-span-1 lg:mb-0"
          itemScope
          itemType="https://schema.org/PostalAddress"
        >
          <p className="d-h3">Ridger</p>
          <p>
            <span itemProp="streetAddress">26 Boulevard Georges Favon</span>
            <br />
            <span itemProp="postalCode">1204</span>{" "}
            <span itemProp="addressLocality">Genève</span>,{" "}
            <span itemProp="addressCountry">CH</span>
          </p>
          <p>
            <ContactChannelLink
              channel="email"
              placement="footer"
              href="mailto:contact@ridger.ch"
              className="text-brand-hover underline decoration-brand/50 underline-offset-4 hover:decoration-2 dark:text-brand"
              itemProp="email"
            >
              contact@ridger.ch
            </ContactChannelLink>
          </p>
          <p>
            <ContactChannelLink
              channel="phone"
              placement="footer"
              href="tel:+41225125050"
              className="text-brand-hover underline decoration-brand/50 underline-offset-4 hover:decoration-2 dark:text-brand"
              itemProp="telephone"
              aria-label={`${tContact("CallLabel")} +41 22 512 50 50`}
            >
              +41 22 512 50 50
            </ContactChannelLink>
          </p>
          <p>
            <ContactChannelLink
              channel="whatsapp"
              placement="footer"
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-brand-hover underline decoration-brand/50 underline-offset-4 hover:decoration-2 dark:text-brand"
              aria-label={tContact("WhatsApp.Open") as string}
            >
              <WhatsAppIcon className="size-4 text-[#1f9d55]" />
              <span>{tContact("WhatsApp.Badge") as string}</span>
            </ContactChannelLink>
          </p>
          <p>
            <a
              href="https://www.google.com/maps/search/?api=1&query=26+Boulevard+Georges-Favon%2C+1204+Gen%C3%A8ve%2C+Suisse"
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-hover underline decoration-brand/50 underline-offset-4 hover:decoration-2 dark:text-brand"
            >
              Google Maps
            </a>
          </p>
        </div>

        {footerSections.map(({ titleKey, links }) => (
          <FooterGroup key={titleKey} title={tFooter(titleKey)}>
            <ul className="my-3 space-y-3">
              {links.map(({ titleKey, href, ns }) => (
                <li key={titleKey}>
                  {href.startsWith("http") ? (
                    <a
                      href={href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {ns === "servicesItems"
                        ? tItems(titleKey)
                        : ns === "navbar"
                          ? tNavbar(titleKey)
                          : tFooter(titleKey)}
                    </a>
                  ) : href === "#cookie-settings" ? (
                    <CookieSettingsLink className="text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                      {tFooter(titleKey)}
                    </CookieSettingsLink>
                  ) : (
                    <Link
                      href={buildInternalUrl(href, currentLocale)}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                      locale={locale}
                      prefetch={false}
                    >
                      {ns === "servicesItems"
                        ? tItems(titleKey)
                        : ns === "navbar"
                          ? tNavbar(titleKey)
                          : tFooter(titleKey)}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </FooterGroup>
        ))}
      </div>
      <nav
        aria-label={tLocations("Common.HubLabel") as string}
        className="mx-auto max-w-[1240px] px-5 pb-10 text-sm text-muted-foreground sm:px-8"
      >
        <span className="font-semibold text-foreground">
          {tLocations("Common.HubLabel") as string}
        </span>
        <span aria-hidden="true"> · </span>
        {locationCities.map((city, index) => (
          <span key={city}>
            {index > 0 ? <span aria-hidden="true"> · </span> : null}
            <Link
              href={buildInternalUrl(`/family-office/${city}`, currentLocale)}
              className="transition-colors hover:text-foreground"
              locale={locale}
              prefetch={false}
            >
              {tLocations(`Cities.${city}.Name`) as string}
            </Link>
          </span>
        ))}
      </nav>
      <Separator />
      <div className="mx-auto flex max-w-[1240px] flex-col-reverse items-center justify-between gap-x-2 gap-y-5 px-5 py-8 sm:flex-row sm:px-8">
        <span className="w-full text-center text-sm text-muted-foreground xs:text-start">
          {tFooter("Ridger")} - {tFooter("Copyright")} -{" "}
          <span suppressHydrationWarning>{new Date().getFullYear()}</span>{" "}
          <br />
          <span className="text-xs">
            {tFooter("ArkAffiliationPrefix")}{" "}
            <a
              href="https://ark-fid.ch"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground hover:underline"
            >
              Ark Fiduciaire SA
            </a>
            , Genève
          </span>
          <br />
          <span className="text-xs">
            {tFooter("SoFitAffiliationPrefix")}{" "}
            <a
              href="https://so-fit.ch"
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="hover:text-foreground hover:underline"
            >
              SO-FIT
            </a>
          </span>
          <br />
          <a
            href={`https://houle.ai/${currentLocale}/`}
            className="mt-2 inline-flex items-center gap-1.5 text-xs hover:text-foreground"
          >
            <span>{tFooter("MadeBy")}</span>
            <Image
              className="h-3.5 w-auto dark:hidden"
              src="/assets/houle-logo.svg"
              width={60}
              height={14}
              alt="houle.ai"
              loading="lazy"
              decoding="async"
            />
            <Image
              className="hidden h-3.5 w-auto dark:block"
              src="/assets/houle-logo-dark.svg"
              width={60}
              height={14}
              alt="houle.ai"
              loading="lazy"
              decoding="async"
            />
          </a>
        </span>
      </div>
    </footer>
  );
};

export default Footer;
