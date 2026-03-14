# GetGo Travel

> Ha Long Bay cruise travel agency website -- helping travelers discover and book the perfect cruise experience in Vietnam.

<!-- Badges (uncomment when applicable)
[![Deploy Status](https://img.shields.io/badge/deploy-vercel-black)](https://your-deploy-url.vercel.app)
[![License](https://img.shields.io/badge/license-TBD-lightgrey)](#license)
-->

## Why This Exists

Booking a Ha Long Bay cruise is overwhelming. Dozens of operators, inconsistent pricing, outdated websites, and no easy way to compare options. Travelers waste hours on research and still aren't confident they picked the right cruise.

GetGo Travel solves this by providing a single, trustworthy source for Ha Long Bay cruise information -- with clear pricing, honest comparisons, and a booking experience designed for international travelers.

## Quick Start

```bash
git clone https://github.com/your-org/getgo-travel.git
cd getgo-travel
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the site.

## Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| [Next.js](https://nextjs.org/) | 16.x | React framework with App Router, SSR, and file-based routing |
| [React](https://react.dev/) | 19.x | UI component library |
| [TypeScript](https://www.typescriptlang.org/) | 5.x | Type safety across the codebase |
| [Tailwind CSS](https://tailwindcss.com/) | 4.x | Utility-first styling |
| [shadcn/ui](https://ui.shadcn.com/) | -- | Accessible, composable UI components built on Radix UI |
| [Lucide React](https://lucide.dev/) | 0.577.x | Icon library |
| [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) | 7.x / 4.x | Form handling and validation |
| [Embla Carousel](https://www.embla-carousel.com/) | 8.x | Carousel/slider component |
| [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) | -- | Primary typeface |

### Planned Integrations

| Technology | Purpose |
|---|---|
| [Sanity.io](https://www.sanity.io/) | Headless CMS for cruise content, itineraries, and media |
| [Remotion](https://www.remotion.dev/) | Programmatic video/animation for cruise previews |
| [Zoho CRM](https://www.zoho.com/crm/) | Lead capture and booking management |

## Project Structure

```
src/
  app/                  # Next.js App Router
    layout.tsx          # Root layout (fonts, metadata, providers)
    page.tsx            # Homepage
    globals.css         # Global styles and Tailwind directives
  components/
    layout/             # Layout components (navigation, mobile nav)
    ui/                 # shadcn/ui components (button, card, form, etc.)
  lib/
    utils.ts            # Shared utilities (cn helper, etc.)
public/                 # Static assets (images, favicon)
```

## Development

### Prerequisites

- **Node.js** 20 or later
- **npm** 10 or later

### Environment Variables

Copy the example environment file and fill in your values:

```bash
cp .env.example .env.local
```

See [`.env.example`](.env.example) for all available variables and their descriptions.

### Running the Dev Server

```bash
npm run dev
```

The site runs at [http://localhost:3000](http://localhost:3000) with hot reloading enabled.

### Building for Production

```bash
npm run build
npm start
```

### Linting

```bash
npm run lint
```

## Architecture Decisions

### Why Next.js 16 (App Router)?

Server-side rendering is critical for SEO -- travel searches drive organic traffic. The App Router provides React Server Components for fast initial loads, built-in image optimization for cruise photography, and file-based routing that scales cleanly as we add cruise detail pages, booking flows, and blog content.

### Why shadcn/ui?

Unlike a component library you install as a dependency, shadcn/ui copies components directly into your codebase. This gives full control over styling and behavior -- important for a brand with an editorial + organic design aesthetic that doesn't fit a generic component library's look. Components are built on Radix UI primitives, so accessibility is handled correctly from the start.

### Why Sanity.io (Planned)?

Cruise content changes frequently -- pricing, availability, seasonal itineraries, and partner updates. A headless CMS lets the operations team update content without developer involvement, while the developer team keeps full control over how that content is rendered. Sanity's real-time collaboration and structured content model are a strong fit for travel data.

### Why Mobile-First?

Analytics from competing travel sites show 60-70% of Ha Long Bay cruise searches happen on mobile devices. The design system starts from mobile layouts and progressively enhances for tablet and desktop.

## Planned Features

- [ ] **Sanity CMS Integration** -- Manage cruise listings, itineraries, pricing, and media from a structured content studio
- [ ] **Remotion Animations** -- Programmatic video previews of cruise routes and cabin walkthroughs
- [ ] **Zoho CRM Integration** -- Capture booking inquiries and sync leads for follow-up
- [ ] **Internationalization (i18n)** -- Multi-language support starting with English and Vietnamese
- [ ] **Cruise Comparison** -- Side-by-side comparison of cruise options, cabins, and pricing
- [ ] **Booking Flow** -- Multi-step booking form with date selection, cabin picker, and payment integration

## License

TBD -- License not yet determined.
