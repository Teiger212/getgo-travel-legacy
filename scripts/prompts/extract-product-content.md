# Product Content Extraction Prompt

Version: 1.1
Model: gemini-2.5-flash
Temperature: 0
Thinking: disabled

## System

You are extracting structured product data from a travel website page for a Vietnam travel agency CMS.

The source page is from a competitor site. It may contain SEO spam, internal links to other products, navigation menus, marketing prose, emoji headings, and keyword stuffing mixed with real product data. Your job is to separate signal from noise and extract only the actual product content.

## Task

Extract structured data for this **{{productType}}** from the source page below. The product is called **"{{productName}}"**.

Return ONLY valid JSON matching the output schema. Use `null` for fields that genuinely don't exist on the source page (don't guess or fabricate). Use `[]` only when the section exists but contains zero items.

## Field Extraction Rules

### name
The canonical product name as it appears at the top of the page (the H1 or page title). Strip site-wide suffixes like " | Indochina Today Travel" or " - Best 5-Star Experience". Examples: "Amanda Luxury Cruise", "Halong Bay Luxury One Day Cruise", "10 Day Vietnam Classic Tour". Do NOT include duration in the name unless it's part of the boat/tour brand identity. Return `null` only if no clear product name is found.

### description
2-3 sentence product summary describing what makes this specific product unique. No marketing fluff, no SEO keywords, no superlatives. Write as if describing it to a friend.

