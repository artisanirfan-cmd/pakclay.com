import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react"
import { Link } from "react-router-dom"
import { Check, MapPin, MessageCircle, Phone } from "lucide-react"
import { FaqAccordion } from "@/components/blog/faq-accordion"
import { StorageImage } from "@/components/shared/storage-image"
import { Button } from "@/components/ui/button"
import { useCategories } from "@/hooks/use-categories"
import { useCategoryProductCounts } from "@/hooks/use-category-product-counts"
import { useInView } from "@/hooks/use-in-view"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { CONTACT_LOCATIONS, CONTACT_PHONES } from "@/lib/contact-info"
import { getMergedCategoryIds } from "@/lib/category-membership"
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
  { title: "Since 1982", body: "Our workshop in Lahore has been firing clay tiles ever since." },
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

const idx = (i: number) => ({ "--i": i }) as CSSProperties

// Wrapper that flips data-in="true" when it scrolls into view; the .g-*
// elements inside play their animation then (see index.css).
function InView({ className, children }: { className?: string; children: ReactNode }) {
  const [ref, inView] = useInView<HTMLDivElement>()
  return (
    <div ref={ref} data-in={inView ? "true" : undefined} className={className}>
      {children}
    </div>
  )
}

// Heading that rises in word by word. The words are hidden from assistive
// tech and the heading carries the full text as its label.
function RevealHeading({ text, className }: { text: string; className?: string }) {
  return (
    <h2 aria-label={text} className={className}>
      {text.split(" ").map((w, i) => (
        <span key={i} aria-hidden="true">
          <span className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom">
            <span className="g-word" style={idx(i)}>
              {w}
            </span>
          </span>{" "}
        </span>
      ))}
    </h2>
  )
}

