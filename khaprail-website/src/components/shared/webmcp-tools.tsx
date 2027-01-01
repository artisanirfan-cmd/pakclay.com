import { useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { CONTACT_EMAIL, CONTACT_HOURS, CONTACT_LOCATIONS, CONTACT_PHONES } from "@/lib/contact-info"
import { buildWhatsAppUrl } from "@/lib/whatsapp"

// WebMCP: tools a browser agent can call on this page, registered with
// navigator.modelContext on load. Progressive enhancement: browsers without
// WebMCP skip it silently. Every tool is read-only or just navigates; the
// sample tool only builds a WhatsApp link, it sends nothing.

interface ToolResult {
  content: { type: "text"; text: string }[]
}
interface WebMcpTool {
  name: string
  description: string
  inputSchema: Record<string, unknown>
  annotations?: { readOnlyHint?: boolean }
  execute: (input: Record<string, unknown>) => Promise<ToolResult> | ToolResult
}
interface ModelContext {
  registerTool?: (tool: WebMcpTool) => unknown
  unregisterTool?: (name: string) => void
}

const say = (text: string): ToolResult => ({ content: [{ type: "text", text }] })

export function WebMcpTools() {
  const navigate = useNavigate()

  useEffect(() => {
    const mc = (navigator as Navigator & { modelContext?: ModelContext }).modelContext
    if (!mc || typeof mc.registerTool !== "function") return

    const tools: WebMcpTool[] = [
      {
        name: "search_tiles",
        description: "Search Pak Clay's clay and terracotta tile catalogue and show the results page, for example 'terracotta jali' or 'hexagon'.",
        inputSchema: {
          type: "object",
          properties: { query: { type: "string", description: "Words from the tile name or type" } },
          required: ["query"],
        },
        annotations: { readOnlyHint: true },
        execute: ({ query }) => {
          const q = String(query ?? "").trim()
          if (!q) return say("Give a search word, for example 'terracotta jali'.")
          navigate(`/search?q=${encodeURIComponent(q)}`)
          return say(`Showing tiles matching "${q}".`)
        },
      },
      {
        name: "open_category",
        description: "Open a tile category page by its slug, for example 'brick-tiles', 'kitchen-tiles', 'bathroom-tiles', 'stone-tiles', 'clay-tiles' or 'industrial-tiles'.",
        inputSchema: {
          type: "object",
          properties: { slug: { type: "string", description: "Category slug from the page address /categories/<slug>" } },
          required: ["slug"],
        },
        annotations: { readOnlyHint: true },
        execute: ({ slug }) => {
          const s = String(slug ?? "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "")
          if (!s) return say("Give a category slug.")
          navigate(`/categories/${s}`)
          return say(`Opened /categories/${s}.`)
        },
      },
      {
        name: "get_contact_details",
        description: "Pak Clay's phone numbers, email, WhatsApp, opening hours and showroom addresses.",
        inputSchema: { type: "object", properties: {} },
        annotations: { readOnlyHint: true },
        execute: () =>
          say(
            [
              `Email: ${CONTACT_EMAIL}`,
              ...CONTACT_PHONES.map((p) => `Phone: ${p.display}`),
              ...CONTACT_HOURS.map((h) => `${h.days}: ${h.hours}`),
              ...CONTACT_LOCATIONS.map((l) => `${l.label}: ${l.address}`),
            ].join("\n"),
          ),
      },
      {
        name: "request_sample",
        description: "Get a WhatsApp link to ask Pak Clay for a free tile sample. It does not send anything; the person opens the link and sends the message.",
        inputSchema: {
          type: "object",
          properties: {
            tile_name: { type: "string", description: "The tile wanted, if known" },
            city: { type: "string", description: "The delivery city, if known" },
          },
        },
        annotations: { readOnlyHint: true },
        execute: ({ tile_name, city }) => {
          const tile = typeof tile_name === "string" && tile_name.trim() ? ` the ${tile_name.trim().slice(0, 120)} tile` : " a tile"
          const where = typeof city === "string" && city.trim() ? ` in ${city.trim().slice(0, 60)}` : ""
          return say(`Open this link to send the request: ${buildWhatsAppUrl(`Hi, I'd like to request a free sample of${tile}${where}.`)}`)
        },
      },
    ]

    const registered: string[] = []
    for (const tool of tools) {
      try {
        mc.registerTool?.(tool)
        registered.push(tool.name)
      } catch {
        // A browser that rejects a tool just skips it.
      }
    }
    return () => {
      for (const name of registered) {
        try {
          mc.unregisterTool?.(name)
        } catch {
          // ignore
        }
      }
    }
  }, [navigate])

  return null
}
