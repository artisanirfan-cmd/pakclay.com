import path from "node:path"
import { fileURLToPath } from "node:url"
import express from "express"
import { aiChatHandler } from "./routes/ai-chat.js"
import { generateSummaryHandler } from "./routes/generate-summary.js"
import { sitemapHandler } from "./routes/sitemap.js"
import { imagesHandler } from "./routes/images.js"
import { robotsHandler } from "./routes/robots.js"
import { agentLinkHeaders, llmsHandler, markdownNegotiation, mcpBody, mcpHandler, serverCardHandler } from "./routes/agent.js"
import { createPageHandler } from "./lib/pages.js"
import { legacyRedirectMiddleware } from "./lib/legacy-redirects.js"
import { canonicalHostMiddleware } from "./lib/host.js"
import { startSeoPublisher } from "./lib/blog-publisher.js"
import { startEnsureCategories } from "./lib/ensure-categories.js"

// Production server for khaprail-website, replacing the previous Vercel
// deployment: serves the built Vite app (dist/) as static files, implements
// the two AI routes as real Express endpoints (ported verbatim from the old
// Vercel Functions — see server/routes/ai-chat.ts), generates /sitemap.xml and
// /robots.txt, and serves every HTML page through server/lib/pages.ts
// (prerendered routes, live-checked dynamic routes, canonical redirects, real
// 404s) so React Router's client-side routing keeps working on a full page
// load/refresh at any valid URL.

try {
  process.loadEnvFile()
} catch {
  // No local .env file — fine on the VPS, where real env vars are set
  // directly in the environment (e.g. via the PM2 ecosystem file or the
  // shell) rather than a physical .env file.
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST_DIR = path.resolve(__dirname, "../dist")
const PORT = Number(process.env.PORT) || 3000

const app = express()

// Behind Hostinger's LiteSpeed-managed reverse proxy (hPanel Node.js App
// hosting) — needed so `req.protocol`/`req.ip` reflect the real client,
// not the proxy.
app.set("trust proxy", 1)

app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`)
  next()
})

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" })
})

// Canonical host / scheme (www -> apex 301, noindex for stray hosts). After
// /health so deploy and uptime probes never see a redirect.
// Old-shop URLs first, so they reach their new page in a single redirect.
app.use(legacyRedirectMiddleware)
app.use(canonicalHostMiddleware)

app.all("/sitemap.xml", sitemapHandler)
app.get("/robots.txt", robotsHandler)
// Agent-facing endpoints: llms.txt, MCP server card, the MCP server itself,
// Markdown for agents that ask for it, and the Link header (routes/agent.ts).
app.get("/llms.txt", llmsHandler)
app.get("/.well-known/mcp/server-card.json", serverCardHandler)
app.all("/mcp", mcpBody, mcpHandler)
app.use(agentLinkHeaders)
app.use(markdownNegotiation)
// Product and content photos on our own domain, under SEO file names.
app.use(imagesHandler)

// `express.raw()` (not `express.json()`) buffers the body without parsing
// it — the ported handlers call `request.json()` themselves and return
// their own `invalid_json` error shape on a parse failure, which a JSON
// body-parsing middleware would otherwise short-circuit before the handler
// ever runs.
app.all("/api/ai-chat", express.raw({ type: "*/*", limit: "2mb" }), aiChatHandler)
app.all("/api/ai/generate-summary", express.raw({ type: "*/*", limit: "1mb" }), generateSummaryHandler)

// Cache policy (Lighthouse "efficient cache lifetimes"): Vite emits every JS/
// CSS/image under /assets/ with a content hash in the filename, so those are
// immutable for a year; the self-hosted fonts and icons have fixed filenames
// so they get 30 days; HTML (incl. the prerendered per-route pages) must
// always revalidate so a redeploy is visible immediately (ETag -> 304).
//
// Pages are NOT served by express.static (`index: false`, `redirect: false`):
// its default turns /products into a 301 to /products/, which contradicted the
// canonical URL. lib/pages.ts serves the prerendered HTML at the no-slash URL.
app.use((req, res, next) => {
  // The build output's own index.html / shell copies are internal files, not
  // pages: /index.html and /x/index.html 301 to the canonical route, and the
  // clean shell used for fallbacks is never public.
  if (req.method === "GET" || req.method === "HEAD") {
    if (req.path === "/_shell.html") {
      res.status(404).type("text/plain").send("Not found")
      return
    }
    if (/\/index\.html$/i.test(req.path)) {
      const target = req.path.replace(/\/index\.html$/i, "") || "/"
      const i = req.originalUrl.indexOf("?")
      res.redirect(301, i === -1 ? target : target + req.originalUrl.slice(i))
      return
    }
  }
  next()
})
app.use(
  express.static(DIST_DIR, {
    index: false,
    redirect: false,
    setHeaders(res, filePath) {
      const normalized = filePath.split(path.sep).join("/")
      if (normalized.includes("/dist/assets/")) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable")
      } else if (/\.(?:otf|ttf|woff2?|png|jpe?g|webp|avif|svg|ico)$/i.test(normalized)) {
        res.setHeader("Cache-Control", "public, max-age=2592000")
      } else if (/\.html$/i.test(normalized)) {
        res.setHeader("Cache-Control", "no-cache")
      } else if (/\.(?:txt|xml)$/i.test(normalized)) {
        res.setHeader("Cache-Control", "public, max-age=3600")
      }
    },
  }),
)

// HTML pages: prerendered routes, live-checked dynamic routes, real 404s,
// canonical redirects, noindex for /admin and /search — see lib/pages.ts.
app.use(createPageHandler(DIST_DIR))

app.listen(PORT, () => {
  console.log(`[server] khaprail-website listening on port ${PORT}`)
  startSeoPublisher()
  startEnsureCategories()
})
