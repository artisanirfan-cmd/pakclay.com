import { useDocumentHead } from "@/hooks/use-document-head"
import { Link } from "react-router-dom"
import { CtaBanner } from "@/components/shared/cta-banner"
import { BRAND_INTRO, OUR_VALUES, RANGES, WHY_PAK_CLAY, type Reason } from "@/lib/about-content"

// /about — About Us. Copy lives in src/lib/about-content.ts so the
// server-rendered HTML says the same thing. Client-confirmed facts only.
function ReasonGrid({ items, cols }: { items: Reason[]; cols: string }) {
  return (
    <ul className={`mt-10 grid gap-6 sm:grid-cols-2 ${cols}`}>
      {items.map((r) => (
        <li key={r.title} className="rounded-xl border border-border bg-background p-6">
          <h3 className="text-xl font-semibold">{r.title}</h3>
          <p className="mt-2 text-muted-foreground">{r.body}</p>
        </li>
      ))}
    </ul>
  )
}

export function About() {
  useDocumentHead({
    title: "About Pak Clay — Clay & Terracotta Tile Manufacturer in Lahore",
    description:
      "Pak Clay is a direct clay and terracotta tile manufacturer in Lahore, making tiles since 1982. Buy from the factory and customise any colour or design.",
    path: "/about",
  })
  return (
    <main className="flex-1">
      <section className="border-b border-border bg-muted">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-4 px-4 py-20 text-center sm:px-6">
          <span className="rounded-full bg-badge-accent px-4 py-1 text-sm font-medium text-badge-accent-foreground">
            Est. 1982 · Lahore, Pakistan
          </span>
          <h1 className="font-heading text-5xl font-semibold sm:text-6xl">About Pak Clay</h1>
          <p className="text-lg text-muted-foreground">Clay tile manufacturers. Buy direct from the factory.</p>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-16 sm:px-6">
        <h2 className="font-heading text-4xl font-semibold">Our Story</h2>
        <p className="text-lg text-muted-foreground">{BRAND_INTRO}</p>
        <p className="text-lg text-muted-foreground">
          We make artisan and terracotta tiles for floors, walls, roofs and outdoor spaces. Because the factory is
          ours, a sample, a custom colour or a bulk order all go through the same people.{" "}
          <Link to="/categories" className="text-primary underline-offset-4 hover:underline">
            Browse our categories
          </Link>{" "}
          or message us on WhatsApp.
        </p>
      </section>

      <section className="border-t border-border bg-muted">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-center font-heading text-4xl font-semibold">Why Choose Pak Clay</h2>
          <ReasonGrid items={WHY_PAK_CLAY} cols="lg:grid-cols-4" />
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-center font-heading text-4xl font-semibold">What We Stand For</h2>
        <ReasonGrid items={OUR_VALUES} cols="lg:grid-cols-4" />
      </section>

      <section className="border-t border-border bg-muted">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-center font-heading text-4xl font-semibold">What We Make</h2>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {RANGES.map((r) => (
              <li key={r.slug}>
                <Link
                  to={`/categories/${r.slug}`}
                  className="block h-full rounded-xl border border-border bg-background p-6 transition-colors hover:border-primary"
                >
                  <h3 className="text-xl font-semibold">{r.name}</h3>
                  <p className="mt-2 text-muted-foreground">{r.blurb}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBanner />
    </main>
  )
}
