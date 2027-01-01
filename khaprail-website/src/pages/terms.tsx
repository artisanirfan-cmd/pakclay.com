import { Link } from "react-router-dom"
import { useDocumentHead } from "@/hooks/use-document-head"
import { TERMS_INTRO, TERMS_SECTIONS, TERMS_UPDATED } from "@/lib/terms-content"

// /terms - Terms of Use. Copy lives in src/lib/terms-content.ts so the
// server-rendered HTML says the same thing.
export function Terms() {
  useDocumentHead({
    title: "Terms of Use",
    description:
      "The terms for using pakclay.com, the website of Pak Clay, a clay and terracotta tile manufacturer in Lahore: samples, quotes, product details and content.",
    path: "/terms",
  })
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link to="/" className="hover:text-primary">Home</Link> / Terms of use
      </nav>
      <h1 className="mt-4 font-heading text-5xl font-semibold sm:text-6xl">Terms of Use</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated {TERMS_UPDATED}</p>
      <p className="mt-6 text-lg text-muted-foreground">{TERMS_INTRO}</p>
      <div className="mt-10 flex flex-col gap-8">
        {TERMS_SECTIONS.map((s) => (
          <section key={s.title}>
            <h2 className="font-heading text-2xl font-semibold">{s.title}</h2>
            {s.body.map((p) => (
              <p key={p} className="mt-3 text-lg text-muted-foreground">{p}</p>
            ))}
          </section>
        ))}
      </div>
    </main>
  )
}
