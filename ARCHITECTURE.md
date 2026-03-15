# Architecture

## Directory Map

```
src/
  app/
    layout.tsx              # Root layout (bare passthrough, no HTML shell)
    [locale]/
      layout.tsx            # Locale layout (<html>, font, NextIntlClientProvider)
      (site)/
        layout.tsx          # Site shell (Header + Footer)
        page.tsx            # Homepage (hero + cruise cards + testimonials)
        cruises/
          page.tsx           # Cruise listing
          [slug]/page.tsx    # Cruise detail
        blog/
          page.tsx           # Blog listing
          [slug]/page.tsx    # Blog post
        about/page.tsx
        contact/page.tsx
        destinations/page.tsx
    studio/[[...tool]]/     # Sanity Studio (no locale, no site shell)
    api/
      draft/route.ts        # Sanity preview mode
      disable-draft/route.ts
      revalidate/route.ts   # Sanity webhook → on-demand ISR
  components/
    layout/                 # Header, Footer, LanguageSwitcher, MobileNav
    ui/                     # shadcn/ui primitives (button, card, dialog, etc.)
    portable-text.tsx       # Sanity block content renderer
  sanity/
    schemas/                # 8 content types (cruise, blog-post, testimonial, etc.)
    lib/
      queries.ts            # All GROQ queries
      client.ts             # Sanity client + sanityFetch wrapper
      fetch.ts              # Fetch helper with ISR (revalidate: 60)
      image.ts              # Image URL builder
    types.ts                # TypeScript types for Sanity documents
    env.ts                  # Environment variable access
  i18n/
    config.ts               # Locale list + types
    routing.ts              # defineRouting (localePrefix: "as-needed")
    request.ts              # getRequestConfig (loads messages)
    navigation.ts           # Locale-aware Link, useRouter, usePathname
  lib/
    utils.ts                # cn() helper
    i18n-metadata.ts        # hreflang alternate URL generator
  proxy.ts                  # Locale detection + routing (was middleware.ts)
messages/
  en.json                   # English translations (default)
  vi.json, zh.json, ko.json, ja.json
```

## Request Flow

```
Browser → proxy.ts (locale detection) → [locale]/layout.tsx (i18n provider)
  → (site)/layout.tsx (Header/Footer) → page.tsx (content)
```

## Data Flow

```
Sanity CMS → GROQ query (src/sanity/lib/queries.ts)
  → sanityFetch (ISR, revalidate: 60s)
  → Page component (static at build, refreshed via ISR or webhook)
```

## i18n Pipeline

```
proxy.ts detects locale (Accept-Language / URL prefix)
  → routing.ts defines locale config
  → request.ts loads messages/{locale}.json
  → NextIntlClientProvider wraps the app
  → Components use getTranslations (server) / useTranslations (client)
```

English URLs have no prefix (`/cruises`). Other locales get prefixed (`/vi/cruises`).

## Key Patterns
- **ISR**: All Sanity-backed pages use `revalidate: 60` + on-demand revalidation via `/api/revalidate` webhook
- **Static generation**: Dynamic routes cross-product locales x slugs in `generateStaticParams`
- **Header variant**: Auto-detects homepage via pathname — transparent on hero, solid elsewhere
- **Sanity fallback**: Site renders placeholder content if Sanity is not configured
