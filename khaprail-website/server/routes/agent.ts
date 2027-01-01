import type { NextFunction, Request, Response } from "express"
import express from "express"
import { BRAND_INTRO, DIFFERENCE, HOW_IT_WORKS, OUR_VALUES, RANGES } from "../../src/lib/about-content.js"
import { CONTACT_EMAIL, CONTACT_HOURS, CONTACT_LOCATIONS, CONTACT_PHONES } from "../../src/lib/contact-info.js"
import { CHECKLIST, GUIDE_INTRO, GUIDE_TITLE, HOME_FAQS, SIZES, WHERE_WORKS } from "../../src/lib/home-guide-content.js"
import { ABOUT_LINK, LEGAL_LINKS } from "../../src/lib/nav-links.js"
import { SOCIAL_URLS } from "../../src/lib/social-urls.js"
import { TERMS_INTRO, TERMS_SECTIONS, TERMS_UPDATED } from "../../src/lib/terms-content.js"
import { getSiteUrl } from "../lib/site.js"

// Everything an AI agent needs to read or use pakclay.com without a browser:
//   /llms.txt                          site summary + key pages
//   Accept: text/markdown              Markdown version of the main pages
//   Link response header               points agents at llms.txt, the MCP card, the sitemap
//   /.well-known/mcp/server-card.json  MCP Server Card (SEP-1649)
//   POST /mcp                          a small read-only MCP server (Streamable HTTP, JSON-RPC)
// All of it is built from the same data modules the website uses, so the
// numbers, addresses and wording can never drift from the pages.

const SERVER_VERSION = "1.0.0"
const PROTOCOL_VERSION = "2025-06-18"
const WHATSAPP = "https://wa.me/923004617715"

// ------------------------------------------------------------------ helpers

