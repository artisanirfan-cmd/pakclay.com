// Flat nav items from 01-SITE-MAP.md, excluding "Categories" which is its
// own mega-menu (see categories-mega-menu.tsx) rather than a plain link.
// The header shows About Us FIRST, ahead of the Categories menu (2027-01-01 request),
// then the rest in this order; the footer Quick Links list follows this array.
export const ABOUT_LINK = { label: "About Us", to: "/about" } as const

export const NAV_LINKS = [
  { label: "Home", to: "/" },
  ABOUT_LINK,
  { label: "Products", to: "/products" },
  { label: "New Arrivals", to: "/new-arrivals" },
  { label: "Best Sellers", to: "/best-sellers" },
  { label: "Videos", to: "/videos" },
  { label: "Downloads", to: "/downloads" },
  { label: "Blog", to: "/blog" },
  { label: "Contact", to: "/contact" },
] as const

/** Small-print pages, linked from the footer (not the main nav). */
export const LEGAL_LINKS = [
  { label: "Terms of Use", to: "/terms" },
] as const
