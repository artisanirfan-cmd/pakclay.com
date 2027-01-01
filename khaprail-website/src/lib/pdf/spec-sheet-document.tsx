import { Document, Image, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer"
import type { ReactNode } from "react"
import { WHATSAPP_DISPLAY_NUMBER, buildWhatsAppUrl, buildSampleRequestMessage } from "@/lib/whatsapp"
import { PDF_COLORS } from "@/lib/pdf/brand"

const SITE = "https://pakclay.com"

const C = {
  ...PDF_COLORS,
  navy: "#1E293B",
  tint: "#F1F5F9",
  white: "#FFFFFF",
}

const styles = StyleSheet.create({
  page: { paddingTop: 0, paddingBottom: 62, paddingHorizontal: 0, fontSize: 10.5, color: C.foreground, fontFamily: "Helvetica", lineHeight: 1.45 },
  // Header band
  band: { backgroundColor: C.navy, paddingHorizontal: 36, paddingVertical: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brand: { fontSize: 19, fontWeight: 700, color: C.white, letterSpacing: 0.5, lineHeight: 1.1 },
  brandSub: { fontSize: 8.5, color: "#CBD5E1", marginTop: 5, lineHeight: 1.2 },
  docType: { fontSize: 9, color: "#CBD5E1", textAlign: "right" },
  docTypeStrong: { fontSize: 11, fontWeight: 700, color: C.white, textAlign: "right", marginBottom: 2 },
  accent: { height: 3, backgroundColor: C.primary },
  body: { paddingHorizontal: 36, paddingTop: 22 },
  // Title
  category: { fontSize: 9.5, fontWeight: 700, color: C.primary, marginBottom: 4 },
  title: { fontSize: 25, fontWeight: 700, lineHeight: 1.15, color: C.navy },
  lead: { marginTop: 8, fontSize: 11.5, color: "#334155", lineHeight: 1.5, maxWidth: 500 },
  // Photo + specs
  top: { flexDirection: "row", marginTop: 18 },
  photoCol: { width: 236, marginRight: 22 },
  photoMain: { width: 236, height: 236, borderRadius: 6, objectFit: "cover", backgroundColor: C.tint },
  photoEmpty: { width: 236, height: 236, borderRadius: 6, backgroundColor: C.tint, alignItems: "center", justifyContent: "center" },
  photoEmptyText: { fontSize: 9, color: C.muted },
  thumbs: { flexDirection: "row", marginTop: 8 },
  thumb: { width: 72, height: 72, borderRadius: 4, objectFit: "cover", marginRight: 10 },
  specCol: { flex: 1 },
  h2: { fontSize: 12.5, fontWeight: 700, color: C.navy, marginBottom: 6 },
  specHead: { fontSize: 12.5, fontWeight: 700, color: C.navy, marginBottom: 8, paddingBottom: 6, borderBottomWidth: 2, borderBottomColor: C.primary },
  specRow: { flexDirection: "row", paddingVertical: 6, paddingHorizontal: 8 },
  specRowAlt: { backgroundColor: C.tint },
  specLabel: { width: 104, color: C.muted, fontSize: 9.5 },
  specValue: { flex: 1, fontWeight: 700, color: C.navy, fontSize: 10 },
  // Text sections
  section: { marginTop: 16 },
  sectionHead: { fontSize: 13, fontWeight: 700, color: C.navy, marginBottom: 5, paddingLeft: 8, borderLeftWidth: 3, borderLeftColor: C.primary },
  para: { marginBottom: 5, color: "#334155" },
  bullet: { flexDirection: "row", marginBottom: 3, paddingLeft: 4 },
  bulletDot: { width: 12, color: C.primary, fontWeight: 700 },
  bulletText: { flex: 1, color: "#334155" },
  bold: { fontWeight: 700, color: C.navy },
  link: { color: C.primary, textDecoration: "underline" },
  // Visit / sample panel
  panel: { marginTop: 18, padding: 14, borderRadius: 6, backgroundColor: C.tint, borderLeftWidth: 4, borderLeftColor: C.primary },
  cta: { marginTop: 8, alignSelf: "flex-start", backgroundColor: C.primary, color: C.white, fontWeight: 700, fontSize: 10.5, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, textDecoration: "none" },
  note: { marginTop: 14, fontSize: 8.5, color: C.muted },
  // Footer
  footer: { position: "absolute", top: 794, left: 36, right: 36, paddingTop: 8, borderTopWidth: 1, borderTopColor: C.border, fontSize: 8.5, color: C.muted, textAlign: "center" },
})

// The fields a spec sheet needs — a narrower shape than the full PDP
// `ProductDetail`, so the Downloads page can build sheets for every product
// from one lightweight list query.
export interface SpecSheetProduct {
  name: string
  slug: string
  size: string | null
  thickness: string | null
  finish: string | null
  country_of_origin: string
  brand: string | null
  merchant: string | null
  sku: string | null
  availability: string | null
  manufacturer: string | null
  category_name: string | null
  description: string | null
  /** Photos to show, cover first (plain Storage/site URLs — the button turns them into PDF-ready images). */
  cover_image_url?: string | null
  gallery_urls?: string[]
  /** Filter attributes (colour, material, shape ...) — one spec row per type. */
  attributes?: { attribute_type: string; value: string }[]
}

interface SpecSheetDocumentProps {
  product: SpecSheetProduct
  /** JPEG data URIs, main photo first (see lib/pdf/pdf-images.ts). May be empty. */
  images?: string[]
}

// ── Description markdown → PDF blocks ──────────────────────────────────────
// Product copy is stored as light markdown ("## heading", "- bullet", **bold**,
// [text](url)). The old sheet printed those symbols literally; this renders
// them as real headings, bullets, bold and links.

type Block =
  | { kind: "h"; text: string }
  | { kind: "p"; text: string }
  | { kind: "li"; text: string }

function parseBlocks(markdown: string): Block[] {
  const blocks: Block[] = []
  let para: string[] = []
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") })
    para = []
  }
  for (const raw of markdown.replace(/\r/g, "").split("\n")) {
    const line = raw.trim()
    if (!line) flush()
    else if (/^#{1,6}\s+/.test(line)) {
      flush()
      blocks.push({ kind: "h", text: line.replace(/^#{1,6}\s+/, "") })
    } else if (/^[-*]\s+/.test(line)) {
      flush()
      blocks.push({ kind: "li", text: line.replace(/^[-*]\s+/, "") })
    } else para.push(line)
  }
  flush()
  return blocks
}

function absoluteUrl(href: string): string {
  return /^https?:\/\//i.test(href) ? href : `${SITE}${href.startsWith("/") ? "" : "/"}${href}`
}

/** Inline **bold**, [text](link) and `code` → nested <Text>/<Link>. */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    if (m[1] !== undefined) out.push(<Text key={i++} style={styles.bold}>{m[1]}</Text>)
    else out.push(<Link key={i++} src={absoluteUrl(m[3])} style={styles.link}>{m[2]}</Link>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

const plain = (text: string) => text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")

// The description's "visit us" section becomes the closing call-to-action panel.
const isVisitHeading = (t: string) => /see it|before you order|visit|showroom/i.test(t)

interface Section {
  title: string | null
  blocks: Block[]
}

function toSections(blocks: Block[]): { lead: string | null; sections: Section[] } {
  let lead: string | null = null
  const sections: Section[] = []
  let cur: Section | null = null
  for (const b of blocks) {
    if (b.kind === "h") {
      cur = { title: plain(b.text), blocks: [] }
      sections.push(cur)
    } else if (!cur) {
      if (lead === null && b.kind === "p") lead = b.text
      else {
        cur = { title: null, blocks: [b] }
        sections.push(cur)
      }
    } else cur.blocks.push(b)
  }
  return { lead, sections }
}

function BlockView({ block, after }: { block: Block; after?: Block }) {
  if (block.kind === "li")
    return (
      <View style={styles.bullet} wrap={false}>
        <Text style={styles.bulletDot}>•</Text>
        <Text style={styles.bulletText}>{inline(block.text)}</Text>
      </View>
    )
  if (block.kind === "p") return <Text style={[styles.para, after?.kind === "li" ? { marginTop: 5 } : {}]}>{inline(block.text)}</Text>
  return null
}

// Branded downloadable spec sheet (05-PDP-SPEC.md). One template for every
// product: header band, title, photo + specification table, the product copy
// laid out as sections, and a closing "see it / get a sample" panel.
export function SpecSheetDocument({ product, images = [] }: SpecSheetDocumentProps) {
  const attributeRows: [string, string][] = Object.entries(
    (product.attributes ?? []).reduce<Record<string, string[]>>((acc, a) => {
      ;(acc[a.attribute_type] ??= []).push(a.value)
      return acc
    }, {}),
  ).map(([type, values]) => [type.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), values.join(", ")])

  const rows: [string, string | null][] = [
    ["Size", product.size],
    ["Thickness", product.thickness],
    ["Finish", product.finish],
    ...attributeRows,
    ["Category", product.category_name],
    ["Brand", product.brand],
    ["Manufacturer", product.manufacturer],
    ["Country of origin", product.country_of_origin],
    ["SKU", product.sku],
    ["Availability", product.availability],
    ["Sold by", product.merchant],
  ]
  const specRows = rows.filter((r): r is [string, string] => !!r[1])

  const { lead, sections } = toSections(product.description ? parseBlocks(product.description) : [])
  const visit = sections.find((s) => s.title && isVisitHeading(s.title))
  const body = sections.filter((s) => s !== visit)
  const [main, ...thumbs] = images

  return (
    <Document title={`${product.name} — Spec Sheet`} author="Pak Clay" subject="Product specification sheet">
      <Page size="A4" style={styles.page}>
        <View style={styles.band} fixed>
          <View>
            <Text style={styles.brand}>PAKCLAY.COM</Text>
            <Text style={styles.brandSub}>Clay and terracotta tile manufacturer · Est. 1982 · Lahore, Pakistan</Text>
          </View>
          <View>
            <Text style={styles.docTypeStrong}>Product Spec Sheet</Text>
            <Text style={styles.docType}>{product.name}</Text>
          </View>
        </View>
        <View style={styles.accent} fixed />

        <View style={styles.body}>
          {product.category_name && <Text style={styles.category}>{product.category_name}</Text>}
          <Text style={styles.title}>{product.name}</Text>
          {lead && <Text style={styles.lead}>{inline(lead)}</Text>}

          <View style={styles.top} wrap={false}>
            <View style={styles.photoCol}>
              {main ? (
                <Image src={main} style={styles.photoMain} />
              ) : (
                <View style={styles.photoEmpty}>
                  <Text style={styles.photoEmptyText}>Photo available on request</Text>
                </View>
              )}
              {thumbs.length > 0 && (
                <View style={styles.thumbs}>
                  {thumbs.slice(0, 3).map((src, i) => (
                    <Image key={i} src={src} style={styles.thumb} />
                  ))}
                </View>
              )}
            </View>
            <View style={styles.specCol}>
              <Text style={styles.specHead}>Specifications</Text>
              {specRows.map(([label, value], i) => (
                <View key={label} style={[styles.specRow, i % 2 === 1 ? styles.specRowAlt : {}]}>
                  <Text style={styles.specLabel}>{label}</Text>
                  <Text style={styles.specValue}>{value}</Text>
                </View>
              ))}
            </View>
          </View>

          {body.map((section, i) => (
            <View key={i} style={styles.section} wrap={section.blocks.length > 9}>
              {section.title && <Text style={styles.sectionHead}>{section.title}</Text>}
              {section.blocks.map((b, j) => (
                <BlockView key={j} block={b} after={section.blocks[j - 1]} />
              ))}
            </View>
          ))}

          <View style={styles.panel} wrap={false}>
            <Text style={styles.h2}>{visit?.title ?? "See it before you order"}</Text>
            {visit ? (
              visit.blocks.map((b, j) => <BlockView key={j} block={b} />)
            ) : (
              <Text style={styles.para}>
                Ask for a free sample on WhatsApp to check the colour, then send your area, use and city for a quote.
              </Text>
            )}
            <Link src={buildWhatsAppUrl(buildSampleRequestMessage(product.name))} style={styles.cta}>
              Request a free sample on WhatsApp
            </Link>
          </View>

          <Text style={styles.note}>
            Natural clay varies slightly in shade from tile to tile and batch to batch. Confirm size, thickness and
            finish with us before ordering.
          </Text>
        </View>

        <Text
          style={styles.footer}
          fixed
          render={({ pageNumber, totalPages }) =>
            `pakclay.com   |   WhatsApp ${WHATSAPP_DISPLAY_NUMBER}   |   Page ${pageNumber} of ${totalPages}`
          }
        />
      </Page>
    </Document>
  )
}
