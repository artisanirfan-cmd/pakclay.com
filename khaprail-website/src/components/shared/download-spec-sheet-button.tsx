import { useState } from "react"
import type { VariantProps } from "class-variance-authority"
import { buttonVariants } from "@/components/ui/button"
import { downloadBlob } from "@/lib/pdf/download"
import type { SpecSheetProduct } from "@/lib/pdf/spec-sheet-document"

// The PDP hands over its full product; the Downloads page a lighter row. Both
// may carry photos and filter attributes under the table's own names.
export type SpecSheetSource = SpecSheetProduct & {
  product_images?: { image_url: string; sort_order: number }[] | null
  product_attributes?: { attribute_type: string; value: string }[] | null
}

interface DownloadSpecSheetButtonProps {
  product: SpecSheetSource
  size?: VariantProps<typeof buttonVariants>["size"]
  className?: string
}

type Status = "idle" | "preparing" | "error"

// "Download Spec Sheet" (05-PDP-SPEC.md) — branded PDF generated client-side
// via @react-pdf/renderer, which is imported only when the visitor clicks
// (lib/pdf/download.ts explains why). Styled with buttonVariants directly.
// Reused by the PDP (large CTA) and the Downloads page (per-row button).
export function DownloadSpecSheetButton({
  product,
  size = "lg",
  className = "h-14 px-7 text-lg",
}: DownloadSpecSheetButtonProps) {
  const [status, setStatus] = useState<Status>("idle")

  async function handleClick() {
    if (status === "preparing") return
    setStatus("preparing")
    try {
      const [{ pdf }, { SpecSheetDocument }, { loadPdfImages }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/lib/pdf/spec-sheet-document"),
        import("@/lib/pdf/pdf-images"),
      ])
      const gallery = [...(product.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order).map((i) => i.image_url)
      const images = await loadPdfImages([product.cover_image_url, ...gallery], 4)
      const sheet: SpecSheetProduct = { ...product, attributes: product.attributes ?? product.product_attributes ?? [] }
      const blob = await pdf(<SpecSheetDocument product={sheet} images={images} />).toBlob()
      downloadBlob(blob, `${product.slug}-spec-sheet.pdf`)
      setStatus("idle")
    } catch {
      setStatus("error")
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={status === "preparing"}
      aria-busy={status === "preparing"}
      className={buttonVariants({ size, variant: "outline", className })}
    >
      {status === "preparing" ? "Preparing..." : status === "error" ? "Try again" : "Download Spec Sheet"}
    </button>
  )
}
