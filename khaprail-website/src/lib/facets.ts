// Icestone-style browsing (icestoneceramica.com): every tile belongs to
// values in seven dimensions — space, room, material, size, finish, design,
// colour — and each value has its own page (/floor-tiles, /room/kitchen-tiles,
// /size/6x6-tiles …). On a value's page the filter sidebar shows every OTHER
// dimension, with counts taken from that page's own tiles.
//
// The shared Pak Clay catalogue has no per-product attribute data (finish is
// empty, product_attributes is nearly empty), so values are read from what IS
// curated in the admin: the product's category and its ancestors ("Floor
// Tiles › Bathroom Floor Tiles › Terracotta Bathroom Floor Tiles"), its name
// ("Glazed Ceramic Mosaic Hexagon Bathroom Wall Tiles") and its size field.
// A new product or category is classified automatically from its words.
//
// Pure module, no imports: used by the storefront, the server sitemap and the
// server's 404 check.

export type FacetKey = "space" | "room" | "material" | "size" | "finish" | "design" | "colour"

export interface FacetInput {
  name: string
  size: string | null
  /** Names of the product's category and all its ancestors. */
  categoryNames: string[]
}

export interface FacetValueDef {
  slug: string
  /** Short label for menus and filters, e.g. "Kitchen". */
  label: string
  /** Page title, e.g. "Kitchen Tiles". */
  title: string
  test: (text: string, input: FacetInput) => boolean
}

export interface FacetDimension {
  key: FacetKey
  /** Filter group heading. */
  label: string
  /** Mega-menu / footer heading. */
  menuLabel: string
  /** Eyebrow on the value's page. */
  eyebrow: string
  /** Breadcrumb middle step (null for space pages, which sit at the root). */
  crumb: string | null
  /** URL of a value's page. */
  path: (slug: string) => string
  /** Fixed values (null for size, which is read from the data). */
  values: FacetValueDef[] | null
}

const has = (re: RegExp) => (text: string) => re.test(text)
const isGlazed = /glaz|gloss|ceramic/

const SPACE: FacetValueDef[] = [
  { slug: "floor", label: "Floor Tiles", title: "Floor Tiles", test: has(/\bfloor|\bpaver|\botti\b|pathway/) },
  { slug: "wall", label: "Wall Tiles", title: "Wall Tiles", test: has(/\bwall|\bjali|cladding|facade|\bgutka/) },
  { slug: "roof", label: "Roof Tiles", title: "Roof Tiles", test: has(/\broof|khaprail/) },
]

const ROOM: FacetValueDef[] = [
  { slug: "kitchen", label: "Kitchen", title: "Kitchen Tiles", test: has(/kitchen/) },
  { slug: "bathroom", label: "Bathroom", title: "Bathroom Tiles", test: has(/bathroom/) },
  { slug: "living-room", label: "Living Room", title: "Living Room Tiles", test: has(/living room/) },
  { slug: "outdoor", label: "Outdoor", title: "Outdoor Tiles", test: has(/outdoor|exterior|pathway|facade|cladding|\bpaver|\botti\b|grass/) },
  { slug: "rooftop", label: "Rooftop", title: "Rooftop Tiles", test: has(/\broof|khaprail/) },
  { slug: "swimming-pool", label: "Swimming Pool", title: "Swimming Pool Tiles", test: has(/\bpool/) },
  { slug: "boundary-wall", label: "Boundary Wall", title: "Boundary Wall Tiles", test: has(/\bjali/) },
  { slug: "industrial", label: "Industrial", title: "Industrial Tiles", test: has(/industrial|acid proof/) },
]

const MATERIAL: FacetValueDef[] = [
  { slug: "terracotta", label: "Terracotta", title: "Terracotta Tiles", test: (t) => /terracotta|\bterra\b|\bclay\b|khaprail|gutka|\bbrick/.test(t) && !/ceramic|stone|cement/.test(t) },
  { slug: "concrete", label: "Concrete", title: "Concrete Tiles", test: has(/concrete|cement|\botti\b|\bpaver/) },
  { slug: "ceramic", label: "Ceramic", title: "Ceramic Tiles", test: has(/ceramic|mosaic|penny round/) },
  { slug: "natural-stone", label: "Natural Stone", title: "Natural Stone Tiles", test: (t) => /\bstone|granite|marble/.test(t) && !/terracotta/.test(t) },
]

