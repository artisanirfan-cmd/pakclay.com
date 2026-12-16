// Builds src/lib/seo/image-map.ts: the SEO file name and alt text of every
// known product photo. Nothing is renamed in Supabase; the server maps
// /images/products/<name> back to the stored file (server/routes/images.ts).
//
// Run again after adding products or keywords: node scripts/build-image-seo-map.mjs
// KEEP published names stable: names already in image-map.ts are reused, because
// changing an image URL makes Google start over with it.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(fileURLToPath(import.meta.url), "../..")
const OUT = path.join(ROOT, "src/lib/seo/image-map.ts")
const read = (p) => JSON.parse(readFileSync(path.join(ROOT, p), "utf8"))
const slugify = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
const objectPath = (url) => decodeURIComponent(url.split("/object/public/")[1])

// 1. Photos per product, in order: import records, then the live-page record
//    for the first imports, then crops (new file, same photo).
const captions = new Map()
for (const f of ["pakclay-new-images", "drive-images-2026-11", "new-images-2026-11-22"])
  for (const [url, caption] of Object.entries(read(`scripts/output/${f}-alt-text.json`))) captions.set(objectPath(url), caption)
const live = read("scripts/output/live-image-paths-2026-12-16.json")
const replaced = new Map()
for (const c of read("scripts/output/logo-image-changes.json"))
  if (c.kind === "crop") replaced.set(objectPath(c.oldUrl), objectPath(c.newUrl))

const photos = new Map() // product slug -> [{ path, caption }]
const owner = new Map()
const add = (slug, p, caption) => {
  if (owner.has(p)) return
  owner.set(p, slug)
  if (!photos.has(slug)) photos.set(slug, [])
  photos.get(slug).push({ path: p, caption })
}
const num = (p) => Number(/-(\d+)\.\w+$/.exec(p)?.[1] ?? 999)
for (const [slug, paths] of Object.entries(live))
  for (const p of paths) if (!p.includes("/products/") || p.includes(`/products/${slug}/`)) add(slug, p, captions.get(p) ?? path.basename(p).replace(/\.\w+$/, ""))
for (const p of [...captions.keys()].sort((a, b) => num(a) - num(b))) add(p.split("/")[2], replaced.get(p) ?? p, captions.get(p))

// 2. Text rules.
const PLACES =
  "lahore|islamabad|rawalpindi|karachi|multan|gujranwala|sialkot|faisalabad|peshawar|quetta|sargodha|okara|sahiwal|bahawalpur|chakwal|mansehra|murree|hyderabad|nawabshah|pattoki|gwadar|kharian|gt road|sindh|kpk|pakistan"
const clean = (caption) =>
  caption
    .replace(/^\d+\s+(?=[A-Z])/, "")
    .replace(/\bPak Clay\b|\bPak\b(?= Tiles)|\bIndustry\b|\bBest\b|\bManufacturer\b( and Suppliers?)?( Shop)?|\bShop\b|\bImages?\b|\bPhotos\b/gi, "")
    .replace(new RegExp(`\\b(in\\s+)?(${PLACES})\\b`, "gi"), "")
    .replace(/\bColors?\b/g, (m) => (m.endsWith("s") ? "colours" : "colour"))
    .replace(/\bDesigns?\s*$/i, "")
    .replace(/\s+/g, " ")
    .replace(/\s+(and|in|for)\s*$/i, "")
    .trim()
const sentence = (t) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase()
// The stored captions call these "concrete" while the product text says natural
// stone: the alt stays neutral until the client confirms the material.
const ALT_OVERRIDE = {
  "grey-stone-wall-tiles": "Grey stone wall tiles on a living room wall, by Pak Clay",
  "yellow-stone-wall-tiles": "Yellow stone wall tiles on a living room wall, by Pak Clay",
  "6x12-stone-tiles": "6x12 inch rectangular stone wall tiles for a living room, by Pak Clay",
}
// One photo used by two products: named for what it shows, not for either one.
const PATH_OVERRIDE = {
  "product-images/products/sky-blue-glazed-ceramic-mosaic-star-and-cross-bathroom-wall-tiles/sky-blue-glazed-ceramic-mosaic-star-and-cross-bathroom-wall-tiles-2.jpg":
    ["glazed-ceramic-mosaic-bathroom-wall-tiles", "Multi shape glazed ceramic mosaic bathroom wall tiles by Pak Clay"],
  "product-images/products/light-turquoise-penny-round-tiles/light-turquoise-penny-round-tiles-3.jpg":
    ["penny-round-tile-colours", "Penny round mosaic tiles in the available colours, by Pak Clay"],
}
// Numbered jali / pool products have scene-specific secondary keywords that were
// written from photo 1, so their other photos keep the focus keyword.
const NUMBERED = /^(terracotta-jali-tiles|swimming-pool-tiles)-\d+$/

