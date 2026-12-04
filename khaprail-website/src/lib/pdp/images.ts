// Cover photo first, then the gallery rows, without repeats.
export function dedupeImages(coverImageUrl: string | null, productImages: { image_url: string }[]): string[] {
  const urls = [coverImageUrl, ...productImages.map((img) => img.image_url)].filter(
    (url): url is string => !!url
  )
  return Array.from(new Set(urls))
}
