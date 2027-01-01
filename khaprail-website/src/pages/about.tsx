import { useDocumentHead } from "@/hooks/use-document-head"
import { Link } from "react-router-dom"
import { CtaBanner } from "@/components/shared/cta-banner"

// /about — About Us. Built from the client's Jan 2027 brief (structure borrowed from
// the "why choose us" layouts the client sent). Only states facts the client has
// confirmed: direct manufacturer, clay/terracotta tiles, Lahore, Est. 1982,
// customisable colour/design. No warranty, lab figures or sustainability claims
// until the client confirms them (see 00-PROGRESS.md batch 63).
const REASONS = [
  {
    title: "Direct from the factory",
    body: "Pak Clay is a tile manufacturer. You buy from the people who make the tile, with no middleman between you and the factory.",
  },
  {
    title: "Custom craftsmanship",
    body: "Need a particular colour, design or finish? We can make tiles to your requirement, in any colour and any design.",
  },
  {
    title: "Made from natural clay",
    body: "Our tiles are fired from local clay, so each one carries the natural warmth and character of the material.",
  },
  {
    title: "Authentic heritage",
    body: "We have been making clay tiles in Lahore since 1982, and the craft behind every tile is the same one the workshop was built on.",
  },
  {
    title: "One manufacturer, a full range",
    body: "Brick, kitchen, bathroom, stone, clay and industrial tiles, plus roof tiles, jali screens and terracotta, from a single source.",
  },
  {
    title: "Personal service",
    body: "Message us on WhatsApp for samples, prices and advice. You deal with the manufacturer directly.",
  },
]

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
        <p className="text-lg text-muted-foreground">
          Pak Clay is a clay and terracotta tile manufacturer based in Lahore, making tiles since 1982. We make
          artisan and terracotta tiles for floors, walls, roofs and outdoor spaces, and every order comes straight
          from our factory.
        </p>
        <p className="text-lg text-muted-foreground">
          Because we make the tile ourselves, you can ask for any colour and any design, and we will make it for
          you.{" "}
          <Link to="/categories" className="text-primary underline-offset-4 hover:underline">
            Browse our categories
          </Link>{" "}
          or message us on WhatsApp for a sample.
        </p>
      </section>

      <section className="border-t border-border bg-muted">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-center font-heading text-4xl font-semibold">Why Choose Pak Clay</h2>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {REASONS.map((r) => (
              <li key={r.title} className="rounded-xl border border-border bg-background p-6">
                <h3 className="text-xl font-semibold">{r.title}</h3>
                <p className="mt-2 text-muted-foreground">{r.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBanner />
    </main>
  )
}
