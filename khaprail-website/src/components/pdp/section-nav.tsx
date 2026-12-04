import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { SampleRequestDialog } from "@/components/pdp/sample-request-dialog"

interface SectionNavProps {
  productId: string
  productName: string
  items: { id: string; label: string }[]
  activeId: string | null
  top: number
}

// Slim bar that sticks under the site header once the visitor scrolls past
// the hero: "on this page" chips that highlight the section being read
// (scroll spy), plus a "Get a sample" button that stays within reach the
// whole way down (the page's one main action).
export function SectionNav({ productId, productName, items, activeId, top }: SectionNavProps) {
  const listRef = useRef<HTMLUListElement>(null)

  // Keep the highlighted chip inside the strip's visible area (horizontal
  // scroll only; never moves the page).
  useEffect(() => {
    const list = listRef.current
    const chip = list?.querySelector<HTMLElement>('[aria-current="location"]')
    if (!list || !chip) return
    const left = chip.offsetLeft - list.offsetLeft
    if (left < list.scrollLeft || left + chip.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollTo({ left: Math.max(0, left - 16), behavior: "smooth" })
    }
  }, [activeId])

  if (items.length < 2) return null

  return (
    <div
      className="sticky z-30 border-y border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85"
      style={{ top }}
    >
      <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-2.5 sm:px-6">
        <p className="hidden max-w-56 shrink-0 truncate font-heading text-base font-bold lg:block">{productName}</p>
        <nav aria-label="On this page" className="min-w-0 flex-1">
          <ul ref={listRef} className="flex gap-2 overflow-x-auto py-0.5 [scrollbar-width:none] motion-reduce:scroll-auto">
            {items.map((item) => {
              const isActive = item.id === activeId
              return (
                <li key={item.id} className="shrink-0">
                  <a
                    href={`#${item.id}`}
                    aria-current={isActive ? "location" : undefined}
                    className={cn(
                      "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                      isActive
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground/80 hover:border-primary/40 hover:text-primary",
                    )}
                  >
                    {item.label}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
        <SampleRequestDialog
          productId={productId}
          productName={productName}
          label="Get a sample"
          triggerClassName="h-11 shrink-0 px-5 text-base"
        />
      </div>
    </div>
  )
}
