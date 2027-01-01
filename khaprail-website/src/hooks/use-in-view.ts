import { useEffect, useRef, useState } from "react"

// True once the element has scrolled into view (and stays true). Drives the
// CSS-only reveal animations in `index.css` (`[data-in="true"] .g-*`). With
// no IntersectionObserver it reports true straight away, so content is never
// left hidden.
export function useInView<T extends Element>(rootMargin = "0px 0px -12% 0px") {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === "undefined") {
      setInView(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          io.disconnect()
        }
      },
      { rootMargin },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [rootMargin])

  return [ref, inView] as const
}
