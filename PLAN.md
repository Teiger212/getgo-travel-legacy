# GetGo Travel — Development Plan

## Phase 1: Foundation ✅
- Next.js 16 + App Router + React 19 + TypeScript 5
- shadcn/ui component library (20+ components)
- Tailwind CSS 4 with OKLch color system
- Plus Jakarta Sans typography
- Route structure: homepage, cruises, cruise detail, blog, about, destinations, contact
- Responsive layout with Header/Footer

## Phase 2: Sanity CMS Integration ✅
- Sanity v3 Studio embedded at `/studio`
- 9 schema types (cruise, blog, team, testimonial, highlight, seasonal, settings, block-content)
- GROQ queries with ISR (revalidate = 60s)
- Draft mode preview with secret validation
- On-demand revalidation via webhook
- Graceful fallback — site works without Sanity configured
- Real cruise data seeded (6 cruises with images uploaded to Sanity CDN)
- Real contact info integrated

## Phase 3: Internationalization (i18n)
- `[locale]` route segment pattern (`/en/cruises`, `/vi/cruises`, `/zh/cruises`)
- `next-intl` for UI strings (buttons, nav, form labels)
- Sanity localized fields for CMS content (cruise descriptions, blog posts)
- Middleware for locale detection (Accept-Language header, geo IP)
- Language switcher component
- Priority languages: English (default), Vietnamese, Chinese (Simplified), Korean, Japanese
- hreflang tags for SEO
- **TODO later**: Source professional translations (placeholder/machine translations first)
- **TODO later**: Replace placeholder cruise photos with professional photography

## Phase 4: Content Pages & SEO
- Cruise card component polish (comparison view, filters, sorting)
- Image gallery with lightbox on cruise detail pages
- JSON-LD structured data (TourProduct, FAQPage, BreadcrumbList)
- Dynamic sitemap.xml and robots.txt
- Enhanced `generateMetadata` with Open Graph images
- Blog post rich content (embedded video, image galleries)
- Breadcrumbs component

## Phase 5: Remotion Animations
- Hero section video/animation
- Scroll-triggered section transitions
- Cruise highlight reels
- `prefers-reduced-motion` fallbacks for all animations
- Lazy-loaded animation bundles (no impact on core page load)

## Phase 6: Zoho CRM Integration
- Lead capture forms (contact, booking inquiry)
- Form data → Zoho CRM via API
- Booking request workflow
- Email notifications
- Analytics event tracking

## Phase 7: Polish & Deploy
- Performance audit (Core Web Vitals targets)
- Accessibility audit (WCAG 2.1 AA)
- Cross-browser testing
- Error boundaries and 404/500 pages
- Vercel deployment with preview environments
- Domain setup and DNS
- Analytics (GA4 or Plausible)
