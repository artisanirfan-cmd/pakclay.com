import { useEffect, useState } from "react"

// Returns the id of the element (from `ids`) that currently sits in the
// reading band of the viewport (roughly the middle of the screen). Used by
// the PDP section bar (chip highlight) and the sticky photo (which picture
// to show). One IntersectionObserver, no scroll listeners.
export function useScrollSpy(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(ids[0] ?? null)
  const key = ids.join("|")

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return
    const elements = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el)
    if (elements.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id)
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    )
    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return active
}

// Height of the site's sticky header, kept up to date as it changes (e.g.
// the mobile layout), so a second sticky bar can sit right under it.
export function useStickyHeaderHeight(): number {
  const [height, setHeight] = useState(0)

  useEffect(() => {
    const header = document.querySelector<HTMLElement>("header.sticky")
    if (!header) return
    const update = () => setHeight(header.getBoundingClientRect().height)
    update()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(update)
    observer.observe(header)
    return () => observer.disconnect()
  }, [])

  return height
}