// 3. Names.
const previous = new Map()
if (existsSync(OUT)) for (const m of readFileSync(OUT, "utf8").matchAll(/^ {2}("(?:[^"\\]|\\.)*"): \["([^"]+)"/gm)) previous.set(JSON.parse(m[1]), m[2])
const used = new Set(previous.values())
const entries = []
const packs = readdirSync(path.join(ROOT, "content/products/seo")).filter((f) => f.endsWith(".json")).sort()
const focusOwner = new Map(packs.map((f) => read(`content/products/seo/${f}`)).map((p) => [slugify(p.focus_keyword), p.slug]))
for (const file of packs) {
  const pack = read(`content/products/seo/${file}`)
  const list = photos.get(pack.slug) ?? []
  const words = (k) => slugify(k).replace(/-(in-)?(pakistan|lahore)$/, "")
  const focus = words(pack.focus_keyword)
  const secondary = NUMBERED.test(pack.slug) ? [] : pack.secondary_keywords.map(words).filter((k) => !focusOwner.has(k))
  list.forEach((photo, i) => {
    const n = i + 1
    const ext = path.extname(photo.path).toLowerCase()
    const override = PATH_OVERRIDE[photo.path]
    const candidates = [override?.[0], i === 0 ? focus : secondary[i - 1], focus].filter(Boolean).map((k) => `${k}-${n}${ext}`)
    const name = previous.get(photo.path) ?? candidates.find((c) => !used.has(c))
    if (!name) throw new Error(`No free name for ${photo.path}`)
    used.add(name)
    let alt = override?.[1]
    if (!alt && i === 0) alt = ALT_OVERRIDE[pack.slug] ?? pack.image_alt
    if (!alt) {
      const c = /whatsapp image/i.test(photo.caption) ? "" : sentence(clean(photo.caption))
      alt = `${c || sentence(pack.focus_keyword)} by Pak Clay, photo ${n}`
    }
    entries.push({ path: photo.path, name, alt, slug: pack.slug })
  })
}

// 4. Checks.
const problems = []
const dup = (xs) => xs.filter((x, i) => xs.indexOf(x) !== i)
for (const d of dup(entries.map((e) => e.name))) problems.push(`duplicate name ${d}`)
for (const d of dup(entries.map((e) => `${e.slug}|${e.alt}`))) problems.push(`duplicate alt ${d}`)
for (const e of entries) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*\.(jpg|jpeg|png|webp)$/.test(e.name) || e.name.length > 70) problems.push(`bad name ${e.name}`)
  if (e.alt.length > 125 || e.alt.length < 15) problems.push(`alt length ${e.alt.length}: ${e.alt}`)
  if (new RegExp(`\\b(${PLACES})\\b`, "i").test(e.name.replace(/-/g, " "))) problems.push(`place in name ${e.name}`)
}
for (const f of packs) if (!photos.has(f.replace(/\.json$/, "")) && f !== "green-and-white-hexagon-ceramic-mosaic-tiles.json") problems.push(`no photo known for ${f}`)
if (problems.length) {
  console.error(problems.join("\n"))
  process.exit(1)
}

const body = entries.map((e) => `  ${JSON.stringify(e.path)}: [${JSON.stringify(e.name)}, ${JSON.stringify(e.alt)}],`).join("\n")
writeFileSync(
  OUT,
  `// GENERATED by scripts/build-image-seo-map.mjs - do not edit by hand.\n// "<bucket>/<object path>": [public file name under /images/products/, alt text]\nexport const IMAGE_MAP: Record<string, readonly [name: string, alt: string]> = {\n${body}\n}\n`,
)
console.log(`[image-map] ${entries.length} photos of ${new Set(entries.map((e) => e.slug)).size} products`)