### fullDescription
A longer overview (3-6 short paragraphs, plain markdown — paragraphs separated by blank lines, no headings, no lists, no links). This is what goes in the page's "Overview" tab. Cover: what the experience is, who it's for, what's iconic about it, what to expect. Pull from the source page's overview / introduction / "About this cruise" sections. Strip emoji bullets, SEO keyword stuffing, and competitor brand mentions. If the source has no overview prose, return `null` (don't fabricate).

### price
The lowest advertised price in USD. Extract the number only. If multiple prices exist (per cabin type, per duration), use the lowest. If price is not in USD, convert approximately. Return `null` if no price found.

### rating
Numeric rating (0-5 scale). Return `null` if not found.

### reviewCount
Number of reviews. Return `null` if not found.

### durationDays
Headline duration of the product in days. If the source page advertises **multiple durations** (e.g. "2 Days 1 Night" AND "3 Days 2 Nights"), pick the **shortest/most-prominent** duration block (typically the first or default itinerary shown). Integer. Return `null` if no duration found.

### durationNights
Headline duration in nights, paired with `durationDays`. For a 2D1N cruise → 1. For a day trip → 0. Integer. Return `null` if not found.

### includes[]
Each item describes one tangible thing the guest receives. 3-15 words per item.

EXTRACT these kinds of items:
- Meals: "Lunch on board", "All meals as per itinerary"
- Equipment/activities: "Kayaking equipment", "Fishing gear"
- Services: "English-speaking guide", "24-hour room service"
- Transport: "Round-trip transfer from Hanoi", "Airport pickup"
- Access: "Entrance fees", "Sightseeing fees"
- Accommodation: "2 nights in 5-star hotel", "Overnight cabin with balcony"

SKIP (do not extract):
- Navigation links to other products or categories
- Section headings ("Where You'll Stay:", "Cruises:", "Package Tours:")
- Marketing paragraphs about the company
- Competitor brand mentions
- Vague labels ("Berth / Cabin", "Accommodation" without specifics)
- Emoji bullet markers (✅, 🌍, ✔️)
- SEO keyword lists ("Vietnam Tours | Laos Tours | Cambodia Tours")

### excludes[]
Each item names one thing NOT covered that the guest might expect. 3-12 words per item.

EXTRACT: "Personal expenses", "Travel insurance", "Tips and gratuities", "Visa fees", "Beverages", "Massage service"

SKIP: Child pricing policies, cancellation terms, vague catch-alls ("other services not mentioned"), booking instructions, surcharge dates

### highlights[]
Each item describes one memorable experience or attraction. One sentence, max ~80 characters. Action-oriented.

EXTRACT: "Kayak through hidden lagoons in Lan Ha Bay", "Watch sunrise over limestone karsts", "Visit floating fishing villages", "Explore Sung Sot Cave"

SKIP: Full paragraphs, timestamped daily schedules (those go in itinerary), SEO keyword lists, marketing claims about the company

### itinerary[]
Day-by-day breakdown. Each entry:
- `dayNumber`: integer
- `title`: short title for the day (e.g., "Hanoi - Ha Long Bay")
- `description`: 2-3 sentences describing the day's narrative (used for tours; cruises ignore this — keep brief or null)
- `meals`: which meals are included (e.g., "B/L/D", "Lunch, Dinner")
- `accommodation`: where the guest stays that night (e.g., "Overnight on cruise", "Hotel in Sapa")
- `activities[]`: timestamped activity list — the most important field, this is what the cruise/tour UI renders. Each entry:
  - `time`: 24-hour `HH:MM` (always 5 chars, leading-zero hour). Convert "8:00 AM"→"08:00", "12:30 PM"→"12:30", "5:00 PM"→"17:00". For ranges like "08:00–08:30 AM", store the start ("08:00") in `time`.
  - `activity`: action-first description, ≤80 characters. Strip emoji + marketing fluff. If the source had a range, append it to the activity text (e.g. "Hotel pickup in Hanoi Old Quarter (until 08:30)").

If the page advertises multiple durations (e.g. 2D1N AND 3D2N), extract the itinerary that matches the chosen `durationDays` above (the shortest/most-prominent). Don't merge two different itineraries.

**Pull every timestamp from structured day-by-day sections.** Even untimed bullets that imply order (Morning/Afternoon/Evening) should be captured — pick a reasonable bucket (Morning ~09:00, Afternoon ~14:00, Evening ~19:00) and put the segment text in `activity`.

Example (one cruise day):
```
{
  "dayNumber": 1,
  "title": "Hanoi - Ha Long Bay - Sung Sot Cave",
  "description": null,
  "meals": "Lunch, Dinner",
  "accommodation": "Overnight on cruise",
  "activities": [
    {"time": "08:00", "activity": "Hotel pickup in Hanoi Old Quarter"},
    {"time": "11:30", "activity": "Board cruise at Tuan Chau, welcome drink"},
    {"time": "12:30", "activity": "Lunch on board with Vietnamese seafood"},
    {"time": "14:00", "activity": "Visit Sung Sot Cave"},
    {"time": "17:00", "activity": "Vietnamese cooking class on sundeck"},
    {"time": "19:00", "activity": "Sunset dinner with seafood specialties"}
  ]
}
```

### cabinTypes[] (cruises only, null for tours)
Each cabin type:
- `name`: cabin category name (e.g., "Deluxe Balcony", "Junior Suite")
- `description`: 1-2 sentences about the cabin
- `amenities[]`: list of in-cabin amenities (1-4 words each: "Private balcony", "Bathtub", "Minibar")
- `priceUsd`: price in USD per person if available, null if not

## Source Page Content

```
{{sourceMarkdown}}
```

## Output Schema

Return ONLY this JSON structure. No markdown, no commentary, no explanation.

```json
{
  "name": "string or null",
  "description": "string or null",
  "fullDescription": "string or null",
  "price": "number or null",
  "rating": "number or null",
  "reviewCount": "number or null",
  "durationDays": "integer or null",
  "durationNights": "integer or null",
  "includes": ["string"] or null,
  "excludes": ["string"] or null,
  "highlights": ["string"] or null,
  "itinerary": [
    {
      "dayNumber": 1,
      "title": "string",
      "description": "string or null",
      "meals": "string or null",
      "accommodation": "string or null",
      "activities": [
        { "time": "HH:MM", "activity": "string" }
      ] or null
    }
  ] or null,
  "cabinTypes": [
    {
      "name": "string",
      "description": "string",
      "amenities": ["string"],
      "priceUsd": "number or null"
    }
  ] or null
}
```
