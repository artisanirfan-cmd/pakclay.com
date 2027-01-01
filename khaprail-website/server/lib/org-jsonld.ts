import { CONTACT_EMAIL, CONTACT_HOURS, CONTACT_LOCATIONS, CONTACT_PHONES } from "../../src/lib/contact-info.js"
import { RANGES } from "../../src/lib/about-content.js"
import { SOCIAL_URLS } from "../../src/lib/social-urls.js"
import { getSiteUrl } from "./site.js"

// Structured data for the homepage HTML that crawlers and AI agents read
// without running JavaScript: the business (Organization + LocalBusiness with
// both showrooms), the website (with a search action) and the six ranges.
// Same real data as the client-side nodes in src/lib/seo/organization.ts.

function postalAddress(address: string) {
  const parts = address.replace(/\.$/, "").split(",").map((p) => p.trim()).filter(Boolean)
  const country = parts.pop()
  const locality = parts.pop()
  return {
    "@type": "PostalAddress",
    streetAddress: parts.join(", "),
    addressLocality: locality,
    addressCountry: country === "Pakistan" ? "PK" : country,
  }
}

const DAYS: Record<string, string[]> = {
  "Monday – Saturday": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  Sunday: ["Sunday"],
}
const to24 = (t: string): string => {
  const m = /^(\d{1,2})(am|pm)$/i.exec(t.trim())
  if (!m) return t
  const hour = (Number(m[1]) % 12) + (m[2].toLowerCase() === "pm" ? 12 : 0)
  return `${String(hour).padStart(2, "0")}:00`
}

export function siteJsonLd(): unknown[] {
  const site = getSiteUrl()
  const orgId = `${site}/#organization`
  const phones = CONTACT_PHONES.map((p) => p.display)
  const organization = {
    "@context": "https://schema.org",
    "@type": ["Organization", "LocalBusiness"],
    "@id": orgId,
    name: "Pak Clay",
    alternateName: "PAKCLAY.COM",
    description:
      "Pak Clay is a direct clay and terracotta tile manufacturer in Lahore, making tiles since 1982. Buy from the factory and customise any colour or design.",
    url: `${site}/`,
    logo: { "@type": "ImageObject", url: `${site}/favicon-512x512.png`, width: 512, height: 512 },
    image: `${site}/favicon-512x512.png`,
    foundingDate: "1982",
    email: CONTACT_EMAIL,
    telephone: phones[0],
    address: postalAddress(CONTACT_LOCATIONS[0].address),
    location: CONTACT_LOCATIONS.map((l) => ({
      "@type": "Place",
      name: `Pak Clay ${l.label.replace(/\s*\[.*\]/, "")}`,
      address: postalAddress(l.address),
    })),
    contactPoint: CONTACT_PHONES.map((p) => ({
      "@type": "ContactPoint",
      telephone: p.display,
      email: CONTACT_EMAIL,
      contactType: "customer service",
      areaServed: "PK",
      availableLanguage: ["en", "ur"],
    })),
    openingHoursSpecification: CONTACT_HOURS.map((row) => {
      const [from, to] = row.hours.split("–").map((s) => to24(s))
      return { "@type": "OpeningHoursSpecification", dayOfWeek: DAYS[row.days] ?? [], opens: from, closes: to }
    }),
    areaServed: ["PK", "Worldwide"],
    sameAs: SOCIAL_URLS.map((s) => s.url),
    makesOffer: RANGES.map((r) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Product", name: r.name, url: `${site}/categories/${r.slug}`, description: r.blurb },
    })),
  }
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site}/#website`,
    name: "PAKCLAY.COM",
    url: `${site}/`,
    inLanguage: "en",
    publisher: { "@id": orgId },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${site}/search?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  }
  const ranges = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Pak Clay tile ranges",
    itemListElement: RANGES.map((r, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: r.name,
      url: `${site}/categories/${r.slug}`,
    })),
  }
  return [organization, website, ranges]
}