const FINISH: FacetValueDef[] = [
  { slug: "natural", label: "Natural (unglazed)", title: "Natural Unglazed Tiles", test: (t) => !isGlazed.test(t) && /natural|terracotta|\bterra\b|\bclay\b|stone|brick|gutka|khaprail|concrete|cement|\botti\b|\bpaver|granite|marble|jali/.test(t) },
  { slug: "glazed", label: "Glazed", title: "Glazed Tiles", test: has(isGlazed) },
  { slug: "glossy", label: "Glossy", title: "Glossy Tiles", test: has(/gloss/) },
  { slug: "handmade", label: "Handmade", title: "Handmade Tiles", test: has(/handmade/) },
]

const DESIGN: FacetValueDef[] = [
  { slug: "square", label: "Square", title: "Square Tiles", test: has(/square/) },
  { slug: "rectangular", label: "Rectangular", title: "Rectangular Tiles", test: has(/rectangular|\blist\b|strip|subway/) },
  { slug: "hexagon", label: "Hexagon", title: "Hexagon Tiles", test: has(/hexagon/) },
  { slug: "octagon", label: "Octagon", title: "Octagon Tiles", test: has(/octagon/) },
  { slug: "mosaic", label: "Mosaic", title: "Mosaic Tiles", test: has(/mosaic|penny round/) },
  { slug: "jali", label: "Jali", title: "Jali Tiles", test: has(/\bjali/) },
  { slug: "brick", label: "Brick & Gutka", title: "Brick & Gutka Tiles", test: has(/\bbrick|gutka/) },
  { slug: "khaprail", label: "Khaprail", title: "Khaprail Tiles", test: has(/khaprail/) },
  { slug: "moroccan", label: "Moroccan", title: "Moroccan Tiles", test: has(/moroccan|arabesque|lantern/) },
  { slug: "star-and-cross", label: "Star & Cross", title: "Star and Cross Tiles", test: has(/star and cross/) },
  { slug: "penny-round", label: "Penny Round", title: "Penny Round Tiles", test: has(/penny round|bubble disk/) },
  { slug: "fish-scale", label: "Fish Scale", title: "Fish Scale Tiles", test: has(/fish scale|wave/) },
  { slug: "random-shapes", label: "Random Shapes", title: "Random Shape Tiles", test: has(/random shape/) },
  { slug: "stone-cladding", label: "Stone Cladding", title: "Stone Cladding Tiles", test: (t) => /cladding|facade|split|sand stone/.test(t) || (/\bstone\b/.test(t) && /\bwall/.test(t)) },
  { slug: "marble", label: "Marble", title: "Marble Tiles", test: has(/marble/) },
  { slug: "granite", label: "Granite", title: "Granite Tiles", test: has(/granite/) },
]

const COLOUR: FacetValueDef[] = [
  { slug: "terracotta", label: "Terracotta", title: "Terracotta Colour Tiles", test: (t, i) => /natural terracotta|natural red|terracotta colou?r|khaprail|gutka|clay brick/.test(i.name.toLowerCase()) || (/terracotta/.test(t) && !/glaz|grey|yellow|green|blue|black|white|multi/.test(i.name.toLowerCase())) },
  { slug: "red", label: "Red", title: "Red Tiles", test: (_t, i) => /\bred\b/.test(i.name.toLowerCase()) },
  { slug: "yellow", label: "Yellow", title: "Yellow Tiles", test: (_t, i) => /yellow/.test(i.name.toLowerCase()) },
  { slug: "beige", label: "Beige & Sand", title: "Beige and Sand Tiles", test: (_t, i) => /\bsand\b|beige|cream/.test(i.name.toLowerCase()) },
  { slug: "grey", label: "Grey", title: "Grey Tiles", test: (_t, i) => /\bgr[ae]y\b/.test(i.name.toLowerCase()) },
  { slug: "white", label: "White", title: "White Tiles", test: (_t, i) => /white/.test(i.name.toLowerCase()) },
  { slug: "black", label: "Black", title: "Black Tiles", test: (_t, i) => /black/.test(i.name.toLowerCase()) },
  { slug: "blue", label: "Blue", title: "Blue Tiles", test: (_t, i) => /blue|cerulean/.test(i.name.toLowerCase()) },
  { slug: "green", label: "Green", title: "Green Tiles", test: (_t, i) => /green/.test(i.name.toLowerCase()) },
  { slug: "turquoise", label: "Turquoise & Teal", title: "Turquoise and Teal Tiles", test: (_t, i) => /turquoise|\bteal\b/.test(i.name.toLowerCase()) },
  { slug: "gold", label: "Gold", title: "Gold Tiles", test: (_t, i) => /\bgold/.test(i.name.toLowerCase()) },
  { slug: "multicolour", label: "Multicolour", title: "Multicolour Tiles", test: (_t, i) => /multi/.test(i.name.toLowerCase()) },
]

