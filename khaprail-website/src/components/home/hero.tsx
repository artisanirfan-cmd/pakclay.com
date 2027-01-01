import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StorageImage } from "@/components/shared/storage-image"
import { useLinkableCategories } from "@/hooks/use-linkable-categories"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { buildWhatsAppUrl } from "@/lib/whatsapp"
import {
  HERO_IMAGE_JPG,
  HERO_IMAGE_WEBP_SRCSET,
  HERO_IMAGE_SIZES,
  HERO_IMAGE_WIDTH,
  HERO_IMAGE_HEIGHT,
} from "@/lib/hero-image"
import hero960 from "@/assets/hero-960.webp"

/** How long each slide stays up. */
const SLIDE_MS = 3000

// Slides 2+ are built from real category cover photos (admin-managed, so they
// follow whatever the catalogue holds). A slide is only shown when one of its
// candidate categories exists, has a cover photo and has products — so the
// slider never links to a "coming soon" page and never shows a blank slide.
// The first slide is the bundled factory photo, so the hero paints instantly.
const EXTRA_SLIDES = [
  {
    slugs: ["clay-roof-tiles", "khaprail-tiles", "roof-tiles"],
    badge: "Clay roof tiles",
    title: "Roof tiles fired from local clay",
    body: "Khaprail and clay roof tiles made at our Lahore factory, in the profile and colour you choose.",
  },
  {
    slugs: ["outdoor-tiles"],
    badge: "Outdoor tiles",
    title: "Tiles for paths, courtyards and terraces",
    body: "Terracotta and clay tiles for garden paths, courtyards and terraces.",
  },
  {
    slugs: ["swimming-pool-tiles", "pool-tiles"],
    badge: "Pool tiles",
    title: "Glazed tiles for pools and wet areas",
    body: "Colourful glazed tiles for pool steps, walls and surrounds.",
  },
] as const

interface ExtraSlide {
  key: string
  badge: string
  title: string
  body: string
  src: string
  alt: string
  href: string
  categoryName: string
}

const sampleHref = buildWhatsAppUrl("Hi, I'd like to request a free tile sample.")

