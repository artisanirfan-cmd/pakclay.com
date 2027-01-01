import { Link } from "react-router-dom"
import { ArrowRight, BadgeCheck, Hammer, Leaf, MessageCircle, Palette, Sparkles } from "lucide-react"
import { useDocumentHead } from "@/hooks/use-document-head"
import { Button } from "@/components/ui/button"
import { CtaBanner } from "@/components/shared/cta-banner"
import { buildWhatsAppUrl } from "@/lib/whatsapp"
import {
  BRAND_INTRO,
  DIFFERENCE,
  HOW_IT_WORKS,
  OUR_VALUES,
  RANGES,
  type Reason,
} from "@/lib/about-content"
import {
  HERO_IMAGE_JPG,
  HERO_IMAGE_WEBP_SRCSET,
  HERO_IMAGE_WIDTH,
  HERO_IMAGE_HEIGHT,
} from "@/lib/hero-image"
import {
  HERITAGE_IMAGE_JPG,
  HERITAGE_IMAGE_WEBP_SRCSET,
  HERITAGE_IMAGE_WIDTH,
  HERITAGE_IMAGE_HEIGHT,
} from "@/lib/heritage-image"

// /about - About Us. Structure follows the two references the client chose:
// Ludowici's "difference" page (story, then reasons) and Esraa Badawy's
// (welcome, story, four values, make-to-order). Copy lives in
// src/lib/about-content.ts so the server-rendered HTML says the same thing.
// Only client-stated facts; see the PENDING note on DIFFERENCE there.

const VALUE_ICONS = [BadgeCheck, Leaf, Hammer, Palette]

function SectionHead({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="font-heading text-4xl font-semibold sm:text-5xl">{title}</h2>
      {intro ? <p className="mt-4 text-lg text-muted-foreground">{intro}</p> : null}
    </div>
  )
}

function Step({ n, item }: { n: number; item: Reason }) {
  return (
    <li className="flex flex-col gap-3">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground">
        {n}
      </span>
      <h3 className="text-xl font-semibold">{item.title}</h3>
      <p className="text-muted-foreground">{item.body}</p>
    </li>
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
      {/* 1. Opening: the title, one promise, the photograph */}
      <section className="border-b border-border bg-muted">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:py-20">
          <div className="flex min-w-0 flex-col items-start gap-5">
            <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
              <Link to="/" className="hover:text-primary">Home</Link> / About us
            </nav>
            <h1 className="min-w-0 break-words font-heading text-5xl font-semibold leading-[1.05] sm:text-6xl lg:text-7xl">
              Clay tiles, made in Lahore since 1982
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              We are the manufacturer. Buy straight from the factory and ask for any colour or design.
            </p>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                className="h-14 px-7 text-lg"
                nativeButton={false}
                render={
                  <a
                    href={buildWhatsAppUrl("Hi, I'd like to request a free tile sample.")}
                    target="_blank"
                    rel="noreferrer"
                  />
                }
              >
                <MessageCircle className="size-5" aria-hidden="true" /> Get a Sample
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-14 px-7 text-lg"
                nativeButton={false}
                render={<Link to="/categories" />}
              >
                Browse categories
              </Button>
            </div>
          </div>
          <picture className="block min-w-0">
            <source srcSet={HERO_IMAGE_WEBP_SRCSET} sizes="(min-width: 1024px) 50vw, 100vw" type="image/webp" />
            <img
              src={HERO_IMAGE_JPG}
              alt="Natural terracotta tiles laid out at the Pak Clay factory"
              width={HERO_IMAGE_WIDTH}
              height={HERO_IMAGE_HEIGHT}
              decoding="async"
              className="aspect-[4/3] w-full rounded-2xl object-cover"
            />
          </picture>
        </div>
      </section>

      {/* 2. Story: who we are */}
      <section className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-24">
        <h2 className="font-heading text-4xl font-semibold sm:text-5xl">Our story</h2>
        <div className="flex max-w-2xl flex-col gap-5 text-lg text-muted-foreground">
          <p className="text-xl text-foreground">{BRAND_INTRO}</p>
          <p>
            We make artisan and terracotta tiles for floors, walls, roofs and outdoor spaces. Because the factory is
            ours, a sample, a custom colour or a bulk order all go through the same people.
          </p>
          <dl className="mt-4 grid grid-cols-3 gap-6 border-t border-border pt-8">
            <div>
              <dt className="text-sm text-muted-foreground">Making tiles since</dt>
              <dd className="mt-1 font-heading text-4xl font-semibold text-foreground">1982</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Based in</dt>
              <dd className="mt-1 font-heading text-4xl font-semibold text-foreground">Lahore</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Main ranges</dt>
              <dd className="mt-1 font-heading text-4xl font-semibold text-foreground">{RANGES.length}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 3. Full-bleed photograph */}
      <section aria-hidden="true">
        <picture>
          <source srcSet={HERITAGE_IMAGE_WEBP_SRCSET} sizes="100vw" type="image/webp" />
          <img
            src={HERITAGE_IMAGE_JPG}
            alt=""
            width={HERITAGE_IMAGE_WIDTH}
            height={HERITAGE_IMAGE_HEIGHT}
            loading="lazy"
            decoding="async"
            className="h-64 w-full object-cover sm:h-96"
          />
        </picture>
      </section>

      {/* 4. The Pak Clay difference: four reasons (Ludowici pattern) */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <SectionHead
          title="The Pak Clay difference"
          intro="Four reasons people choose a tile made by Pak Clay."
        />
        <ol className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2">
          {DIFFERENCE.map((d, i) => (
            <li key={d.title} className="flex gap-5 border-t border-border pt-6">
              <span className="font-heading text-4xl font-semibold text-primary">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-2xl font-semibold">{d.title}</h3>
                <p className="mt-2 text-lg text-muted-foreground">{d.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 5. Values: four icon blocks (Esraa Badawy pattern) */}
      <section className="border-y border-border bg-muted">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <SectionHead title="What we stand for" />
          <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {OUR_VALUES.map((v, i) => {
              const Icon = VALUE_ICONS[i] ?? Sparkles
              return (
                <li key={v.title} className="rounded-xl border border-border bg-background p-6">
                  <span className="flex size-12 items-center justify-center rounded-full bg-badge-accent text-badge-accent-foreground">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-xl font-semibold">{v.title}</h3>
                  <p className="mt-2 text-muted-foreground">{v.body}</p>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* 6. What we make */}
      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <SectionHead title="What we make" intro="Six ranges, all made at our own factory." />
        <ul className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {RANGES.map((r) => (
            <li key={r.slug} className="bg-background">
              <Link
                to={`/categories/${r.slug}`}
                className="group flex h-full flex-col gap-2 p-6 transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                <h3 className="flex items-center justify-between text-xl font-semibold">
                  {r.name}
                  <ArrowRight
                    className="size-5 text-primary transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </h3>
                <p className="text-muted-foreground">{r.blurb}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 7. How buying works */}
      <section className="border-t border-border bg-muted">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <SectionHead title="How it works" intro="No middleman. You deal with the people who make the tile." />
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {HOW_IT_WORKS.map((s, i) => (
              <Step key={s.title} n={i + 1} item={s} />
            ))}
          </ol>
        </div>
      </section>

      <CtaBanner />
    </main>
  )
}
