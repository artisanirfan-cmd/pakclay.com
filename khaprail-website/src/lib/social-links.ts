import { FacebookIcon, InstagramIcon, XSocialIcon, YoutubeIcon } from "@/components/shared/social-brand-icons"
import type { ComponentType, SVGProps } from "react"
import { SOCIAL_URLS } from "@/lib/social-urls"

export interface SocialLink {
  label: string
  url: string
  Icon: ComponentType<SVGProps<SVGSVGElement>>
}

// Real, confirmed social profile URLs — single source of truth for the
// footer's social row. Never invent a profile that isn't confirmed.
const ICONS: Record<string, SocialLink["Icon"]> = {
  Facebook: FacebookIcon,
  "X (Twitter)": XSocialIcon,
  YouTube: YoutubeIcon,
  Instagram: InstagramIcon,
}

export const SOCIAL_LINKS: SocialLink[] = SOCIAL_URLS.map((s) => ({ label: s.label, url: s.url, Icon: ICONS[s.label] }))
