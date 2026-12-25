import SectionHeading from "@/src/components/site/section-heading";
import StructuredData from "@/src/components/seo/StructuredData";
import { getPageFaq } from "@/src/lib/page-faq";
import { buildFAQPage, type FAQEntry } from "@/src/lib/structuredData";
import { tidyTitle } from "@/src/lib/typography";

/**
 * Visible FAQ of a page and its FAQPage JSON-LD, built from the same
 * entries (src/lib/page-faq.ts). Renders nothing when the page has no FAQ.
 */
export default function PageFaq({ locale, ns, at, nonce }: { locale: string; ns: string; at?: string; nonce?: string }) {
  const faq = getPageFaq(locale, ns, at);
  if (!faq) return null;
  return <FaqSection inset={["contact", "approach", "platform"].includes(ns)} title={faq.title} entries={faq.entries} nonce={nonce} />;
}

/**
 * Editorial accordion (DESIGN.md): native details/summary, full-width rows,
 * fine rule, +/- sign, summary at least 56 px tall, works without JS.
 */
export function FaqList({ entries }: { entries: FAQEntry[] }) {
  return (
    <div className="faq-list">
      {entries.map(({ question, answer }) => (
        <details key={question} className="faq-row group">
          <summary className="faq-summary">
            <h3 className="faq-q d-h3 text-[1.125rem] sm:text-[1.25rem] text-foreground transition-colors">{question}</h3>
            <span aria-hidden="true" className="faq-sign text-foreground" />
          </summary>
          <div className="faq-a text-[16px]">{answer}</div>
        </details>
      ))}
    </div>
  );
}

/** The visible questions and the FAQPage JSON-LD, from the same entries. */
export function FaqSection({ title, description, entries, nonce, inset }: { inset?: boolean; title: string; description?: string; entries: FAQEntry[]; nonce?: string }) {
  if (!entries.length) return null;
  return (
    <section id="faq" className={`mx-auto w-full max-w-[1240px] d-block ${inset ? "" : "px-5 sm:px-8"}`}>
      <StructuredData nonce={nonce} data={buildFAQPage(entries)} />
      <div className="d-split">
        <SectionHeading eyebrow="FAQ" title={tidyTitle(title)} description={description} />
        <FaqList entries={entries} />
      </div>
    </section>
  );
}
