// Shared copy for About Us, the homepage "Why Pak Clay" strip and the
// server-rendered HTML (server/lib/page-content.ts). Pure module, no imports.
// Only client-stated facts: direct manufacturer, clay/terracotta tiles,
// Lahore, Est. 1982, any colour / any design made to order. Anything stronger
// (warranty, lab figures, certificates, maintenance or colour-fastness
// claims) waits for the client's confirmation - see 00-PROGRESS.md batch 63.

export const BRAND_INTRO =
  "Pak Clay is a direct clay and terracotta tile manufacturer based in Lahore, making tiles since 1982. You buy from the factory, not from a middleman, and we can make any colour and any design to order."

export const HERITAGE =
  "Pak Clay has made clay and terracotta tiles in Lahore since 1982. We are a manufacturer: every tile is made in our own factory, so you buy direct and can ask for any colour and any design."

export interface Reason {
  title: string
  body: string
}

/** Short "why choose us" list, used on the homepage and About Us. */
export const WHY_PAK_CLAY: Reason[] = [
  { title: "Direct from the factory", body: "We are the manufacturer. You buy from the people who make the tile, with no middleman between you and the factory." },
  { title: "Any colour, any design", body: "Need a particular colour, pattern or finish? We can make tiles to your requirement, in any colour and any design." },
  { title: "Natural clay", body: "Our tiles are made from local clay, so each one carries the natural warmth and character of the material." },
  { title: "Since 1982", body: "We have been making clay tiles in Lahore for over forty years, and the craft behind each tile has stayed the same." },
]

/** Longer values shown on About Us. */
export const OUR_VALUES: Reason[] = [
  { title: "Authenticity", body: "Clay tile making is a craft with deep roots in Lahore and across Pakistan. We stay true to it: real clay, shaped and fired, not imitation." },
  { title: "Sustainability", body: "Clay is a natural material that lasts for generations. We make our tiles from local clay, which keeps the material close to where the tile is made and used." },
  { title: "High quality", body: "Every tile is made in our own factory, so we control the clay, the making and the firing. Ask for a sample and judge it in your own light." },
  { title: "Customisation", body: "Because we make the tile ourselves, you can ask for any colour and any design. Tell us what you need and we will make it." },
]

/** What the factory makes: the six main ranges. Slugs are real category slugs. */
export const RANGES: { name: string; slug: string; blurb: string }[] = [
  { name: "Brick Tiles", slug: "brick-tiles", blurb: "Red and yellow gutka bricks and tassu designs." },
  { name: "Kitchen Tiles", slug: "kitchen-tiles", blurb: "Wall, floor and ceramic mosaic tiles for kitchens." },
  { name: "Bathroom Tiles", slug: "bathroom-tiles", blurb: "Wall and floor tiles for bathrooms." },
  { name: "Stone Tiles", slug: "stone-tiles", blurb: "Natural stone wall and floor tiles." },
  { name: "Clay Tiles", slug: "clay-tiles", blurb: "Clay wall and floor tiles." },
  { name: "Industrial Tiles", slug: "industrial-tiles", blurb: "Acid resistant and acid proof tiles." },
]
