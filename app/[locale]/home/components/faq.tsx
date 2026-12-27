import { getTranslations, getCurrentLocale, type Locale } from "@/src/lib/i18n";
import { tidyTitle } from "@/src/lib/typography";
import SectionHeading from "@/src/components/site/section-heading";
import { FaqList } from "@/src/components/site/page-faq";

// Questions 1..5 (6..10 are shown on /services). Question 4 is answered under
// the hero, so it is not listed again here; it stays in the page's FAQPage JSON-LD.
const faq = [1, 2, 3, 5].map((i) => ({
  questionKey: `Question${i}`,
  answerKey: `Answer${i}`,
}));

export default async function FAQ() {
  const locale: Locale = await getCurrentLocale();
  const t = await getTranslations(locale, "faq");
  const title = (t("Title") as string) || "FAQ";
  const subtitle = (t("Subtitle") as string) || "";

  const items = faq
    .map(({ questionKey, answerKey }) => {
      const q = t(questionKey) as string;
      const a = t(answerKey) as string;
      return { questionKey, answerKey, q, a };
    })
    .filter(({ questionKey, answerKey, q, a }) => {
      const isMissingQ = !q || q === questionKey;
      const isMissingA = !a || a === answerKey;
      return !(isMissingQ || isMissingA);
    });

  return (
    <div id="faq" className="d-frame d-block">
      <div className="d-split">
        <SectionHeading title={tidyTitle(title)} description={subtitle} />
        <FaqList entries={items.map(({ q, a }) => ({ question: q, answer: a }))} />
      </div>
    </div>
  );
}