const table = (head: readonly string[], rows: readonly (readonly string[])[]): string =>
  [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n")

function contactMarkdown(): string {
  return [
    `- Email: [${CONTACT_EMAIL}](mailto:${CONTACT_EMAIL})`,
    ...CONTACT_PHONES.map((p) => `- Phone: [${p.display}](${p.href})`),
    `- WhatsApp: [${CONTACT_PHONES[0].display}](${WHATSAPP})`,
    ...CONTACT_LOCATIONS.map((l) => `- ${l.label}: ${l.address}`),
    ...CONTACT_HOURS.map((h) => `- ${h.days}: ${h.hours}`),
  ].join("\n")
}

const rangesMarkdown = (site: string): string =>
  RANGES.map((r) => `- [${r.name}](${site}/categories/${r.slug}): ${r.blurb}`).join("\n")

// ------------------------------------------------------------ Markdown pages

function markdownFor(pathname: string): string | null {
  const site = getSiteUrl()
  switch (pathname) {
    case "/":
      return [
        "# Pak Clay: clay and terracotta tile manufacturer in Lahore",
        "",
        BRAND_INTRO,
        "",
        "## Tile ranges",
        rangesMarkdown(site),
        "",
        `## ${GUIDE_TITLE}`,
        GUIDE_INTRO,
        "",
        `### ${WHERE_WORKS.heading}`,
        table(WHERE_WORKS.head, WHERE_WORKS.rows),
        "",
        `### ${SIZES.heading}`,
        table(SIZES.head, SIZES.rows),
        SIZES.note,
        "",
        `### ${CHECKLIST.heading}`,
        ...CHECKLIST.items.map((i, n) => `${n + 1}. ${i}`),
        "",
        "## Questions and answers",
        ...HOME_FAQS.flatMap((f) => [`**${f.q}**`, f.a, ""]),
        "## Contact",
        contactMarkdown(),
        "",
        `More: [About](${site}/about), [Contact](${site}/contact), [Terms of use](${site}/terms), [llms.txt](${site}/llms.txt)`,
        "",
      ].join("\n")
    case "/about":
      return [
        "# About Pak Clay",
        "",
        BRAND_INTRO,
        "",
        "## The Pak Clay difference",
        ...DIFFERENCE.map((d) => `- **${d.title}.** ${d.body}`),
        "",
        "## What we stand for",
        ...OUR_VALUES.map((d) => `- **${d.title}.** ${d.body}`),
        "",
        "## What we make",
        rangesMarkdown(site),
        "",
        "## How it works",
        ...HOW_IT_WORKS.map((d, i) => `${i + 1}. **${d.title}.** ${d.body}`),
        "",
      ].join("\n")
    case "/contact":
      return ["# Contact Pak Clay", "", "WhatsApp is the fastest way to reach us for samples and quotes.", "", contactMarkdown(), ""].join("\n")
    case "/terms":
      return [
        "# Terms of Use",
        "",
        `Last updated ${TERMS_UPDATED}`,
        "",
        TERMS_INTRO,
        "",
        ...TERMS_SECTIONS.flatMap((t) => [`## ${t.title}`, ...t.body, ""]),
      ].join("\n")
    default:
      return null
  }
}

/** True when the request asks for Markdown and prefers it to HTML. */
function wantsMarkdown(req: Request): boolean {
  const accept = String(req.headers.accept ?? "")
  const md = accept.search(/text\/markdown/i)
  if (md === -1) return false
  const html = accept.search(/text\/html/i)
  return html === -1 || md < html
}

/** Serves Markdown instead of HTML when an agent asks for it (Accept: text/markdown). */
export function markdownNegotiation(req: Request, res: Response, next: NextFunction): void {
  if ((req.method !== "GET" && req.method !== "HEAD") || !wantsMarkdown(req)) return next()
  const pathname = req.path.length > 1 ? req.path.replace(/\/+$/, "") : req.path
  const body = markdownFor(pathname)
  if (!body) return next()
  res
    .status(200)
    .type("text/markdown; charset=utf-8")
    .set("Vary", "Accept")
    .set("Cache-Control", "public, max-age=600")
    .set("x-markdown-tokens", String(Math.ceil(body.length / 4)))
    .send(req.method === "HEAD" ? undefined : body)
}

/** RFC 8288 Link header on every page response, plus Vary: Accept where Markdown is offered. */
export function agentLinkHeaders(req: Request, res: Response, next: NextFunction): void {
  if ((req.method === "GET" || req.method === "HEAD") && !/\.[a-z0-9]{2,5}$/i.test(req.path) && !req.path.startsWith("/api/")) {
    res.append(
      "Link",
      [
        `</llms.txt>; rel="describedby"; type="text/plain"`,
        `</.well-known/mcp/server-card.json>; rel="mcp-server-card"; type="application/json"`,
        `</sitemap.xml>; rel="sitemap"; type="application/xml"`,
        ...(markdownFor(req.path.length > 1 ? req.path.replace(/\/+$/, "") : req.path) ? [`<${req.path}>; rel="alternate"; type="text/markdown"`] : []),
      ].join(", "),
    )
    res.append("Vary", "Accept")
  }
  next()
}

// ---------------------------------------------------------------- Supabase

const base = () => process.env.VITE_SUPABASE_URL
const key = () => process.env.VITE_SUPABASE_PUBLISHABLE_KEY

async function rest<T>(query: string): Promise<T[] | null> {
  if (!base() || !key()) return null
  try {
    const res = await fetch(`${base()}/rest/v1/${query}`, {
      headers: { apikey: key()!, Authorization: `Bearer ${key()}` },
      signal: AbortSignal.timeout(4000),
    })
    return res.ok ? ((await res.json()) as T[]) : null
  } catch {
    return null
  }
}

interface Cat { name: string; slug: string; parent_id: string | null; id: string }
async function categories(): Promise<Cat[] | null> {
  return rest<Cat>("categories?select=id,name,slug,parent_id&order=sort_order.asc")
}

// ---------------------------------------------------------------- llms.txt

let llmsCache: { text: string; expires: number } | null = null

export async function llmsHandler(_req: Request, res: Response): Promise<void> {
  if (!llmsCache || llmsCache.expires < Date.now()) {
    const site = getSiteUrl()
    const cats = await categories()
    const roots = cats ? cats.filter((c) => !c.parent_id) : []
    const lines = [
      "# Pak Clay (pakclay.com)",
      "",
      `> ${BRAND_INTRO}`,
      "",
      "Pak Clay is a catalogue and enquiry site, not an online shop: there is no checkout. Prices are given as a quote on request. Samples, quotes and orders are arranged on WhatsApp, by phone or at a showroom.",
      "",
      "## Key pages",
      `- [Home](${site}/): ranges, buying guide and FAQ`,
      `- [About](${site}/about): who we are and why buy direct`,
      `- [All categories](${site}/categories): every tile range`,
      `- [All products](${site}/products): the full catalogue, filterable`,
      `- [Blog](${site}/blog): tile guides and price guides`,
      `- [Downloads](${site}/downloads): catalogue and spec sheets (PDF)`,
      `- [Contact](${site}/contact): phone, email, WhatsApp, showrooms`,
      `- [Terms of use](${site}/terms)`,
      "",
      "## Tile ranges",
      ...(roots.length > 0
        ? roots.map((c) => `- [${c.name}](${site}/categories/${c.slug})`)
        : RANGES.map((r) => `- [${r.name}](${site}/categories/${r.slug}): ${r.blurb}`)),
      "",
      "## Contact",
      contactMarkdown(),
      "",
      "## For agents",
      `- Markdown: request any of /, /about, /contact or /terms with \`Accept: text/markdown\``,
      `- MCP server (read-only, Streamable HTTP): ${site}/mcp, described at ${site}/.well-known/mcp/server-card.json`,
      `- Sitemap: ${site}/sitemap.xml`,
      "",
      "## Profiles",
      ...SOCIAL_URLS.map((s) => `- [${s.label}](${s.url})`),
      "",
      "## Optional",
      ...[ABOUT_LINK, ...LEGAL_LINKS].map((l) => `- [${l.label}](${site}${l.to})`),
      "",
    ]
    llmsCache = { text: lines.join("\n"), expires: Date.now() + 10 * 60 * 1000 }
  }
  res.status(200).type("text/plain; charset=utf-8").set("Cache-Control", "public, max-age=600").send(llmsCache.text)
}

// ------------------------------------------------------------- MCP server

const TOOLS = [
  {
    name: "list_categories",
    title: "List tile categories",
    description: "List Pak Clay's tile categories and subcategories with their page URLs.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "search_products",
    title: "Search tiles",
    description: "Search Pak Clay's tile catalogue by name, for example 'terracotta jali' or 'hexagon'. Returns names, sizes and page URLs.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words from the tile name", minLength: 2 },
        limit: { type: "integer", description: "How many results, 1 to 20 (default 10)", minimum: 1, maximum: 20 },
      },
      required: ["query"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_contact_details",
    title: "Contact details",
    description: "Phone, email, WhatsApp, opening hours and both showroom addresses.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "request_sample",
    title: "Request a free sample",
    description: "Returns a ready-made WhatsApp link to ask Pak Clay for a free tile sample. It does not send anything; the person opens the link and sends the message.",
    inputSchema: {
      type: "object",
      properties: {
        tile_name: { type: "string", description: "The tile wanted, if known" },
        city: { type: "string", description: "The delivery city, if known" },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
] as const

type Json = Record<string, unknown>
const text = (t: string, isError = false) => ({ content: [{ type: "text", text: t }], ...(isError ? { isError: true } : {}) })

async function callTool(name: string, args: Json): Promise<ReturnType<typeof text>> {
  const site = getSiteUrl()
  switch (name) {
    case "list_categories": {
      const cats = await categories()
      if (!cats) return text(RANGES.map((r) => `${r.name}: ${site}/categories/${r.slug}`).join("\n"))
      const kids = (id: string | null) => cats.filter((c) => c.parent_id === id)
      const lines: string[] = []
      const walk = (parent: string | null, depth: number) =>
        kids(parent).forEach((c) => {
          lines.push(`${"  ".repeat(depth)}- ${c.name}: ${site}/categories/${c.slug}`)
          walk(c.id, depth + 1)
        })
      walk(null, 0)
      return text(lines.join("\n"))
    }
    case "search_products": {
      const q = String(args.query ?? "").replace(/[*,()%\\]/g, " ").trim()
      if (q.length < 2) return text("Give a search query of at least 2 characters.", true)
      const limit = Math.min(20, Math.max(1, Number(args.limit) || 10))
      const rows = await rest<{ name: string; slug: string; size: string | null }>(
        `products?select=name,slug,size&name=ilike.*${encodeURIComponent(q)}*&order=created_at.desc&limit=${limit}`,
      )
      if (!rows) return text("The catalogue could not be reached right now. Try again shortly, or browse " + site + "/products", true)
      if (rows.length === 0) return text(`No tiles found for "${q}". Browse ${site}/products or ask on WhatsApp ${WHATSAPP}.`)
      return text(rows.map((r) => `- ${r.name}${r.size ? ` (${r.size})` : ""}: ${site}/products/${r.slug}`).join("\n"))
    }
    case "get_contact_details":
      return text(contactMarkdown())
    case "request_sample": {
      const tile = typeof args.tile_name === "string" && args.tile_name.trim() ? ` the ${args.tile_name.trim().slice(0, 120)} tile` : " a tile"
      const city = typeof args.city === "string" && args.city.trim() ? ` in ${args.city.trim().slice(0, 60)}` : ""
      const msg = `Hi, I'd like to request a free sample of${tile}${city}.`
      return text(`Open this link to send the request on WhatsApp: ${WHATSAPP}?text=${encodeURIComponent(msg)}`)
    }
    default:
      return text(`Unknown tool: ${name}`, true)
  }
}

async function rpc(msg: Json): Promise<Json | null> {
  const id = msg.id as string | number | undefined
  const ok = (result: unknown): Json => ({ jsonrpc: "2.0", id, result })
  const fail = (code: number, message: string): Json => ({ jsonrpc: "2.0", id, error: { code, message } })
  if (typeof msg.method !== "string") return id === undefined ? null : fail(-32600, "Invalid request")
  if (id === undefined) return null // a notification needs no reply
  switch (msg.method) {
    case "initialize": {
      const asked = (msg.params as Json | undefined)?.protocolVersion
      return ok({
        protocolVersion: typeof asked === "string" ? asked : PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "pakclay", title: "Pak Clay", version: SERVER_VERSION },
        instructions: "Read-only access to Pak Clay's tile catalogue and contact details. Orders and quotes are arranged on WhatsApp.",
      })
    }
    case "ping":
      return ok({})
    case "tools/list":
      return ok({ tools: TOOLS })
    case "tools/call": {
      const p = (msg.params ?? {}) as Json
      if (typeof p.name !== "string" || !TOOLS.some((t) => t.name === p.name)) return fail(-32602, `Unknown tool: ${String(p.name)}`)
      return ok(await callTool(p.name, (p.arguments ?? {}) as Json))
    }
    default:
      return fail(-32601, `Method not found: ${msg.method}`)
  }
}

const cors = (res: Response) =>
  res
    .set("Access-Control-Allow-Origin", "*")
    .set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
    .set("Access-Control-Allow-Headers", "Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version")

export const mcpBody = express.json({ limit: "100kb" })

export async function mcpHandler(req: Request, res: Response): Promise<void> {
  cors(res)
  if (req.method === "OPTIONS") {
    res.status(204).end()
    return
  }
  if (req.method !== "POST") {
    res.status(405).set("Allow", "POST, OPTIONS").json({ jsonrpc: "2.0", error: { code: -32000, message: "Use POST with a JSON-RPC message." }, id: null })
    return
  }
  const body = req.body as unknown
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => rpc((m ?? {}) as Json)))).filter((r): r is Json => r !== null)
    if (out.length === 0) res.status(202).end()
    else res.status(200).json(out)
    return
  }
  if (!body || typeof body !== "object") {
    res.status(400).json({ jsonrpc: "2.0", error: { code: -32700, message: "Parse error" }, id: null })
    return
  }
  const out = await rpc(body as Json)
  if (!out) res.status(202).end()
  else res.status(200).json(out)
}