// Counts up to a real number once, when it scrolls into view.
function CountUp({ from, to, ms = 1400 }: { from: number; to: number; ms?: number }) {
  const reduced = useReducedMotion()
  const [ref, inView] = useInView<HTMLSpanElement>()
  const [value, setValue] = useState(reduced ? to : from)
  useEffect(() => {
    if (!inView || reduced) {
      if (reduced) setValue(to)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / ms)
      setValue(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, reduced, from, to, ms])
  return (
    <span ref={ref} className="tabular-nums">
      {value}
    </span>
  )
}

// Slowly drifting tile motif (a lattice of squares and diamonds) for the
// backgrounds. Decorative; the 64px pattern period matches the drift distance.
function TilePattern({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={"pointer-events-none absolute inset-0 overflow-hidden " + (className ?? "")}>
      <svg className="g-drift absolute -left-16 -top-16 h-[calc(100%+128px)] w-[calc(100%+128px)]" fill="none">
        <defs>
          <pattern id="guide-tiles" width="64" height="64" patternUnits="userSpaceOnUse">
            <rect x="6" y="6" width="52" height="52" stroke="currentColor" />
            <path d="M32 14 50 32 32 50 14 32Z" stroke="currentColor" />
            <circle cx="32" cy="32" r="4" stroke="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#guide-tiles)" />
      </svg>
    </div>
  )
}

const CYCLE_MS = 6000
// Which WHERE_WORKS-style row of SIZES each drawn tile belongs to.
const SIZE_GROUP = [0, 0, 1, 1, 2, 3, 3, 3]

interface Thumb {
  name: string
  slug: string
  cover_image_url: string
}

function useSpaceThumbs(slug: string): Thumb[] | null {
  const { categories } = useCategories()
  const { counts, isLoading: countsLoading } = useCategoryProductCounts()
  const cache = useRef(new Map<string, Thumb[]>())
  const [thumbs, setThumbs] = useState<Thumb[] | null>(null)

  useEffect(() => {
    const cached = cache.current.get(slug)
    if (cached) {
      setThumbs(cached)
      return
    }
    const category = categories.find((c) => c.slug === slug)
    if (!supabase || !category || countsLoading) return
    let cancelled = false
    setThumbs(null)
    // Same merge rule as the category pages, so this shows what that page shows.
    const ids = getMergedCategoryIds(categories, category.id, counts.size > 0 ? counts : undefined)
    void supabase
      .from("products")
      .select("name, slug, cover_image_url")
      .in("category_id", ids)
      .not("cover_image_url", "is", null)
      .order("is_featured", { ascending: false })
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
  }, [slug, categories, counts, countsLoading])

  return thumbs
}

function SpacePicker() {
  const reduced = useReducedMotion()
  const [rootRef, inView] = useInView<HTMLDivElement>()
  const [active, setActive] = useState(0)
  const [auto, setAuto] = useState(true)
  const [hovering, setHovering] = useState(false)
  const [hl, setHl] = useState({ x: 0, y: 0, w: 0, h: 0 })
  const listRef = useRef<HTMLDivElement>(null)
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const rows = WHERE_WORKS.rows
  const slug = SPACE_SLUGS[active]
  const thumbs = useSpaceThumbs(slug)
  const cycling = auto && !reduced

  // Slide the highlight under the active tab, and keep it visible when the
  // tab list scrolls sideways (phones).
  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[active]
      const list = listRef.current
      if (!el || !list) return
      setHl({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight })
      if (list.scrollWidth > list.clientWidth) {
        list.scrollTo({ left: Math.max(0, el.offsetLeft - 16), behavior: reduced ? "auto" : "smooth" })
      }
    }
    measure()
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [active, reduced])

  const choose = (i: number) => {
    setAuto(false)
    setActive(i)
  }

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const next =
      e.key === "ArrowDown" || e.key === "ArrowRight" ? (active + 1) % rows.length
      : e.key === "ArrowUp" || e.key === "ArrowLeft" ? (active - 1 + rows.length) % rows.length
      : e.key === "Home" ? 0
      : e.key === "End" ? rows.length - 1
      : null
    if (next === null) return
    e.preventDefault()
    choose(next)
    refs.current[next]?.focus()
  }

  const shown = thumbs ?? []
  const mosaic = shown.length >= 3

  return (
    <div
      ref={rootRef}
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => setHovering(false)}
      className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10"
    >
      <div
        ref={listRef}
        role="tablist"
        aria-label="Choose a space"
        aria-orientation="vertical"
        className="relative flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
      >
        <span
          aria-hidden="true"
          className="absolute left-0 top-0 rounded-lg bg-primary transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ width: hl.w, height: hl.h, transform: `translate(${hl.x}px, ${hl.y}px)` }}
        />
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
            onClick={() => choose(i)}
            onKeyDown={onKey}
            className={
              "relative z-10 shrink-0 overflow-hidden rounded-lg border px-5 py-3 text-left text-lg font-medium transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none lg:px-6 lg:py-4 " +
              (active === i
                ? "border-transparent bg-transparent text-primary-foreground"
                : "border-border bg-background text-foreground hover:border-primary")
            }
          >
            {r[0]}
            {active === i && cycling && (
              <span
                key={`p-${active}`}
                aria-hidden="true"
                className="g-progress absolute inset-x-0 bottom-0 h-1 bg-primary-foreground/60"
                style={{ animationDuration: `${CYCLE_MS}ms`, animationPlayState: inView && !hovering ? "running" : "paused" }}
                onAnimationEnd={() => setActive((a) => (a + 1) % rows.length)}
              />
            )}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id="space-panel"
        aria-labelledby={`space-tab-${active}`}
        className="flex min-w-0 flex-col gap-6 rounded-2xl border border-border bg-background p-6 sm:p-8"
      >
        <p key={`t-${active}`} className="g-swap font-heading text-2xl font-semibold leading-snug sm:text-3xl">
          {rows[active][1]}
        </p>
        {thumbs === null || shown.length > 0 ? (
          <div
            key={`g-${active}`}
            className={
              mosaic
                ? "grid aspect-[3/2] grid-cols-3 grid-rows-2 gap-3"
                : "grid grid-cols-3 gap-3"
            }
          >
            {(thumbs ?? [null, null, null]).map((t, i) => (
              <Link
                key={t?.slug ?? `loading-${i}`}
                to={t ? `/products/${t.slug}` : `/categories/${slug}`}
                aria-label={t ? t.name : `Browse ${rows[active][0]} tiles`}
                style={idx(i + 1)}
                className={
                  "g-swap group block overflow-hidden rounded-lg bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring " +
                  (mosaic ? (i === 0 ? "col-span-2 row-span-2" : "") : "aspect-square")
                }
              >
                {t ? (
                  <StorageImage
                    src={t.cover_image_url}
                    alt={imageAlt(t.cover_image_url, t.name)}
                    width={mosaic && i === 0 ? 640 : 320}
                    height={mosaic && i === 0 ? 640 : 320}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
                  />
                ) : (
                  <span className="block h-full w-full animate-pulse bg-muted motion-reduce:animate-none" />
                )}
              </Link>
            ))}
          </div>
        ) : null}
        <Link to={`/categories/${slug}`} className="w-fit font-medium text-primary underline underline-offset-4">
          See tiles for this space
        </Link>
      </div>
    </div>
  )
}

