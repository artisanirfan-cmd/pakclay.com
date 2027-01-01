// Homepage buying guide, shared by the React page and the server-rendered
// HTML (server/lib/page-content.ts). Pure module, no imports.
// Adapted from the client's clayfloortiles.com homepage (2027-01-01 request:
// "put the same on the main site"). Facts are the client's own wording; the
// "keeps top floors cooler" line is carried over from that site and is
// pending the client's confirmation like the other material claims.

export const GUIDE_TITLE = "Trusted tile maker in Lahore since 1982"

export const GUIDE_INTRO =
  "Pak Clay makes and supplies clay roof tiles, terracotta floor and wall tiles, jali, brick tiles, stone and industrial tiles for homeowners, architects, contractors and builders. We are the factory, so you buy direct. Visit our showrooms in Lahore and Islamabad, hold the tile in your hand, and take a free sample home before you decide."

export const WHERE_WORKS = {
  heading: "Which tile works where?",
  intro: "Most buyers start with one question: where will the tile go? This table is a good starting point.",
  head: ["Space", "What usually works"],
  rows: [
    ["Roof", "Khaprail (barrel) clay roof tiles over a waterproofed slab. They keep top floors cooler in summer."],
    ["Living room and bedroom", "Terracotta floor tiles in 8×8 or 12×12 inch, sealed for a soft matt finish."],
    ["Kitchen and bathroom walls", "Terracotta, ceramic or mosaic wall tiles. Mosaic floor tiles add grip in wet areas."],
    ["Outdoor, driveway and lawn", "Concrete otti and paver tiles, or terracotta outdoor floor tiles for courtyards."],
    ["Boundary walls and facades", "Terracotta jali and cement jali for airflow, shade and privacy."],
    ["Swimming pool", "Swimming pool tiles made for constant water contact."],
  ],
} as const

export const SIZES = {
  heading: "Popular tile sizes",
  head: ["Size", "Best for"],
  rows: [
    ["3×3, 4×4 inch", "Mosaic, borders and small feature panels"],
    ["6×6, 8×8 inch", "Floors, walls and courtyards: the most popular terracotta sizes"],
    ["12×12 inch", "Larger rooms and outdoor floors, with fewer joints"],
    ["6×12, 8×4, 9×3 inch", "Brick-style wall cladding and facade strips"],
  ],
  note: "Need a different size? We make custom sizes and any design to order.",
} as const

export const CHECKLIST = {
  heading: "Before you buy: a quick checklist",
  items: [
    "Measure the area and add about 10% for cutting and breakage.",
    "Ask for a free sample and check it in daylight, on site.",
    "Order the full quantity from one batch, because natural clay varies slightly in shade from batch to batch.",
    "For roofs and outdoor floors, plan sealing and a proper slope for drainage.",
  ],
} as const

export const HOME_FAQS: { q: string; a: string }[] = [
  {
    q: "What is Pak Clay?",
    a: "Pak Clay is a Lahore-based clay and terracotta tile manufacturer. We make clay roof (khaprail) tiles, terracotta floor and wall tiles, jali, brick tiles, stone and industrial tiles, and our workshop has been firing clay since 1982.",
  },
  {
    q: "Are you a manufacturer or a dealer?",
    a: "We are the manufacturer. You buy direct from the factory, with no middleman, and can ask for any colour, size or design to be made to order.",
  },
  {
    q: "Where are your showrooms?",
    a: "Lahore (head office): opposite Packages Mall Gate 2, Walton Road. Islamabad: G-04 Civic Center, Executive Block, Gulberg Greens.",
  },
  {
    q: "Can I get a free sample before ordering?",
    a: "Yes. Message us on WhatsApp with the tile name and your city, or visit a showroom and hold the tile in your hand.",
  },
  {
    q: "How much do the tiles cost?",
    a: "The rate depends on the tile, size, quantity and city. Send the area and the tile you like on WhatsApp and we reply with a quote.",
  },
  {
    q: "Do you supply builders, contractors and architects?",
    a: "Yes. We supply homeowners, architects, contractors and builders, for single rooms and for full projects.",
  },
  {
    q: "Do you deliver across Pakistan and export?",
    a: "We supply all over Pakistan and also export worldwide. Tell us your city or country when you ask for a quote.",
  },
  {
    q: "What tile sizes do you have?",
    a: "Popular sizes run from 3×3 inch mosaic to 12×12 inch floor tiles, plus brick-style strips. We can also make custom sizes to order.",
  },
  {
    q: "How do I contact you?",
    a: "WhatsApp is fastest: +92 300 4617715. You can also call +92 301 6878978 or email info@paktiles.com. We are open Monday to Saturday, 9am to 9pm.",
  },
]