// ------------------------------------------------------------ Server Card

export function serverCardHandler(_req: Request, res: Response): void {
  const site = getSiteUrl()
  cors(res)
  res
    .status(200)
    .type("application/json; charset=utf-8")
    .set("Cache-Control", "public, max-age=3600")
    .json({
      $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
      name: "pakclay",
      title: "Pak Clay",
      version: SERVER_VERSION,
      description: "Read-only access to the Pak Clay clay and terracotta tile catalogue: categories, product search, contact details and a WhatsApp sample-request link.",
      protocolVersion: PROTOCOL_VERSION,
      serverInfo: { name: "pakclay", title: "Pak Clay", version: SERVER_VERSION },
      websiteUrl: `${site}/`,
      documentationUrl: `${site}/llms.txt`,
      iconUrl: `${site}/favicon-512x512.png`,
      endpoint: `${site}/mcp`,
      url: `${site}/mcp`,
      transport: { type: "streamable-http", endpoint: `${site}/mcp`, url: `${site}/mcp` },
      remotes: [{ type: "streamable-http", url: `${site}/mcp` }],
      authentication: { required: false, schemes: [] },
      capabilities: { tools: { listChanged: false }, resources: null, prompts: null },
      tools: TOOLS.map((t) => ({ name: t.name, title: t.title, description: t.description, inputSchema: t.inputSchema })),
    })
}
