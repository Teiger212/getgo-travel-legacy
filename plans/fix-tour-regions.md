# Plan: Verify & Fix Tour Region Assignments

**Status:** COMPLETE
**Branch:** `fix/tours-regions`

## Problem

Some tours in Sanity CMS had incorrect `region` values. During audit, we also discovered two missing regions (Cao Bang/Northeast and Nha Trang/South Coast) that caused tours to be shoehorned into wrong categories.

## What was done

### 1. Added 2 new regions

| Value | Label | Provinces |
|-------|-------|-----------|
| `northeast` | Cao Bang & the Northeast | Cao Bang, Bac Kan, Lang Son, Thai Nguyen, Ha Giang, Tuyen Quang, Phu Tho |
| `southCoast` | Nha Trang & the South Coast | Khanh Hoa, Binh Dinh, Phu Yen, Ninh Thuan, Binh Thuan |

Updated in:
- `src/sanity/schemas/tour.ts` (Sanity schema)
- `src/data/regions.ts` (frontend region definitions)

### 2. Audit pipeline (reusable scripts)

| Script | Purpose |
|--------|---------|
| `scripts/audit-tour-regions.ts` | Extract all tours from Sanity → `input.json` |
| `scripts/crosscheck-tour-regions.ts` | Local cross-check destinations vs region (no API) |
| `scripts/research-tour-regions.ts` | Web search ambiguous tours via Firecrawl |
| `scripts/synthesize-tour-audit.ts` | Generate REPORT.md + migrations.json (optional LLM) |
| `scripts/apply-region-fixes.ts` | Apply approved fixes to Sanity |

### 3. Audit results

- **440 tours** audited
- **375 correct**, **37 multi-region** (kept as-is), **25 need fixing**, **3 inconclusive**

| Change | Count |
|--------|-------|
| `centralHighlands` → `southCoast` | 15 (Nha Trang tours) |
| `null` → `hoian` | 5 (Central Vietnam/Angkor tours) |
| `sapa` → `northeast` | 3 (Cao Bang tours) |
| `sapa` → `ninhbinh` | 2 (Ninh Binh tours) |

## Applied

- 20 tours updated in Sanity (transaction ID: `oMjknZU0vlxTC65C21br1J`)
- 5 Angkor Wat multi-country tours declined (left untouched for now)

## Remaining

- Multi-country tours (e.g. Vietnam + Cambodia) — region assignment TBD
- Region images needed: `/images/regions/northeast.jpg`, `/images/regions/south-coast.jpg`
- Tour grid filter UI needs updating to show 11 regions instead of 9

## Valid regions (11 total)

| Value | Label |
|-------|-------|
| `halong` | Ha Long Bay |
| `hanoi` | Hanoi |
| `sapa` | Sapa & Northwest |
| `northeast` | Cao Bang & the Northeast |
| `ninhbinh` | Ninh Binh |
| `hue` | Hue & Central |
| `hoian` | Hoi An & Da Nang |
| `centralHighlands` | Central Highlands |
| `southCoast` | Nha Trang & the South Coast |
| `hochiminh` | Ho Chi Minh City |
| `mekong` | Mekong Delta |

## Execution (for re-runs)

```
pnpm tsx scripts/audit-tour-regions.ts          → input.json
pnpm tsx scripts/crosscheck-tour-regions.ts     → crosscheck.json
pnpm tsx scripts/research-tour-regions.ts       → research/{slug}.json
pnpm tsx scripts/synthesize-tour-audit.ts       → REPORT.md + migrations.json
# Review REPORT.md, approve in migrations.json
pnpm tsx scripts/apply-region-fixes.ts          → Sanity updated
```

Env required: `FIRECRAWL_API_KEY`, `ANTHROPIC_API_KEY` (optional), `SANITY_API_TOKEN` (for apply step)
