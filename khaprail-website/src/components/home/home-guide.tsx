import { FaqAccordion } from "@/components/blog/faq-accordion"
import { CONTACT_LOCATIONS } from "@/lib/contact-info"
import {
  CHECKLIST,
  GUIDE_INTRO,
  GUIDE_TITLE,
  HOME_FAQS,
  SIZES,
  WHERE_WORKS,
} from "@/lib/home-guide-content"

interface GuideTable {
  heading: string
  intro?: string
  head: readonly string[]
  rows: readonly (readonly string[])[]
  note?: string
}

function GuideTableBlock({ t }: { t: GuideTable }) {
  return (
    <div>
      <h3 className="font-heading text-2xl font-semibold sm:text-3xl">{t.heading}</h3>
      {t.intro ? <p className="mt-2 text-muted-foreground">{t.intro}</p> : null}
      <div className="mt-5 overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[28rem] text-left text-base">
          <thead className="bg-muted">
            <tr>
              {t.head.map((c) => (
                <th key={c} scope="col" className="px-4 py-3 font-semibold">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((r) => (
              <tr key={r[0]} className="border-t border-border align-top">
                <th scope="row" className="w-2/5 px-4 py-3 font-medium">{r[0]}</th>
                <td className="px-4 py-3 text-muted-foreground">{r[1]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {t.note ? <p className="mt-3 text-muted-foreground">{t.note}</p> : null}
    </div>
  )
}

// Homepage buying guide: who we are, where each tile works, sizes, checklist,
// showrooms and FAQ. Copy is in src/lib/home-guide-content.ts (shared with the
// server-rendered HTML).
export function HomeGuide() {
  return (
    <section className="border-t border-border bg-background">
      <div className="mx-auto w-full max-w-5xl px-4 py-16 sm:px-6">
        <h2 className="font-heading text-4xl font-semibold sm:text-5xl">{GUIDE_TITLE}</h2>
        <p className="mt-4 max-w-3xl text-lg text-muted-foreground">{GUIDE_INTRO}</p>

        <div className="mt-12 flex flex-col gap-12">
          <GuideTableBlock t={WHERE_WORKS} />
          <GuideTableBlock t={SIZES} />

          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <h3 className="font-heading text-2xl font-semibold sm:text-3xl">{CHECKLIST.heading}</h3>
              <ol className="mt-5 flex list-decimal flex-col gap-3 pl-5 text-lg marker:font-semibold marker:text-primary">
                {CHECKLIST.items.map((i) => (
                  <li key={i} className="pl-1 text-muted-foreground">{i}</li>
                ))}
              </ol>
            </div>
            <div>
              <h3 className="font-heading text-2xl font-semibold sm:text-3xl">Our showrooms</h3>
              <ul className="mt-5 flex flex-col gap-4">
                {CONTACT_LOCATIONS.map((l) => (
                  <li key={l.label} className="rounded-xl border border-border p-5">
                    <p className="font-semibold">{l.label}</p>
                    <p className="mt-1 text-muted-foreground">{l.address}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <h3 className="mb-5 font-heading text-2xl font-semibold sm:text-3xl">Tiles in Pakistan: your questions answered</h3>
            <FaqAccordion
              faqs={HOME_FAQS.map((f, i) => ({ id: `home-faq-${i}`, question: f.q, answer: f.a, sort_order: i + 1 }))}
              withHeading={false}
              openFirst
            />
          </div>
        </div>
      </div>
    </section>
  )
}