export function Hero() {
  const { categories, isLoading } = useLinkableCategories()
  const reduced = useReducedMotion()
  const rootRef = useRef<HTMLElement>(null)

  const extras = useMemo<ExtraSlide[]>(() => {
    if (isLoading) return []
    const out: ExtraSlide[] = []
    for (const def of EXTRA_SLIDES) {
      const cat = def.slugs
        .map((s) => categories.find((c) => c.slug === s))
        .find((c) => c && c.cover_image_url)
      if (!cat || !cat.cover_image_url) continue
      out.push({
        key: cat.slug,
        badge: def.badge,
        title: def.title,
        body: def.body,
        src: cat.cover_image_url,
        alt: `${cat.name} from Pak Clay`,
        href: `/categories/${cat.slug}`,
        categoryName: cat.name,
      })
    }
    return out
  }, [categories, isLoading])

  const count = 1 + extras.length
  const [active, setActive] = useState(0)
  // Entrance animations start only once the slide first changes, so the very
  // first paint (the LCP) is never held back by an animation.
  const [animate, setAnimate] = useState(false)
  const [userPaused, setUserPaused] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [onScreen, setOnScreen] = useState(true)
  const [tabVisible, setTabVisible] = useState(true)

  const multi = count > 1
  const canRun = multi && !reduced
  const running = canRun && !userPaused && !hovering && onScreen && tabVisible

  const go = useCallback(
    (i: number) => {
      setAnimate(true)
      setActive(((i % count) + count) % count)
    },
    [count],
  )
  const next = useCallback(() => go(active + 1), [go, active])

  // Stop the clock while the hero is off-screen or the tab is hidden.
  useEffect(() => {
    const el = rootRef.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === "visible")
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [])

  // Warm the next photos so a slide never fades in empty.
  useEffect(() => {
    for (const s of extras) {
      const img = new Image()
      img.src = s.src
    }
  }, [extras])

  // If the slide list shrinks under us, stay in range.
  useEffect(() => {
    if (active >= count) setActive(0)
  }, [active, count])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!multi) return
    if (e.key === "ArrowRight") go(active + 1)
    else if (e.key === "ArrowLeft") go(active - 1)
  }

  return (
    <section
      ref={rootRef}
      className="hero-slider relative overflow-hidden"
      data-paused={!running}
      data-anim={animate}
      aria-roledescription="carousel"
      aria-label="Featured tiles"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
      onKeyDown={onKeyDown}
      style={{ "--hero-ms": `${SLIDE_MS}ms` } as React.CSSProperties}
    >
      {/* All slides share one grid cell, so the section is as tall as the
          tallest slide and never jumps when slides change or arrive. */}
      <div className="grid">
        {/* Slide 1 — the factory photo, bundled so it paints at once. */}
        <div
          className="hero-slide col-start-1 row-start-1"
          data-active={active === 0}
          aria-hidden={active !== 0}
          inert={active !== 0}
          role="group"
          aria-roledescription="slide"
          aria-label={`1 of ${count}`}
        >
          <picture>
            <source srcSet={HERO_IMAGE_WEBP_SRCSET} sizes={HERO_IMAGE_SIZES} type="image/webp" />
            {/* Confirmed via Lighthouse as this page's LCP element — high fetch
                priority; already eager, it is above the fold. */}
            <img
              src={HERO_IMAGE_JPG}
              alt=""
              aria-hidden="true"
              width={HERO_IMAGE_WIDTH}
              height={HERO_IMAGE_HEIGHT}
              fetchPriority="high"
              className="hero-bg absolute inset-0 -z-20 h-full w-full object-cover object-[center_25%]"
            />
          </picture>
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-hero/95 via-hero/85 to-hero/40" />
          <SlideBody
            badge="Est. 1982 · Lahore, Pakistan"
            heading={
              <h1 className="hero-rise max-w-4xl font-heading text-5xl font-semibold leading-[1.1] text-hero-foreground sm:text-6xl lg:text-7xl" style={{ "--i": 1 } as React.CSSProperties}>
                Clay &amp; Terracotta Tiles, Made in Lahore Since 1982
              </h1>
            }
            body="Pak Clay is a direct clay tile manufacturer — you buy from the factory, not a middleman. Any colour, any design, made to order from local clay."
            primary={{ label: "Get a Sample", href: sampleHref, external: true }}
            secondary={{ label: "Download Catalog", to: "/downloads" }}
            card={<img src={hero960} alt="" width={960} height={640} loading="lazy" decoding="async" className="h-full w-full object-cover" />}
          />
        </div>

        {extras.map((s, idx) => {
          const n = idx + 1
          const isActive = active === n
          return (
            <div
              key={s.key}
              className="hero-slide col-start-1 row-start-1"
              data-active={isActive}
              aria-hidden={!isActive}
              inert={!isActive}
              role="group"
              aria-roledescription="slide"
              aria-label={`${n + 1} of ${count}`}
            >
              <div className="absolute inset-0 -z-20 overflow-hidden">
                <StorageImage
                  src={s.src}
                  alt=""
                  width={1280}
                  height={720}
                  widths={[640, 1024, 1280]}
                  sizes="100vw"
                  className="hero-bg h-full w-full scale-105 object-cover blur-[3px]"
                />
              </div>
              <div className="absolute inset-0 -z-10 bg-gradient-to-r from-hero/95 via-hero/85 to-hero/55" />
              <SlideBody
                badge={s.badge}
                heading={
                  <h2 className="hero-rise max-w-3xl font-heading text-5xl font-semibold leading-[1.1] text-hero-foreground sm:text-6xl lg:text-7xl" style={{ "--i": 1 } as React.CSSProperties}>
                    {s.title}
                  </h2>
                }
                body={s.body}
                primary={{ label: `See ${s.categoryName}`, to: s.href }}
                secondary={{ label: "Get a Sample", href: sampleHref, external: true }}
                card={
                  <StorageImage
                    src={s.src}
                    alt={s.alt}
                    width={640}
                    height={480}
                    widths={[480, 640]}
                    sizes="(min-width: 1024px) 420px, 0px"
                    className="h-full w-full object-cover"
                  />
                }
              />
            </div>
          )
        })}
      </div>

      {/* Controls: a reserved row, so slides arriving late never shift the page. */}
      <div className="absolute inset-x-0 bottom-4 z-10 mx-auto flex h-10 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
        {multi && (
          <>
            <div className="flex flex-1 items-center gap-2 sm:max-w-md" role="tablist" aria-label="Choose slide">
              {Array.from({ length: count }, (_, i) => {
                const label = i === 0 ? "Made in Lahore since 1982" : extras[i - 1].badge
                return (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    aria-selected={active === i}
                    aria-label={`Slide ${i + 1}: ${label}`}
                    onClick={() => go(i)}
                    className="group flex h-10 flex-1 items-center focus-visible:outline-none"
                  >
                    <span className="relative block h-1.5 w-full overflow-hidden rounded-full bg-hero-foreground/30 group-focus-visible:ring-2 group-focus-visible:ring-hero-foreground">
                      {active === i && (
                        <span
                          key={i}
                          className="hero-bar-fill absolute inset-0 rounded-full bg-hero-foreground"
                          onAnimationEnd={canRun ? next : undefined}
                          style={!canRun ? { transform: "scaleX(1)", animation: "none" } : undefined}
                        />
                      )}
                      {active !== i && <span className="absolute inset-0 rounded-full bg-hero-foreground/0 transition-colors group-hover:bg-hero-foreground/40" />}
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="ml-auto flex items-center gap-1 text-hero-foreground">
              {!reduced && (
                <button
                  type="button"
                  onClick={() => setUserPaused((p) => !p)}
                  aria-label={userPaused ? "Play slideshow" : "Pause slideshow"}
                  className="flex size-10 items-center justify-center rounded-full bg-hero-foreground/15 transition-colors hover:bg-hero-foreground/25 focus-visible:ring-2 focus-visible:ring-hero-foreground focus-visible:outline-none"
                >
                  {userPaused ? <Play className="size-4" /> : <Pause className="size-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={() => go(active - 1)}
                aria-label="Previous slide"
                className="flex size-10 items-center justify-center rounded-full bg-hero-foreground/15 transition-colors hover:bg-hero-foreground/25 focus-visible:ring-2 focus-visible:ring-hero-foreground focus-visible:outline-none"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => go(active + 1)}
                aria-label="Next slide"
                className="flex size-10 items-center justify-center rounded-full bg-hero-foreground/15 transition-colors hover:bg-hero-foreground/25 focus-visible:ring-2 focus-visible:ring-hero-foreground focus-visible:outline-none"
              >
                <ChevronRight className="size-5" />
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

interface Cta {
  label: string
  to?: string
  href?: string
  external?: boolean
}

function SlideBody({
  badge,
  heading,
  body,
  primary,
  secondary,
  card,
}: {
  badge: string
  heading: React.ReactNode
  body: string
  primary: Cta
  secondary: Cta
  card: React.ReactNode
}) {
  const link = (cta: Cta) =>
    cta.external ? <a href={cta.href} target="_blank" rel="noreferrer" /> : <Link to={cta.to ?? "/"} />
  return (
    <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pt-14 pb-24 sm:px-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:pt-20 lg:pb-24">
      <div className="flex flex-col items-center gap-4 text-center lg:items-start lg:text-left">
        <span className="hero-rise rounded-full bg-hero-foreground/90 px-4 py-1 text-sm font-medium text-hero" style={{ "--i": 0 } as React.CSSProperties}>
          {badge}
        </span>
        {heading}
        <p className="hero-rise max-w-xl text-lg text-hero-foreground/85" style={{ "--i": 2 } as React.CSSProperties}>
          {body}
        </p>
        <div className="hero-rise flex flex-col gap-3 sm:flex-row" style={{ "--i": 3 } as React.CSSProperties}>
          <Button
            size="lg"
            className="h-14 rounded-full bg-hero-foreground px-7 text-lg text-hero hover:bg-hero-foreground/85"
            nativeButton={false}
            render={link(primary)}
          >
            {primary.label}
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="h-14 rounded-full border-hero-foreground/40 bg-transparent px-7 text-lg text-hero-foreground hover:bg-hero-foreground/10"
            nativeButton={false}
            render={link(secondary)}
          >
            {secondary.label}
          </Button>
        </div>
      </div>
      <div className="hero-card hidden aspect-[4/3] overflow-hidden rounded-2xl shadow-2xl ring-1 ring-hero-foreground/20 lg:block">
        {card}
      </div>
    </div>
  )
}
