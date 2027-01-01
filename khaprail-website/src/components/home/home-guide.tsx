import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { Link } from "react-router-dom"
import { Check, MapPin, MessageCircle, Phone } from "lucide-react"
import { FaqAccordion } from "@/components/blog/faq-accordion"
import { StorageImage } from "@/components/shared/storage-image"
import { Button } from "@/components/ui/button"
import { useCategories } from "@/hooks/use-categories"
import { CONTACT_LOCATIONS, CONTACT_PHONES } from "@/lib/contact-info"
import { getDescendantCategoryIds } from "@/lib/category-tree"
import { buildWhatsAppUrl } from "@/lib/whatsapp"
import { supabase } from "@/lib/supabase"
import { imageAlt } from "@/lib/seo/image-names"
import { CHECKLIST, GUIDE_INTRO, GUIDE_TITLE, HOME_FAQS, SIZES, WHERE_WORKS } from "@/lib/home-guide-content"

// Homepage buying guide. Copy lives in src/lib/home-guide-content.ts (shared
// with the server-rendered HTML). Layout: a short intro, a space picker that
// shows real tiles for the room you choose, a to-scale size chart, a dark
// checklist-and-showrooms band, and the FAQ.

// Each row of WHERE_WORKS, in order, links to the category that serves it.
const SPACE_SLUGS = [
  "clay-roof-tiles",
  "terracotta-floor-tiles",
  "kitchen-wall-tiles",
  "outdoor-tiles",
  "terracotta-jali",
  "swimming-pool-tiles",
] as const

const FACTS = [
  { title: "Factory direct", body: "You buy from the people who make the tile." },
  { title: "Free samples", body: "Hold the tile in your hand before you decide." },
  { title: "Two showrooms", body: "Lahore and Islamabad." },
] as const

// Common sizes drawn to scale (inches). 9px per inch.
const DRAWN_SIZES: { label: string; w: number; h: number }[] = [
  { label: "3×3", w: 3, h: 3 },
  { label: "4×4", w: 4, h: 4 },
  { label: "6×6", w: 6, h: 6 },
  { label: "8×8", w: 8, h: 8 },
  { label: "12×12", w: 12, h: 12 },
  { label: "6×12", w: 12, h: 6 },
  { label: "8×4", w: 8, h: 4 },
  { label: "9×3", w: 9, h: 3 },
]
const PX_PER_INCH = 9

interface Thumb {
  name: string
  slug: string
  cover_image_url: string
}

function useSpaceThumbs(slug: string): Thumb[] | null {
  const { categories } = useCategories()
  const cache = useRef(new Map<string, Thumb[]>())
  const [thumbs, setThumbs] = useState<Thumb[] | null>(null)

  useEffect(() => {
    const cached = cache.current.get(slug)
    if (cached) {
      setThumbs(cached)
      return
    }
    const category = categories.find((c) => c.slug === slug)
    if (!supabase || !category) return
    let cancelled = false
    setThumbs(null)
    const ids = getDescendantCategoryIds(categories, category.id)
    void supabase
      .from("products")
      .select("name, slug, cover_image_url")
      .in("category_id", ids)
      .not("cover_image_url", "is", null)
      .order("created_at", { ascending: false })
      .limit(3)
      .then(({ data }) => {
        if (cancelled) return
        const rows = ((data ?? []) as Thumb[]).filter((r) => r.cover_image_url)
        cache.current.set(slug, rows)
        setThumbs(rows)
      })
    return () => {
      cancelled = true
    }
  }, [slug, categories])

  return thumbs
}

