import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import type { BlogFaq } from "@/types/blog"

interface FaqAccordionProps {
  faqs: BlogFaq[]
  /** `false` renders the list only (the caller supplies its own heading and layout, as the PDP does). */
  withHeading?: boolean
  /** Open the first answer by default. */
  openFirst?: boolean
}

// FAQ accordion at the bottom of a post (06-BLOG-CMS-SPEC.md) — the same
// content also renders as FAQPage JSON-LD (see lib/seo/json-ld.ts).
export function FaqAccordion({ faqs, withHeading = true, openFirst = false }: FaqAccordionProps) {
  if (faqs.length === 0) return null

  return (
    <div className={withHeading ? "mt-12 border-t border-border pt-8" : undefined}>
      {withHeading && <h2 className="mb-4 font-heading text-4xl font-semibold sm:text-5xl">Frequently Asked Questions</h2>}
      <Accordion defaultValue={openFirst ? [faqs[0].id] : undefined}>
        {faqs.map((faq) => (
          <AccordionItem key={faq.id} value={faq.id}>
            <AccordionTrigger>{faq.question}</AccordionTrigger>
            <AccordionContent>{faq.answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
