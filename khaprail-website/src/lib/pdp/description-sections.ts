// Splits a product description (Markdown, as written by the product SEO packs
// in content/products/seo/*.json) into the cards of the PDP "story" section:
// the opening paragraph(s) become the lead statement, every `## Heading`
// becomes its own card. A "Where it works"-style section whose list items
// start with **bold** text is turned into use-case tiles. Descriptions with
// no headings (older plain-text copy) come back as a lead only, so the page
// still renders one clean card. Nothing is invented: every word shown comes
// from the description itself.

export interface UseTile {
  title: string
  text: string
}

export interface DescriptionSection {
  id: string
  title: string
  /** Markdown body (without the tiles' list items when tiles were extracted). */
  markdown: string
  tiles: UseTile[]
}

export interface SplitDescription {
  lead: string
  sections: DescriptionSection[]
}

const USE_TITLE = /where|use|works|best for|suits|application/i
// "- **Garden boundary wall design** around a lawn…" / "- **Bathroom floors and shower areas**, where…"
const TILE_ITEM = /^\s*[-*]\s+\*\*(.+?)\*\*\s*[,:.–—-]?\s*(.*)$/

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "section"
  )
}

function capitalise(text: string): string {
  const t = text.trim()
  return t ? t[0].toUpperCase() + t.slice(1) : t
}

function extractTiles(body: string): { tiles: UseTile[]; rest: string } {
  const lines = body.split("\n")
  const listLines = lines.filter((l) => /^\s*[-*]\s+/.test(l))
  if (listLines.length < 2 || listLines.length > 6 || !listLines.every((l) => TILE_ITEM.test(l))) {
    return { tiles: [], rest: body }
  }
  const tiles = listLines.map((l) => {
    const m = l.match(TILE_ITEM)!
    // Inline markdown links inside a tile are flattened to their text.
    const text = m[2].replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\.$/, "")
    return { title: m[1].replace(/[:.,]$/, ""), text: capitalise(text) }
  })
  const rest = lines
    .filter((l) => !/^\s*[-*]\s+/.test(l))
    .join("\n")
    .trim()
  return { tiles, rest }
}

export function splitDescription(markdown: string | null | undefined): SplitDescription {
  const source = (markdown ?? "").replace(/\r\n/g, "\n").trim()
  if (!source) return { lead: "", sections: [] }

  const parts = source.split(/^##\s+(.+)$/m)
  const lead = parts[0].trim()
  const sections: DescriptionSection[] = []
  const usedIds = new Set<string>(["about", "specs", "faq"])

  for (let i = 1; i < parts.length; i += 2) {
    const title = parts[i].trim()
    const body = (parts[i + 1] ?? "").trim()
    if (!title && !body) continue
    let id = slugify(title)
    while (usedIds.has(id)) id = `${id}-x`
    usedIds.add(id)
    const { tiles, rest } = USE_TITLE.test(title) ? extractTiles(body) : { tiles: [], rest: body }
    sections.push({ id, title, markdown: rest, tiles })
  }

  return { lead, sections }
}