function SizeChart() {
  const [hover, setHover] = useState<number | null>(null)
  return (
    <InView className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div
        role="img"
        aria-label="Popular tile sizes drawn to scale: 3 by 3, 4 by 4, 6 by 6, 8 by 8, 12 by 12, 6 by 12, 8 by 4 and 9 by 3 inch"
        className="flex flex-wrap items-end gap-x-5 gap-y-6 rounded-2xl border border-border bg-muted p-6 sm:p-8"
      >
        {DRAWN_SIZES.map((s, i) => (
          <div
            key={s.label}
            onMouseEnter={() => setHover(SIZE_GROUP[i])}
            onMouseLeave={() => setHover(null)}
            className="g-grow flex flex-col items-center gap-2"
            style={idx(i)}
          >
            <div
              className={
                "rounded-[2px] border border-primary transition-colors duration-300 motion-reduce:transition-none " +
                (hover === SIZE_GROUP[i] ? "bg-primary" : "bg-badge-accent")
              }
              style={{ width: s.w * PX_PER_INCH, height: s.h * PX_PER_INCH }}
            />
            <span className="text-sm text-muted-foreground">{s.label}</span>
          </div>
        ))}
        <p className="basis-full text-sm text-muted-foreground">Drawn to scale, in inches.</p>
      </div>
      <dl className="flex flex-col divide-y divide-border self-center">
        {SIZES.rows.map((r, i) => (
          <div
            key={r[0]}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            className="g-rise py-4 first:pt-0 last:pb-0"
            style={idx(i + 2)}
          >
            <dt className={"text-lg font-semibold transition-colors duration-300 motion-reduce:transition-none " + (hover === i ? "text-primary" : "")}>
              {r[0]}
            </dt>
            <dd className="mt-1 text-muted-foreground">{r[1]}</dd>
          </div>
        ))}
      </dl>
    </InView>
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
      <div className="relative">
        <TilePattern className="text-primary/[0.09]" />
        <InView className="relative mx-auto grid w-full max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:py-24">
          <div>
            <RevealHeading text={GUIDE_TITLE} className="font-heading text-4xl font-semibold leading-[1.1] sm:text-5xl lg:text-6xl" />
            <p className="g-rise mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground" style={idx(6)}>
              {GUIDE_INTRO}
            </p>
          </div>
          <ul className="flex flex-col gap-6 self-center">
            {FACTS.map((f, i) => (
              <li key={f.title} className="relative pl-6">
                <span aria-hidden="true" className="g-bar absolute inset-y-0 left-0 w-1 rounded-full bg-primary" style={idx(i)} />
                <div className="g-rise" style={idx(i + 3)}>
                  <p className="text-xl font-semibold">
                    {i === 3 ? (
                      <>
                        Since <CountUp from={1900} to={1982} />
                      </>
                    ) : (
                      f.title
                    )}
                  </p>
                  <p className="mt-1 text-muted-foreground">{f.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </InView>
      </div>

      {/* Which tile works where */}
      <div className="border-y border-border bg-muted">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
          <InView>
            <h3 className="g-rise font-heading text-3xl font-semibold sm:text-4xl">{WHERE_WORKS.heading}</h3>
            <p className="g-rise mt-3 max-w-2xl text-lg text-muted-foreground" style={idx(1)}>
              {WHERE_WORKS.intro}
            </p>
          </InView>
          <SpacePicker />
        </div>
      </div>

      {/* Sizes */}
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
        <InView>
          <h3 className="g-rise font-heading text-3xl font-semibold sm:text-4xl">{SIZES.heading}</h3>
          <p className="g-rise mt-3 max-w-2xl text-lg text-muted-foreground" style={idx(1)}>
            {SIZES.note}
          </p>
        </InView>
        <SizeChart />
      </div>

      {/* Checklist + showrooms */}
      <div className="relative overflow-hidden bg-navy text-navy-foreground">
        <TilePattern className="text-navy-foreground/[0.11]" />
        <InView className="relative mx-auto grid w-full max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <h3 className="g-rise font-heading text-3xl font-semibold sm:text-4xl">{CHECKLIST.heading}</h3>
            <ul className="mt-8 flex flex-col gap-5">
              {CHECKLIST.items.map((item, i) => (
                <li key={item} className="flex gap-4 text-lg">
                  <span
                    className="g-pop mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
                    style={idx(i)}
                  >
                    <Check className="size-4" aria-hidden="true" />
                  </span>
                  <span className="g-rise text-navy-foreground/85" style={idx(i + 1)}>
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="g-rise font-heading text-3xl font-semibold sm:text-4xl" style={idx(1)}>
              Visit a showroom
            </h3>
            <ul className="mt-8 flex flex-col gap-6">
              {CONTACT_LOCATIONS.map((l, i) => (
                <li key={l.label} className="g-rise flex gap-4" style={idx(i + 3)}>
                  <MapPin className="mt-1 size-6 shrink-0 text-primary-on-dark" aria-hidden="true" />
                  <div>
                    <p className="text-xl font-semibold">{l.label}</p>
                    <p className="mt-1 text-navy-foreground/75">{l.address}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="g-rise mt-8 flex flex-col gap-3 sm:flex-row" style={idx(6)}>
              <Button
                size="lg"
                className="h-12 px-6 text-base transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                nativeButton={false}
                render={<a href={buildWhatsAppUrl("Hi, I'd like to request a free tile sample.")} target="_blank" rel="noreferrer" />}
              >
                <MessageCircle className="size-5" aria-hidden="true" /> Get a free sample
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 border-navy-foreground/30 bg-transparent px-6 text-base text-navy-foreground transition-transform duration-200 hover:-translate-y-0.5 hover:bg-navy-foreground/10 active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                nativeButton={false}
                render={<a href={CONTACT_PHONES[0].href} />}
              >
                <Phone className="size-5" aria-hidden="true" /> {CONTACT_PHONES[0].display}
              </Button>
            </div>
          </div>
        </InView>
      </div>

      {/* FAQ */}
      <InView className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16 lg:py-24">
        <div>
          <h3 className="g-rise font-heading text-3xl font-semibold sm:text-4xl">Tiles in Pakistan: your questions answered</h3>
          <p className="g-rise mt-3 text-lg text-muted-foreground" style={idx(1)}>
            Can't find yours? Message us and we will reply.
          </p>
        </div>
        <div
          className="g-rise [&_[data-slot=accordion-content]]:text-base [&_[data-slot=accordion-item]]:border-l-4 [&_[data-slot=accordion-item]]:border-l-transparent [&_[data-slot=accordion-item]]:pl-4 [&_[data-slot=accordion-item]]:transition-colors [&_[data-slot=accordion-item][data-open]]:border-l-primary [&_[data-slot=accordion-trigger]]:py-4 [&_[data-slot=accordion-trigger]]:text-lg"
          style={idx(2)}
        >
          <FaqAccordion faqs={faqs} withHeading={false} openFirst />
        </div>
      </InView>
    </section>
  )
}