function SpacePicker() {
  const [active, setActive] = useState(0)
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const rows = WHERE_WORKS.rows
  const slug = SPACE_SLUGS[active]
  const thumbs = useSpaceThumbs(slug)

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const next =
      e.key === "ArrowDown" || e.key === "ArrowRight" ? (active + 1) % rows.length
      : e.key === "ArrowUp" || e.key === "ArrowLeft" ? (active - 1 + rows.length) % rows.length
      : e.key === "Home" ? 0
      : e.key === "End" ? rows.length - 1
      : null
    if (next === null) return
    e.preventDefault()
    setActive(next)
    refs.current[next]?.focus()
  }

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10">
      <div
        role="tablist"
        aria-label="Choose a space"
        aria-orientation="vertical"
        className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
      >
        {rows.map((r, i) => (
          <button
            key={r[0]}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`space-tab-${i}`}
            aria-selected={active === i}
            aria-controls="space-panel"
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={onKey}
            className={
              "shrink-0 rounded-lg border px-5 py-3 text-left text-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none lg:px-6 lg:py-4 " +
              (active === i
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:border-primary")
            }
          >
            {r[0]}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id="space-panel"
        aria-labelledby={`space-tab-${active}`}
        className="flex min-w-0 flex-col gap-6 rounded-2xl border border-border bg-background p-6 sm:p-8"
      >
        <p className="font-heading text-2xl font-semibold leading-snug sm:text-3xl">{rows[active][1]}</p>
        {thumbs === null || thumbs.length > 0 ? (
          <div className="grid grid-cols-3 gap-3">
            {(thumbs ?? [null, null, null]).map((t, i) => (
              <Link
                key={t?.slug ?? `loading-${i}`}
                to={t ? `/products/${t.slug}` : `/categories/${slug}`}
                aria-label={t ? t.name : `Browse ${rows[active][0]} tiles`}
                className="block aspect-square overflow-hidden rounded-lg bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {t ? (
                  <StorageImage
                    src={t.cover_image_url}
                    alt={imageAlt(t.cover_image_url, t.name)}
                    width={240}
                    height={240}
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </Link>
            ))}
          </div>
        ) : null}
        <Link to={`/categories/${slug}`} className="font-medium text-primary underline underline-offset-4">
          See tiles for this space
        </Link>
      </div>
    </div>
  )
}

function SizeChart() {
  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div
        role="img"
        aria-label="Popular tile sizes drawn to scale: 3 by 3, 4 by 4, 6 by 6, 8 by 8, 12 by 12, 6 by 12, 8 by 4 and 9 by 3 inch"
        className="flex flex-wrap items-end gap-x-5 gap-y-6 rounded-2xl border border-border bg-muted p-6 sm:p-8"
      >
        {DRAWN_SIZES.map((s) => (
          <div key={s.label} className="flex flex-col items-center gap-2">
            <div
              className="rounded-[2px] border border-primary bg-badge-accent"
              style={{ width: s.w * PX_PER_INCH, height: s.h * PX_PER_INCH }}
            />
            <span className="text-sm text-muted-foreground">{s.label}</span>
          </div>
        ))}
        <p className="basis-full text-sm text-muted-foreground">Drawn to scale, in inches.</p>
      </div>
      <dl className="flex flex-col divide-y divide-border self-center">
        {SIZES.rows.map((r) => (
          <div key={r[0]} className="py-4 first:pt-0 last:pb-0">
            <dt className="text-lg font-semibold">{r[0]}</dt>
            <dd className="mt-1 text-muted-foreground">{r[1]}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function HomeGuide() {
  const faqs = useMemo(
    () => HOME_FAQS.map((f, i) => ({ id: `home-faq-${i}`, question: f.q, answer: f.a, sort_order: i + 1 })),
    [],
  )
  return (
    <section>
      {/* Intro */}
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:py-24">
        <div>
          <h2 className="font-heading text-4xl font-semibold leading-[1.1] sm:text-5xl lg:text-6xl">{GUIDE_TITLE}</h2>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">{GUIDE_INTRO}</p>
        </div>
        <ul className="flex flex-col gap-6 self-center">
          {FACTS.map((f) => (
            <li key={f.title} className="border-l-4 border-primary pl-5">
              <p className="text-xl font-semibold">{f.title}</p>
              <p className="mt-1 text-muted-foreground">{f.body}</p>
            </li>
          ))}
        </ul>
      </div>

      {/* Which tile works where */}
      <div className="border-y border-border bg-muted">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
          <h3 className="font-heading text-3xl font-semibold sm:text-4xl">{WHERE_WORKS.heading}</h3>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{WHERE_WORKS.intro}</p>
          <SpacePicker />
        </div>
      </div>

      {/* Sizes */}
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <h3 className="font-heading text-3xl font-semibold sm:text-4xl">{SIZES.heading}</h3>
        <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{SIZES.note}</p>
        <SizeChart />
      </div>

      {/* Checklist + showrooms */}
      <div className="bg-navy text-navy-foreground">
        <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <h3 className="font-heading text-3xl font-semibold sm:text-4xl">{CHECKLIST.heading}</h3>
            <ul className="mt-8 flex flex-col gap-5">
              {CHECKLIST.items.map((item) => (
                <li key={item} className="flex gap-4 text-lg">
                  <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-4" aria-hidden="true" />
                  </span>
                  <span className="text-navy-foreground/85">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-heading text-3xl font-semibold sm:text-4xl">Visit a showroom</h3>
            <ul className="mt-8 flex flex-col gap-6">
              {CONTACT_LOCATIONS.map((l) => (
                <li key={l.label} className="flex gap-4">
                  <MapPin className="mt-1 size-6 shrink-0 text-primary-on-dark" aria-hidden="true" />
                  <div>
                    <p className="text-xl font-semibold">{l.label}</p>
                    <p className="mt-1 text-navy-foreground/75">{l.address}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                className="h-12 px-6 text-base"
                nativeButton={false}
                render={<a href={buildWhatsAppUrl("Hi, I'd like to request a free tile sample.")} target="_blank" rel="noreferrer" />}
              >
                <MessageCircle className="size-5" aria-hidden="true" /> Get a free sample
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 border-navy-foreground/30 bg-transparent px-6 text-base text-navy-foreground hover:bg-navy-foreground/10"
                nativeButton={false}
                render={<a href={CONTACT_PHONES[0].href} />}
              >
                <Phone className="size-5" aria-hidden="true" /> {CONTACT_PHONES[0].display}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* FAQ */}
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16 lg:py-24">
        <div>
          <h3 className="font-heading text-3xl font-semibold sm:text-4xl">Tiles in Pakistan: your questions answered</h3>
          <p className="mt-3 text-lg text-muted-foreground">Can't find yours? Message us and we will reply.</p>
        </div>
        <FaqAccordion faqs={faqs} withHeading={false} openFirst />
      </div>
    </section>
  )
}
