import { SparklesIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface AiSummaryCardProps {
  summary: string
  /** "hero": the highlighted "Quick summary" box at the top of the PDP (2026-12-04 redesign). */
  variant?: "default" | "hero"
}

// Cached AI summary (products.ai_summary) — generated once via the admin
// "Generate AI Summary" button, read directly from the stored column here.
// No live API call on page load. Only rendered when a summary actually
// exists (see product-detail.tsx) — no broken/empty state otherwise.
// Clearly labeled "AI-generated" so visitors don't mistake it for official
// manufacturer copy.
export function AiSummaryCard({ summary, variant = "default" }: AiSummaryCardProps) {
  const isHero = variant === "hero"
  return (
    <div
      className={cn(
        "rounded-xl border p-4",
        isHero ? "rounded-2xl border-badge-accent bg-badge-accent/40 px-5 py-4" : "border-border bg-muted/50",
      )}
    >
      <div className="mb-2 flex items-center gap-1.5">
        <SparklesIcon className="size-4 text-primary" aria-hidden="true" />
        <span
          className={cn(
            "text-xs font-semibold tracking-wide uppercase",
            isHero ? "text-badge-accent-foreground" : "text-muted-foreground",
          )}
        >
          {isHero ? "Quick summary · AI-generated" : "AI-generated summary"}
        </span>
      </div>
      <p className={cn("text-foreground", isHero ? "text-lg leading-relaxed" : "text-base")}>{summary}</p>
    </div>
  )
}