export const DIMENSIONS: FacetDimension[] = [
  { key: "space", label: "Space", menuLabel: "Tiles by space", eyebrow: "Shop by space", crumb: null, path: (s) => `/${s}-tiles`, values: SPACE },
  { key: "room", label: "Room", menuLabel: "Tiles by area", eyebrow: "Shop by room", crumb: "Room", path: (s) => `/room/${s}-tiles`, values: ROOM },
  { key: "material", label: "Material", menuLabel: "Tiles by material", eyebrow: "Shop by material", crumb: "Material", path: (s) => `/material/${s}-tiles`, values: MATERIAL },
  { key: "size", label: "Size", menuLabel: "Tiles by size", eyebrow: "Shop by size", crumb: "Size", path: (s) => `/size/${s}-tiles`, values: null },
  { key: "finish", label: "Finish", menuLabel: "Tiles by finish", eyebrow: "Shop by finish", crumb: "Finish", path: (s) => `/finish/${s}-tiles`, values: FINISH },
  { key: "design", label: "Design", menuLabel: "Tiles by design", eyebrow: "Shop by design", crumb: "Design", path: (s) => `/design/${s}-tiles`, values: DESIGN },
  { key: "colour", label: "Colour", menuLabel: "Tiles by colour", eyebrow: "Shop by colour", crumb: "Colour", path: (s) => `/color/${s}-tiles`, values: COLOUR },
]

export const DIMENSION_BY_KEY = Object.fromEntries(DIMENSIONS.map((d) => [d.key, d])) as Record<FacetKey, FacetDimension>

/** Order of the filter groups in the sidebar (Icestone: size, finish, material, space, room, design, colour). */
export const FILTER_ORDER: FacetKey[] = ["size", "finish", "material", "space", "room", "design", "colour"]

// ---------- size ----------

/** "8 X 4" -> { slug: "8x4", label: "8×4 inch" }; null when the field is empty or unreadable. */
export function parseSize(raw: string | null): { slug: string; label: string; area: number } | null {
  if (!raw) return null
  const m = raw.toLowerCase().match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/)
  if (!m) return null
  const a = m[1]
  const b = m[2]
  return { slug: `${a}x${b}`, label: `${a}×${b} inch`, area: Number(a) * Number(b) }
}

/** Size from the field, else from a "6x6 inch" written in the name. */
function sizeOf(input: FacetInput) {
  return parseSize(input.size) ?? parseSize(input.name.match(/\d+\s*[x×]\s*\d+\s*inch/i)?.[0] ?? null)
}

export function sizeValueDef(slug: string): FacetValueDef | null {
  const s = parseSize(slug)
  if (!s) return null
  return { slug: s.slug, label: s.label, title: `${s.label.replace(" inch", "")} Inch Tiles`, test: () => false }
}

// ---------- classification ----------

export type ProductFacets = Record<FacetKey, string[]>

export function classify(input: FacetInput): ProductFacets {
  const text = `${input.name} ${input.categoryNames.join(" ")}`.toLowerCase()
  const out = {} as ProductFacets
  for (const d of DIMENSIONS) {
    if (d.key === "size") {
      const s = sizeOf(input)
      out.size = s ? [s.slug] : []
      continue
    }
    out[d.key] = (d.values ?? []).filter((v) => v.test(text, input)).map((v) => v.slug)
  }
  return out
}

/** A value of a dimension, or null if the slug is not one (size: any "WxH"). */
export function findValue(key: FacetKey, slug: string): FacetValueDef | null {
  if (key === "size") return sizeValueDef(slug)
  return DIMENSION_BY_KEY[key].values?.find((v) => v.slug === slug) ?? null
}

/**
 * Parse a storefront path into a facet page: "/floor-tiles" -> space/floor,
 * "/room/kitchen-tiles" -> room/kitchen. Null for any other path.
 */
export function parseFacetPath(pathname: string): { key: FacetKey; slug: string } | null {
  const p = pathname.replace(/\/+$/, "")
  const space = p.match(/^\/(floor|wall|roof)-tiles$/)
  if (space) return { key: "space", slug: space[1] }
  const m = p.match(/^\/(room|material|size|finish|design|color)\/([a-z0-9.-]+)-tiles$/)
  if (!m) return null
  const key = (m[1] === "color" ? "colour" : m[1]) as FacetKey
  return findValue(key, m[2]) ? { key, slug: m[2] } : null
}
