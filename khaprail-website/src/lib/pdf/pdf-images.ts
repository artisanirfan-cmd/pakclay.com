import { isSupabaseStorageUrl, transformStorageImage } from "@/lib/image-transform"

// @react-pdf/renderer only draws JPEG and PNG, but the site serves photos as
// WebP/AVIF and admin uploads can be any format. So each photo is fetched from
// the site's own /images route (same origin, no CORS), redrawn on a canvas and
// handed to the PDF as a JPEG data URI. A photo that cannot be loaded is
// skipped — the sheet then simply lays out without it.

const MAX_SIDE = 1100

async function toJpegDataUri(url: string): Promise<string | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const bitmap = await createImageBitmap(await res.blob())
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    ctx.fillStyle = "#ffffff" // transparent PNGs would turn black as JPEG
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    return canvas.toDataURL("image/jpeg", 0.85)
  } catch {
    return null
  }
}

/** Up to `limit` distinct photos as JPEG data URIs, in the order given; failures are dropped. */
export async function loadPdfImages(urls: (string | null | undefined)[], limit = 4): Promise<string[]> {
  const unique = [...new Set(urls.filter((u): u is string => !!u))].slice(0, limit)
  const sized = unique.map((u) =>
    isSupabaseStorageUrl(u) ? transformStorageImage(u, { width: MAX_SIDE, quality: 80, exactPixels: true, resize: "contain" }) : u,
  )
  const loaded = await Promise.all(sized.map(toJpegDataUri))
  return loaded.filter((x): x is string => !!x)
}
