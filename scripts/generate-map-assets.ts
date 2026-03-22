/**
 * Generate illustrated map assets using Google's image generation models.
 *
 * Usage:
 *   pnpm tsx scripts/generate-map-assets.ts                                    # skip existing
 *   pnpm tsx scripts/generate-map-assets.ts --force                            # regenerate all
 *   pnpm tsx scripts/generate-map-assets.ts --force --only-segments            # segments only
 *   pnpm tsx scripts/generate-map-assets.ts --force --only-regions             # thumbnails only
 *   pnpm tsx scripts/generate-map-assets.ts --force --only-regions-square      # square thumbnails only
 *   pnpm tsx scripts/generate-map-assets.ts --force --only-segments --variant=outlined
 *
 * Flags:
 *   --force              Regenerate even if files exist
 *   --only-segments      Skip region thumbnails
 *   --only-regions       Skip map segments and square thumbnails
 *   --only-regions-square  Generate only square region thumbnails
 *   --variant=NAME       watercolor|outlined|aerial|tiltshift|satellite|lowpoly|digital|all
 *   --model=NAME         Gemini model ID (default: gemini-3.1-flash-image-preview)
 *
 * Requires GOOGLE_API_KEY in .env.local or environment.
 */

import { GoogleGenerativeAI } from "@google/generative-ai"
import { writeFile, readFile, access, mkdir } from "fs/promises"
import path from "path"
import sharp from "sharp"

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

const DEFAULT_MODEL = "gemini-3.1-flash-image-preview"
const modelArg = process.argv.find((a) => a.startsWith("--model="))
const MODEL = modelArg?.split("=")[1] ?? DEFAULT_MODEL

const OUT_DIR = path.resolve(__dirname, "../public/images/map")
const REGIONS_DIR = path.join(OUT_DIR, "regions")
const REGIONS_SQUARE_DIR = path.join(OUT_DIR, "regions-square")
const MANIFEST_PATH = path.join(OUT_DIR, "manifest.json")
const DELAY_MS = 1500 // pause between API calls

const force = process.argv.includes("--force")
const onlySegments = process.argv.includes("--only-segments")
const onlyRegions = process.argv.includes("--only-regions")
const onlyRegionsSquare = process.argv.includes("--only-regions-square")
const variantArg = process.argv.find((a) => a.startsWith("--variant="))
const variant = variantArg?.split("=")[1] ?? "all" // watercolor | outlined | aerial | tiltshift | satellite | lowpoly | digital | all

// ---------------------------------------------------------------------------
// Load API key from .env.local if not in environment
// ---------------------------------------------------------------------------

async function loadEnv() {
  if (process.env.GOOGLE_API_KEY) return
  try {
    const envPath = path.resolve(__dirname, "../.env.local")
    const raw = await readFile(envPath, "utf-8")
    for (const line of raw.split("\n")) {
      const match = line.match(/^GOOGLE_API_KEY\s*=\s*(.+)$/)
      if (match) {
        process.env.GOOGLE_API_KEY = match[1].trim()
        break
      }
    }
  } catch {
    // ignore
  }
  if (!process.env.GOOGLE_API_KEY) {
    console.error("ERROR: GOOGLE_API_KEY not found. Set it in .env.local or environment.")
    process.exit(1)
  }
}

// ---------------------------------------------------------------------------
// Prompts
// ---------------------------------------------------------------------------

const STYLE_SUFFIX =
  "Hand-painted watercolor illustration on textured cold-pressed watercolor paper. Loose, confident brushstrokes with visible wet-on-wet bleeds and pigment granulation. Palette restricted to: viridian and teal greens, raw sienna and burnt umber earth tones, cerulean and indigo blues, cadmium yellow warm accents, and soft ivory paper showing through as negative space. Ink linework sparingly used for architectural details only. No text, no labels, no lettering, no words, no map legends, no borders, no frames. Soft natural vignette fading to bare paper at edges. Style reminiscent of illustrated travel journal pages — Felix Scheinberger meets Lonely Planet watercolor maps. Editorial quality, high detail, luminous transparent washes."

const MAP_SEGMENTS: { id: string; prompt: string }[] = [
  {
    id: "vietnam-north",
    prompt: `Bird's-eye watercolor illustrated map of Northern Vietnam, showing the recognizable geographic silhouette of the region from above, oriented with north at top. The landmass shape is defined by soft watercolor washes rather than hard borders. This is an editorial travel illustration — depict only mainland Northern Vietnam, no offshore archipelagos or disputed island chains.

Hero element: the dramatic limestone karst pillars of Ha Long Bay in the northeast coast — these should be the most detailed, saturated, and visually prominent feature, anchoring the viewer's eye. Paint dozens of craggy karst towers rising from luminous teal-green water with dry brush texture on the rock faces and transparent viridian washes for the sea, with a single small traditional junk boat with rust-colored sails adding scale.

Supporting landmarks painted in their approximate geographic positions, rendered with progressively softer detail as they recede from the hero:
- NORTHWEST: Sweeping emerald and gold terraced rice paddies carved into steep misty mountain slopes, Hoang Lien Son range fading into atmospheric perspective with wet-on-wet indigo washes (Sapa highlands). The terraces create rhythmic horizontal texture contrasting with the vertical karsts in the east.
- CENTER-EAST: A cluster of terracotta and ochre rooftops around a jade-green lake with a tiny red bridge, suggesting the dense texture of Hanoi's Old Quarter beside Hoan Kiem Lake. The red bridge provides a small warm accent that echoes the junk boat sails.
- SOUTH: A winding river cutting through tall karst formations with bright green rice paddies in the valleys, a small ancient pagoda perched on a hilltop (Ninh Binh / Tam Coc).

The South China Sea rendered in graduated teal-to-cerulean transparent washes along the eastern edge, with the deepest saturation near the Ha Long Bay karsts. Mountain ranges suggested with layered wet-on-wet indigo and grey-green washes receding into mist along the western border. Composition reads as a diagonal flow from misty mountains (top-left) down to luminous coast (center-right), creating natural depth and directing the eye toward the karst hero zone. ${STYLE_SUFFIX}`,
  },
  {
    id: "vietnam-central",
    prompt: `Bird's-eye watercolor illustrated map of Central Vietnam, showing the long narrow geographic silhouette of the central region from above, oriented with north at top. The distinctive thin coastal strip shape is defined by natural watercolor washes rather than hard borders. This is an editorial travel illustration — depict only the mainland coastal strip and highlands, no offshore archipelagos or disputed island chains.

Hero element: the ancient town of Hoi An at center-coast — clusters of golden-yellow merchant houses with terracotta tile roofs, strings of tiny colorful lantern dots in warm cadmium and vermillion, beside a river meeting the sea. This should be the most saturated and detailed area, glowing with warm amber light that draws the eye to the composition's midpoint.

Supporting landmarks painted in their approximate geographic positions, with detail graduating outward from the hero:
- NORTH: An ornate Imperial citadel complex rendered in burnt sienna and gold ink detail, nestled along a curving Perfume River painted in soft blue-grey washes at Hue. A dragon boat suggested with a few confident brushstrokes on the water. The citadel's architectural detail is secondary to Hoi An's warmth but still prominent.
- COAST: Long curving sandy beaches rendered as bare paper with the faintest raw sienna wash, connecting the northern and central landmarks along the shoreline and giving the eye a resting path.
- INLAND WEST: Rolling green highlands with coffee plantation rows painted as rhythmic parallel brushstrokes in sap green, a dramatic waterfall cascading down in white negative space with cerulean mist, rich terracotta red-earth patches (Central Highlands / Dak Lak). These recede in saturation, serving as a lush backdrop.

The long coastline defined by where teal-cerulean sea washes meet the warm earth tones of land — this contrast is the composition's spine, running vertically through the image. Truong Son mountain range along the western edge rendered as layered blue-green atmospheric washes that emphasize the region's signature narrow shape: mountains pressing close to sea. The vertical format should feel elongated and compressed, echoing Central Vietnam's geography. ${STYLE_SUFFIX}`,
  },
  {
    id: "vietnam-south",
    prompt: `Bird's-eye watercolor illustrated map of Southern Vietnam, showing the recognizable geographic silhouette of the southern region from above, oriented with north at top. The landmass widens into the distinctive delta fan shape at the bottom, defined by natural watercolor washes rather than hard borders. This is an editorial travel illustration — depict only mainland Southern Vietnam and the delta, no offshore archipelagos or disputed island chains.

Hero element: the Mekong Delta spreading across the southern half — a vast intricate branching network of blue-teal waterways weaving between bright green rice paddy patches and coconut palm groves painted as feathery sap-green fan shapes. Small colorful boats at a floating market — dots of cadmium orange, vermillion, and yellow suggesting piled tropical fruit. Traditional stilt houses with thatched roofs along the water edges. The delta's branching fractal pattern of waterways should be the most visually complex and detailed area, fanning outward toward the bottom edge where freshwater channels meet the sea in blended teal washes.

Supporting landmark at the top of the composition, providing urban contrast:
- NORTHEAST: A compact modern cityscape with a few sleek tower silhouettes in cool blue-grey wash alongside a detailed French colonial cathedral with twin spires in burnt sienna ink — the juxtaposition of old and new Ho Chi Minh City. Tiny motorbike dots on a boulevard suggest urban energy. This cluster is rendered with sharp architectural ink detail that contrasts with the organic, flowing delta below.

Warm golden late-afternoon light cast across the entire scene, strongest in the delta where it catches the water surface in horizontal burnt sienna and gold reflections. The composition flows from the compact, contained cityscape at top into the expansive, spreading delta below — a visual journey from urban density to natural abundance. The delta's fan shape should dominate at least two-thirds of the image, making the southern silhouette unmistakable. ${STYLE_SUFFIX}`,
  },
]

const OUTLINED_STYLE_SUFFIX =
  "Hand-painted watercolor illustration on textured cold-pressed watercolor paper, but with the defining addition of a bold, continuous India ink coastline outline that reads clearly at any size. Loose, confident brushstrokes with visible wet-on-wet bleeds and pigment granulation inside the ink boundary. Palette restricted to: viridian and teal greens, raw sienna and burnt umber earth tones, cerulean and indigo blues, cadmium yellow warm accents, and soft ivory paper showing through as negative space. The ink outline is dark, near-black, drawn with a slightly uneven hand — not mechanical or vector-perfect — reminiscent of a travel journal where the cartographer sketched the coastline first in ink, then filled with color. No text, no labels, no lettering, no words, no map legends, no borders, no frames. Soft natural vignette fading to bare paper at edges. Style reminiscent of illustrated travel journal pages — Felix Scheinberger meets Lonely Planet watercolor maps. Editorial quality, high detail, luminous transparent washes."

const AERIAL_STYLE_SUFFIX =
  "Shot on medium format digital, extremely high resolution, visible terrain texture at every scale, natural color with slight warm golden-hour color cast. No text, no labels, no borders, no frames, no illustrated or painted elements. Photorealistic aerial photography only."

const OUTLINED_SEGMENTS: { id: string; prompt: string }[] = [
  {
    id: "vietnam-north-outlined",
    prompt: `Bird's-eye illustrated map of Northern Vietnam in landscape format (wider than tall), showing the recognizable geographic silhouette of the region from above, oriented with north at top. The landmass shape is defined first and foremost by a continuous, confident India ink coastline outline — slightly loose and hand-drawn, with natural variation in line weight as if drawn with a dip pen, thicker at headlands and thinner along gentle curves. This ink silhouette is the dominant structural element, making the geographic shape immediately unmistakable. The interior is then filled with soft watercolor washes that bleed up to but respect the ink boundary. This is an editorial travel illustration — depict only mainland Northern Vietnam, no offshore archipelagos or disputed island chains.

Hero element: the dramatic limestone karst pillars of Ha Long Bay in the northeast coast — these should be the most detailed, saturated, and visually prominent feature, anchoring the viewer's eye. Paint dozens of craggy karst towers rising from luminous teal-green water with dry brush texture on the rock faces and transparent viridian washes for the sea. The ink coastline is most expressive here, breaking into individual karst outlines with bold, calligraphic strokes. A single small traditional junk boat with rust-colored sails adds scale.

Supporting landmarks painted in their approximate geographic positions, rendered with progressively softer detail as they recede from the hero:
- NORTHWEST: Sweeping emerald and gold terraced rice paddies carved into steep misty mountain slopes, Hoang Lien Son range fading into atmospheric perspective with wet-on-wet indigo washes (Sapa highlands). The terraces create rhythmic horizontal texture contrasting with the vertical karsts in the east.
- CENTER-EAST: A cluster of terracotta and ochre rooftops around a jade-green lake with a tiny red bridge, suggesting the dense texture of Hanoi's Old Quarter beside Hoan Kiem Lake. The red bridge provides a small warm accent that echoes the junk boat sails.
- SOUTH: A winding river cutting through tall karst formations with bright green rice paddies in the valleys, a small ancient pagoda perched on a hilltop (Ninh Binh / Tam Coc).

The South China Sea rendered in graduated teal-to-cerulean transparent washes along the eastern edge, with the deepest saturation near the Ha Long Bay karsts. Mountain ranges suggested with layered wet-on-wet indigo and grey-green washes receding into mist along the western border. Composition reads as a diagonal flow from misty mountains (top-left) down to luminous coast (center-right), creating natural depth and directing the eye toward the karst hero zone. ${OUTLINED_STYLE_SUFFIX}`,
  },
  {
    id: "vietnam-central-outlined",
    prompt: `Bird's-eye illustrated map of Central Vietnam in landscape format (wider than tall), showing the long narrow geographic silhouette of the central region from above, oriented with north at top. The distinctive thin coastal strip shape is defined first and foremost by a continuous, confident India ink coastline outline — slightly loose and hand-drawn, with natural variation in line weight, thicker where cliffs meet the sea and thinner along the sandy beaches. This ink silhouette is the dominant structural element, making the elongated geographic shape immediately readable. The interior is then filled with soft watercolor washes that bleed up to but respect the ink boundary. This is an editorial travel illustration — depict only the mainland coastal strip and highlands, no offshore archipelagos or disputed island chains.

Hero element: the ancient town of Hoi An at center-coast — clusters of golden-yellow merchant houses with terracotta tile roofs, strings of tiny colorful lantern dots in warm cadmium and vermillion, beside a river meeting the sea. This should be the most saturated and detailed area, glowing with warm amber light that draws the eye to the composition's midpoint. The ink coastline curves expressively around the river mouth here, with extra calligraphic confidence.

Supporting landmarks painted in their approximate geographic positions, with detail graduating outward from the hero:
- NORTH: An ornate Imperial citadel complex rendered in burnt sienna and gold ink detail, nestled along a curving Perfume River painted in soft blue-grey washes at Hue. A dragon boat suggested with a few confident brushstrokes on the water.
- COAST: Long curving sandy beaches rendered as bare paper with the faintest raw sienna wash, connecting the northern and central landmarks along the shoreline and giving the eye a resting path.
- INLAND WEST: Rolling green highlands with coffee plantation rows painted as rhythmic parallel brushstrokes in sap green, a dramatic waterfall cascading down in white negative space with cerulean mist, rich terracotta red-earth patches (Central Highlands / Dak Lak). These recede in saturation, serving as a lush backdrop.

The long coastline defined by where teal-cerulean sea washes meet the ink outline — this contrast is the composition's spine, running vertically through the image. Truong Son mountain range along the western edge rendered as layered blue-green atmospheric washes that emphasize the region's signature narrow shape: mountains pressing close to sea. The vertical format should feel elongated and compressed, echoing Central Vietnam's geography. ${OUTLINED_STYLE_SUFFIX}`,
  },
  {
    id: "vietnam-south-outlined",
    prompt: `Bird's-eye illustrated map of Southern Vietnam in landscape format (wider than tall), showing the recognizable geographic silhouette of the southern region from above, oriented with north at top. The landmass widens into the distinctive delta fan shape at the bottom, defined first and foremost by a continuous, confident India ink coastline outline — slightly loose and hand-drawn, with natural variation in line weight. The ink line becomes especially intricate and branching where the Mekong Delta's many river mouths meet the sea, fragmenting into bold calligraphic tendrils. This ink silhouette is the dominant structural element, making the delta fan shape immediately unmistakable. The interior is then filled with soft watercolor washes that bleed up to but respect the ink boundary. This is an editorial travel illustration — depict only mainland Southern Vietnam and the delta, no offshore archipelagos or disputed island chains.

Hero element: the Mekong Delta spreading across the southern half — a vast intricate branching network of blue-teal waterways weaving between bright green rice paddy patches and coconut palm groves painted as feathery sap-green fan shapes. Small colorful boats at a floating market — dots of cadmium orange, vermillion, and yellow suggesting piled tropical fruit. Traditional stilt houses with thatched roofs along the water edges. The delta's branching fractal pattern of waterways should be the most visually complex and detailed area, fanning outward toward the bottom edge where the ink coastline breaks into the many river-mouth fingers meeting the sea in blended teal washes.

Supporting landmark at the top of the composition, providing urban contrast:
- NORTHEAST: A compact modern cityscape with a few sleek tower silhouettes in cool blue-grey wash alongside a detailed French colonial cathedral with twin spires in burnt sienna ink — the juxtaposition of old and new Ho Chi Minh City. Tiny motorbike dots on a boulevard suggest urban energy. This cluster is rendered with sharp architectural ink detail that contrasts with the organic, flowing delta below.

Warm golden late-afternoon light cast across the entire scene, strongest in the delta where it catches the water surface in horizontal burnt sienna and gold reflections. The composition flows from the compact, contained cityscape at top into the expansive, spreading delta below — a visual journey from urban density to natural abundance. The delta's fan shape should dominate at least two-thirds of the image, making the southern silhouette unmistakable. ${OUTLINED_STYLE_SUFFIX}`,
  },
]

const AERIAL_SEGMENTS: { id: string; prompt: string }[] = [
  {
    id: "vietnam-north-aerial",
    prompt: `Photorealistic high-altitude aerial photograph of Northern Vietnam in landscape format (wider than tall), captured from approximately 35,000 feet as if from a medium format Hasselblad H6D-100c mounted on an aerial survey platform. Golden hour lighting from the west casting long shadows across the terrain, with warm amber light raking across mountain ridges and river valleys. Oriented with north at top. This is an editorial travel illustration — depict only mainland Northern Vietnam, no offshore archipelagos or disputed island chains.

Hero element: the Ha Long Bay karst field in the northeast coast — hundreds of dark limestone karst towers casting long golden-hour shadows across luminous turquoise-teal water, their rocky peaks catching the warm sidelight. The intricate pattern of karsts, islets, and enclosed lagoons should be the sharpest, most detailed area of the image, immediately drawing the eye with the dramatic contrast between dark vertical rock and bright coastal water. Tiny white wake trails from boats visible between the formations.

Supporting terrain features visible in their correct geographic positions, with progressively softer atmospheric haze as distance from the hero increases:
- NORTHWEST: The deeply corrugated Hoang Lien Son mountain range with Fansipan peak, its slopes carved into thousands of terraced rice paddies visible as fine green-and-gold striations on the mountainsides. Wisps of valley fog caught in the folds between ridges. Deep forest green canopy on untamed slopes (Sapa highlands).
- CENTER-EAST: The dense blue-grey urban texture of Hanoi, identifiable by the distinctive dark-green oval of Hoan Kiem Lake surrounded by tight gridded streets and the serpentine brown ribbon of the Red River curving past the city with visible sandbar patterns.
- SOUTH: Ninh Binh's inland karst formations visible as clusters of dark rocky outcrops surrounded by the vivid chartreuse green of flooded rice paddies, rivers threading through narrow gorges. An ancient pagoda complex visible as a tiny geometric footprint on a hilltop.

The South China Sea fills the eastern portion in deep navy-to-turquoise gradients, lighter and more vivid near the coast where shallow water reveals seafloor texture. The western border is a rumpled wall of mountain ranges in graduated blue-green haze. A few realistic cirrus cloud wisps partially veil the northwest mountains without obscuring landmarks. Composition reads as a diagonal from hazy mountain wilderness (top-left) to the sharp, sunlit karst coastline (center-right). ${AERIAL_STYLE_SUFFIX}`,
  },
  {
    id: "vietnam-central-aerial",
    prompt: `Photorealistic high-altitude aerial photograph of Central Vietnam in landscape format (wider than tall), captured from approximately 35,000 feet as if from a medium format Hasselblad H6D-100c mounted on an aerial survey platform. Golden hour lighting from the west casting long shadows from the Truong Son mountain range across the narrow coastal plain toward the sea. Oriented with north at top. This is an editorial travel illustration — depict only the mainland coastal strip and highlands, no offshore archipelagos or disputed island chains.

Hero element: the Hoi An area at center-coast — visible as a warm cluster of dense, low-rise terracotta and ochre-toned rooftops beside the Thu Bon River's wide sandy estuary meeting the turquoise sea. The distinctive curve of Cua Dai Beach stretching as a bright white sand arc. Tiny dark dots of traditional boats on the river. This area should be the sharpest and most detailed, with the golden-hour light catching the river surface in bright reflections and the town glowing warm against the surrounding green.

Supporting terrain features visible in their correct geographic positions, with detail graduating outward from the hero:
- NORTH: The geometric footprint of the Hue Imperial Citadel visible as a distinctive square moated compound in burnt-ochre tones beside the curving silver Perfume River. The city's French-colonial grid pattern contrasting with organic village textures. White sand beaches of Lang Co visible as a thin bright line between dark lagoon and open sea.
- COAST: A continuous ribbon of white-sand beaches alternating with rocky headlands, the shoreline curving and indenting. Turquoise nearshore water graduating to deep navy offshore. Da Nang visible as a moderate grey urban area with the distinctive Marble Mountains as small rocky bumps near the coast.
- INLAND WEST: The Central Highlands plateau in rich terracotta-red soil tones where earth is exposed, dark forest-green canopy elsewhere, with geometric lighter-green grids of coffee and rubber plantations. A waterfall visible as a thin white vertical streak on a dark cliff face. Scattered cloud shadows dapple the highland terrain.

The Truong Son mountain range runs as a dramatic wall along the western edge, casting the longest shadows of the image and emphasizing how narrow the coastal strip is — this geographic compression is the defining visual feature. The elongated vertical composition echoes Central Vietnam's ribbon-like shape. Realistic cumulus clouds partially shadow some highland areas. ${AERIAL_STYLE_SUFFIX}`,
  },
  {
    id: "vietnam-south-aerial",
    prompt: `Photorealistic high-altitude aerial photograph of Southern Vietnam in landscape format (wider than tall), captured from approximately 35,000 feet as if from a medium format Hasselblad H6D-100c mounted on an aerial survey platform. Late-afternoon golden hour lighting from the west, casting warm amber light across the flat delta terrain and turning the countless waterways into bright gold and silver ribbons. Oriented with north at top. This is an editorial travel illustration — depict only mainland Southern Vietnam and the delta, no offshore archipelagos or disputed island chains.

Hero element: the Mekong Delta spreading across the southern half of the image — a vast, intricate branching fractal network of brown-teal waterways dividing into ever-smaller channels as they fan toward the coast. Between the waterways, a dense patchwork of vivid green rice paddies in various growth stages (chartreuse to deep emerald), dark green coconut palm groves visible as textured clusters, and lighter aquaculture ponds reflecting the sky. The delta's fan shape dominates at least two-thirds of the frame. At the river mouths, sediment plumes of tan and brown disperse into the turquoise coastal water in feathered patterns. The golden-hour light catches every water surface, creating a web of bright reflections that makes the entire branching river system glow. Tiny clustered dots of colorful boats visible at floating market locations.

Supporting terrain at the top of the composition, providing urban contrast:
- NORTHEAST: Ho Chi Minh City visible as a dense blue-grey urban mass with glinting glass towers catching the golden light, the distinctive grid pattern of District 1 identifiable, and the dark tree-lined boulevards radiating outward. The Saigon River curves through the city as a dark reflective ribbon. Notre-Dame Cathedral's twin spires are suggested as tiny reddish-brown points among the urban texture. The city's hard geometric edges contrast sharply with the organic, flowing delta landscape below.

The composition flows from the compact, angular urban density at top into the vast, organic, branching delta below — a dramatic visual contrast between human geometry and natural fractal patterns. The coastline at the bottom edge dissolves into a complex interleaving of land, river, and sea. A few realistic alto-cumulus cloud wisps cast soft shadows across the mid-delta area without obscuring the river pattern. ${AERIAL_STYLE_SUFFIX}`,
  },
]

const REGION_THUMBNAILS: { id: string; prompt: string }[] = [
  {
    id: "halong",
    prompt: `A small watercolor vignette of Ha Long Bay: three or four towering limestone karst pillars rising from perfectly calm emerald-teal water, their craggy surfaces rendered with dry brush texture in raw umber and moss green. A single traditional wooden junk boat with burnt sienna sails sits tiny between the formations, giving dramatic scale. Soft morning mist painted as diluted cerulean wet-on-wet wash drifts between the karsts. Composition is landscape (wider than tall) with the tallest karst off-center. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "hanoi",
    prompt: `A small watercolor vignette of Hanoi: the iconic red Huc Bridge arcing gracefully over jade-green Hoan Kiem Lake toward Ngoc Son Temple, which is suggested with a few confident ink strokes showing its traditional curved roofline. Ancient banyan trees frame the scene with loose sap-green canopy washes. The red of the bridge is the focal point — a bold vermillion against the cool greens. Warm golden late-afternoon light washes across the scene. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "sapa",
    prompt: `A small watercolor vignette of Sapa: sweeping terraced rice paddies cascading down a steep mountainside, rendered as rhythmic curving parallel lines in alternating viridian green and golden-ochre washes. Misty indigo mountain peaks dissolve into wet-on-wet atmospheric washes in the background. A few tiny traditional houses with dark roofs nestle in a valley fold. The terraces dominate the composition with their hypnotic layered pattern. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "northeast",
    prompt: `A small watercolor vignette of Northeast Vietnam: the majestic Ban Gioc waterfall cascading in wide tiers over dark limestone ledges, white water left as negative paper with cerulean spray mist rising at the base. Lush tropical forest in deep viridian and sap green clings to the karst cliffs on either side. A traditional bamboo raft floats on the turquoise pool below the falls, a tiny figure with a conical hat providing scale. Distant layered mountain ridges fade into atmospheric indigo wet-on-wet washes suggesting the remote frontier landscape. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "ninhbinh",
    prompt: `A small watercolor vignette of Ninh Binh: a traditional wooden sampan boat gliding through still water that perfectly mirrors the tall limestone karst cliffs on either side, creating a symmetrical reflection composition. The water is rendered in transparent teal wash, the karsts in layered grey-green and raw umber. Bright green rice paddies peek through a gap between the cliffs. A single figure with a conical hat paddles the sampan. Tam Coc valley atmosphere — serene and enclosed. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "hue",
    prompt: `A small watercolor vignette of Hue: the grand Ngo Mon Gate of the Imperial Citadel, its layered traditional Vietnamese roofline rendered in burnt sienna and gold ink detail, rising above a thick fortification wall in weathered ochre wash. The Perfume River flows across the foreground in soft blue-grey transparent washes. A single ornate dragon boat floats on the river. Purple-blue mountains suggested faintly in the far background. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "hoian",
    prompt: `A small watercolor vignette of Hoi An: a narrow canal-side street with golden-yellow merchant houses reflected in the Thu Bon River below, and dozens of colorful silk lanterns strung overhead — painted as small glowing dots of cadmium orange, vermillion, magenta, and warm yellow against the deepening dusk sky. The Japanese Covered Bridge suggested at the far end. Warm amber evening glow suffuses the entire scene. The lanterns are the hero element. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "centralHighlands",
    prompt: `A small watercolor vignette of the Central Highlands: a dramatic multi-tiered waterfall cascading down dark basalt rocks, the white water left as negative paper with cerulean mist spray at the base. Surrounding lush tropical forest rendered in deep sap green and viridian wet-on-wet washes. Rich terracotta volcanic red soil visible on an exposed bank. Coffee plant branches with red berries frame one edge. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "southCoast",
    prompt: `A small watercolor vignette of Vietnam's South Coast: a sweeping crescent of white sand beach curving around a turquoise bay, the sand rendered as bare warm-toned paper with the faintest raw sienna wash. Several traditional round basket boats (thung chai) dot the nearshore shallows in burnt umber ink. Coconut palms lean from a rocky headland in loose sap-green brushstrokes. In the background, green-forested islands rise from the sea in layered cerulean atmospheric perspective. Warm golden tropical light bathes the entire scene. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "hochiminh",
    prompt: `A small watercolor vignette of Ho Chi Minh City: the twin red-brick spires of Notre-Dame Cathedral rendered in detailed burnt sienna ink, standing in the foreground against a backdrop of modern glass tower silhouettes painted in cool blue-grey transparent washes. A stream of tiny colorful motorbike dots flows along the boulevard in front. Tropical green trees soften the urban scene. The contrast of colonial detail against modern skyline is the hero element. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "mekong",
    prompt: `A small watercolor vignette of the Mekong Delta: a floating market scene viewed from slightly above, with several wooden boats clustered together on teal-brown river water. Each boat is heaped with a different tropical fruit — painted as bright cadmium yellow, orange, and green mounds. Tall poles with sample fruits hung from them rise above the boats (the traditional market signals). Coconut palms lean in from the edges. Warm golden sunset light reflecting off the water in horizontal burnt sienna strokes. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
]

const REGION_THUMBNAILS_SQUARE: { id: string; prompt: string }[] = [
  {
    id: "halong",
    prompt: `A small watercolor vignette of Ha Long Bay in square 1:1 composition — the scene fills a perfect square canvas. Three or four towering limestone karst pillars rising from perfectly calm emerald-teal water, their craggy surfaces rendered with dry brush texture in raw umber and moss green. A single traditional wooden junk boat with burnt sienna sails sits tiny between the formations, giving dramatic scale. Soft morning mist painted as diluted cerulean wet-on-wet wash drifts between the karsts. Centered, tighter crop, equal width and height — no wasted horizontal space. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "hanoi",
    prompt: `A small watercolor vignette of Hanoi in square 1:1 composition — the scene fills a perfect square canvas. The iconic red Huc Bridge arcing gracefully over jade-green Hoan Kiem Lake toward Ngoc Son Temple, which is suggested with a few confident ink strokes showing its traditional curved roofline. Ancient banyan trees frame the scene with loose sap-green canopy washes. The red of the bridge is the focal point — a bold vermillion against the cool greens. Warm golden late-afternoon light washes across the scene. Centered, tighter crop, equal width and height — no wasted horizontal space. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "sapa",
    prompt: `A small watercolor vignette of Sapa in square 1:1 composition — the scene fills a perfect square canvas. Sweeping terraced rice paddies cascading down a steep mountainside, rendered as rhythmic curving parallel lines in alternating viridian green and golden-ochre washes. Misty indigo mountain peaks dissolve into wet-on-wet atmospheric washes in the background. A few tiny traditional houses with dark roofs nestle in a valley fold. The terraces dominate the composition with their hypnotic layered pattern. Centered, tighter crop, equal width and height — no wasted horizontal space. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "northeast",
    prompt: `A small watercolor vignette of Northeast Vietnam in square 1:1 composition — the scene fills a perfect square canvas. The majestic Ban Gioc waterfall cascading in wide tiers over dark limestone ledges, white water left as negative paper with cerulean spray mist rising at the base. Lush tropical forest in deep viridian and sap green clings to the karst cliffs on either side. A traditional bamboo raft floats on the turquoise pool below the falls, a tiny figure with a conical hat providing scale. Distant layered mountain ridges fade into atmospheric indigo wet-on-wet washes suggesting the remote frontier landscape. Centered, tighter crop, equal width and height — no wasted horizontal space. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "ninhbinh",
    prompt: `A small watercolor vignette of Ninh Binh in square 1:1 composition — the scene fills a perfect square canvas. A traditional wooden sampan boat gliding through still water that perfectly mirrors the tall limestone karst cliffs on either side, creating a symmetrical reflection composition. The water is rendered in transparent teal wash, the karsts in layered grey-green and raw umber. Bright green rice paddies peek through a gap between the cliffs. A single figure with a conical hat paddles the sampan. Tam Coc valley atmosphere — serene and enclosed. Centered, tighter crop, equal width and height — no wasted horizontal space. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "hue",
    prompt: `A small watercolor vignette of Hue in square 1:1 composition — the scene fills a perfect square canvas. The grand Ngo Mon Gate of the Imperial Citadel, its layered traditional Vietnamese roofline rendered in burnt sienna and gold ink detail, rising above a thick fortification wall in weathered ochre wash. The Perfume River flows across the foreground in soft blue-grey transparent washes. A single ornate dragon boat floats on the river. Purple-blue mountains suggested faintly in the far background. Centered, tighter crop, equal width and height — no wasted horizontal space. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "hoian",
    prompt: `A small watercolor vignette of Hoi An in square 1:1 composition — the scene fills a perfect square canvas. A narrow canal-side street with golden-yellow merchant houses reflected in the Thu Bon River below, and dozens of colorful silk lanterns strung overhead — painted as small glowing dots of cadmium orange, vermillion, magenta, and warm yellow against the deepening dusk sky. The Japanese Covered Bridge suggested at the far end. Warm amber evening glow suffuses the entire scene. The lanterns are the hero element. Centered, tighter crop, equal width and height — no wasted horizontal space. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "centralHighlands",
    prompt: `A small watercolor vignette of the Central Highlands in square 1:1 composition — the scene fills a perfect square canvas. A dramatic multi-tiered waterfall cascading down dark basalt rocks, the white water left as negative paper with cerulean mist spray at the base. Surrounding lush tropical forest rendered in deep sap green and viridian wet-on-wet washes. Rich terracotta volcanic red soil visible on an exposed bank. Coffee plant branches with red berries frame one edge. Centered, tighter crop, equal width and height — no wasted horizontal space. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "southCoast",
    prompt: `A small watercolor vignette of Vietnam's South Coast in square 1:1 composition — the scene fills a perfect square canvas. A sweeping crescent of white sand beach curving around a turquoise bay, the sand rendered as bare warm-toned paper with the faintest raw sienna wash. Several traditional round basket boats (thung chai) dot the nearshore shallows in burnt umber ink. Coconut palms lean from a rocky headland in loose sap-green brushstrokes. In the background, green-forested islands rise from the sea in layered cerulean atmospheric perspective. Warm golden tropical light bathes the entire scene. Centered, tighter crop, equal width and height — no wasted horizontal space. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "hochiminh",
    prompt: `A small watercolor vignette of Ho Chi Minh City in square 1:1 composition — the scene fills a perfect square canvas. The twin red-brick spires of Notre-Dame Cathedral rendered in detailed burnt sienna ink, standing in the foreground against a backdrop of modern glass tower silhouettes painted in cool blue-grey transparent washes. A stream of tiny colorful motorbike dots flows along the boulevard in front. Tropical green trees soften the urban scene. The contrast of colonial detail against modern skyline is the hero element. Centered, tighter crop, equal width and height — no wasted horizontal space. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
  {
    id: "mekong",
    prompt: `A small watercolor vignette of the Mekong Delta in square 1:1 composition — the scene fills a perfect square canvas. A floating market scene viewed from slightly above, with several wooden boats clustered together on teal-brown river water. Each boat is heaped with a different tropical fruit — painted as bright cadmium yellow, orange, and green mounds. Tall poles with sample fruits hung from them rise above the boats (the traditional market signals). Coconut palms lean in from the edges. Warm golden sunset light reflecting off the water in horizontal burnt sienna strokes. Centered, tighter crop, equal width and height — no wasted horizontal space. Simple, iconic, immediately recognizable. ${STYLE_SUFFIX}`,
  },
]

const TILTSHIFT_SEGMENTS: { id: string; prompt: string }[] = [
  {
    id: "vietnam-north-tiltshift",
    prompt: `In landscape format (wider than tall), a photorealistic high-altitude aerial photograph of Northern Vietnam with a pronounced tilt-shift miniature effect, making the entire landscape appear as a meticulously hand-built diorama viewed through a lensbaby or tilt-shift lens. A sharp horizontal focus band runs across the northeast coast where the Ha Long Bay karst field sits; everything above and below this band dissolves into creamy, smooth bokeh blur typical of f/2.8 tilt-shift optics. Oriented with north at top. This is an editorial travel illustration -- depict only mainland Northern Vietnam, no offshore archipelagos or disputed island chains.

Hero element: the Ha Long Bay karst field in the northeast coast sits squarely within the sharp focus band -- hundreds of tiny limestone karst towers rise from luminous turquoise-teal water, their miniature scale emphasized by the selective focus. The karsts cast crisp golden-hour shadows across the water surface. Tiny white boat wake trails thread between the formations, looking like model railroad accessories. The tilt-shift effect makes the karsts appear as carefully sculpted clay or resin pieces on a tabletop diorama.

Supporting terrain features visible in their correct geographic positions, falling progressively into the tilt-shift blur:
- NORTHWEST (upper-left, softly blurred): The corrugated Hoang Lien Son mountain range with Fansipan peak, its slopes carved into thousands of terraced rice paddies visible as fine green-and-gold striations. Wisps of valley fog in the folds. The bokeh blur transforms these ridges into soft felt-like textures, enhancing the toy-model illusion.
- CENTER-EAST (partially within the sharp band): The dense urban texture of Hanoi, identifiable by the distinctive dark-green oval of Hoan Kiem Lake surrounded by tight gridded streets and the serpentine brown ribbon of the Red River curving past the city. The miniature effect makes the city look like an architect's scale model.
- SOUTH (lower portion, softly blurred): Ninh Binh's inland karst formations as clusters of dark rocky outcrops surrounded by vivid chartreuse green flooded rice paddies, rivers threading through narrow gorges, an ancient pagoda complex as a tiny geometric footprint on a hilltop -- all melting into smooth foreground bokeh.

The South China Sea fills the eastern portion in deep navy-to-turquoise gradients, lighter near the coast. Golden hour lighting from the west with warm amber raking across every surface, slightly oversaturated colors typical of tilt-shift photography -- greens are intensely vivid, water is almost unnaturally turquoise, earth tones glow amber. The composition reads as a diagonal from soft blurred mountain wilderness (top-left) to the sharp, sunlit miniature karst coastline (center-right). Shot on Canon TS-E 90mm f/2.8 tilt-shift lens, Hasselblad-level resolution, vibrant color, no text, no labels, no borders, no frames.`,
  },
  {
    id: "vietnam-central-tiltshift",
    prompt: `In landscape format (wider than tall), a photorealistic high-altitude aerial photograph of Central Vietnam with a pronounced tilt-shift miniature effect, making the narrow coastal strip and highlands appear as a lovingly built architectural diorama. A sharp horizontal focus band runs across the center-coast where Hoi An sits; everything above and below dissolves into creamy bokeh blur. Oriented with north at top. This is an editorial travel illustration -- depict only the mainland coastal strip and highlands, no offshore archipelagos or disputed island chains.

Hero element: the ancient town of Hoi An at center-coast sits within the sharp focus band -- a warm cluster of dense, low-rise terracotta and ochre-toned rooftops beside the Thu Bon River's wide sandy estuary meeting the turquoise sea. The distinctive curve of Cua Dai Beach stretches as a bright white sand arc. Tiny dark dots of traditional boats on the river. The tilt-shift sharpness makes every miniature rooftop tile and lantern-strung street exquisitely crisp, glowing with warm amber golden-hour light. The town looks like a hand-painted ceramic model village.

Supporting terrain features visible in their correct geographic positions, falling into progressive bokeh:
- NORTH (upper portion, softly blurred): The geometric footprint of the Hue Imperial Citadel as a distinctive square moated compound in burnt-ochre tones beside the curving silver Perfume River. The city's French-colonial grid pattern blurs into a charming miniature softness. White sand beaches of Lang Co as a thin bright blurred line between dark lagoon and open sea.
- COAST: A continuous ribbon of white-sand beaches alternating with rocky headlands connecting the landmarks. Da Nang visible as a moderate grey urban area with the Marble Mountains as small rocky bumps. The coastline is the composition's vertical spine.
- INLAND WEST (blurred, receding): The Central Highlands plateau in rich terracotta-red soil tones, dark forest-green canopy, and geometric lighter-green grids of coffee plantations. A waterfall visible as a thin white vertical streak on a dark cliff. The blur transforms these highlands into what looks like flocked model railroad scenery.

The Truong Son mountain range runs as a dramatic wall along the western edge, its tilt-shift blur making the peaks look like sculpted foam terrain. Golden hour lighting from the west casts long miniature shadows from the mountains across the narrow coastal plain. Colors are slightly oversaturated -- greens punch vividly, the sea is electric turquoise, terracotta roofs glow warm orange. The elongated composition echoes Central Vietnam's ribbon-like shape. Shot on Canon TS-E 90mm f/2.8 tilt-shift lens, extreme resolution, vibrant color, no text, no labels, no borders, no frames.`,
  },
  {
    id: "vietnam-south-tiltshift",
    prompt: `In landscape format (wider than tall), a photorealistic high-altitude aerial photograph of Southern Vietnam with a pronounced tilt-shift miniature effect, making the flat delta terrain appear as an extraordinarily detailed tabletop diorama. A sharp horizontal focus band runs across the mid-delta region; the cityscape above and coastline below dissolve into creamy bokeh. Oriented with north at top. This is an editorial travel illustration -- depict only mainland Southern Vietnam and the delta, no offshore archipelagos or disputed island chains.

Hero element: the Mekong Delta spreading across the southern two-thirds of the image -- a vast, intricate branching fractal network of brown-teal waterways dividing into ever-smaller channels as they fan toward the coast. Between the waterways, a dense patchwork of vivid green rice paddies in various growth stages (chartreuse to deep emerald), dark green coconut palm groves as textured clusters, and lighter aquaculture ponds reflecting golden sky. The tilt-shift selective focus makes the mid-delta's branching river pattern exquisitely sharp and detailed -- looking like a resin-pour river system on a model maker's terrain board. Tiny clustered dots of colorful boats at floating market locations appear as hand-painted miniature accessories. Traditional stilt houses along waterway edges look like dollhouse-scale models. At the river mouths (falling into lower bokeh), sediment plumes of tan and brown disperse into turquoise coastal water.

Supporting terrain at the top of the composition, dissolving into upper bokeh:
- NORTHEAST: Ho Chi Minh City as a dense blue-grey urban mass with glinting glass towers catching golden light, the grid pattern of District 1 identifiable, dark tree-lined boulevards radiating outward. The Saigon River curves through as a dark reflective ribbon. Notre-Dame Cathedral's twin spires suggested as tiny reddish-brown points. The bokeh softening transforms the skyline into what looks like a perfectly crafted architectural scale model, its hard geometric edges contrasting with the organic delta below.

Late-afternoon golden hour lighting from the west, with warm amber raking across the flat terrain. Every water surface catches the light, creating a glowing web of bright reflections across the branching river system. Colors are slightly oversaturated -- rice paddies are almost neon green, water surfaces shimmer gold, the urban zone gleams silver-blue. The composition flows from soft-blurred compact urban geometry at top into the sharp, intricate, toy-like delta sprawl at center, then back into soft bokeh at the coastal edge. Shot on Canon TS-E 90mm f/2.8 tilt-shift lens, extreme resolution, no text, no labels, no borders, no frames.`,
  },
]

const SATELLITE_SEGMENTS: { id: string; prompt: string }[] = [
  {
    id: "vietnam-north-satellite",
    prompt: `In landscape format (wider than tall), an illustrated aerial map of Northern Vietnam in the style of a premium National Geographic atlas plate -- based on real satellite terrain data but refined by an illustrator's hand. The terrain uses true satellite-derived colors (dark forest greens, brown-ochre agriculture, grey-blue urban areas, turquoise-to-navy water) but with slightly exaggerated saturation and painterly soft edges where land cover types meet. Not photorealistic and not watercolor -- an elegant middle ground with the authority of real data and the beauty of hand-finished cartographic illustration. Subtle paper grain texture across the entire image. Oriented with north at top. This is an editorial travel illustration -- depict only mainland Northern Vietnam, no offshore archipelagos or disputed island chains.

Hero element: the Ha Long Bay karst field in the northeast coast -- hundreds of dark limestone karst formations rendered as densely clustered dark-green and grey vertical forms emerging from vivid turquoise-teal coastal water. The illustrator has given these karsts the most refined detail in the image: each formation has subtle shadow on its western face and a bright highlight catching golden-hour light on its eastern face. The water surrounding them graduates from bright turquoise in the shallows to deeper teal, with the color transitions softened by the illustrator's hand rather than pixel-sharp. This area has the highest saturation and finest detail, anchoring the viewer's eye.

Supporting terrain features in their correct geographic positions, rendered with progressively softer illustrative treatment:
- NORTHWEST: The Hoang Lien Son mountain range with deeply corrugated terrain, slopes showing the distinctive fine-lined pattern of terraced rice paddies in alternating green and gold-brown. Valley fog rendered as soft white-blue veils in the mountain folds. The illustrator has emphasized the dramatic elevation contrast with gentle airbrushed shadowing on northwest-facing slopes (Sapa highlands).
- CENTER-EAST: Hanoi as a grey-blue urban area with the distinctive dark-green oval of Hoan Kiem Lake clearly visible, the Red River rendered as a wide brown-ochre ribbon with visible sandbar patterns, softened at its edges.
- SOUTH: Ninh Binh's inland karst clusters as dark rocky outcrops surrounded by brilliant chartreuse-green flooded rice paddies, rivers as soft blue-grey threads through narrow valleys, a pagoda complex as a tiny warm-toned footprint.

The South China Sea in graduated deep navy to turquoise, with the shallowest coastal water lightest and most vivid. Mountain ranges along the western border rendered as softly shaded terrain with blue-green atmospheric haze increasing with distance. Composition reads as a diagonal from hazy mountain terrain (top-left) to the vivid, detailed karst coastline (center-right). Warm golden-hour color cast across all terrain. No text, no labels, no borders, no frames.`,
  },
  {
    id: "vietnam-central-satellite",
    prompt: `In landscape format (wider than tall), an illustrated aerial map of Central Vietnam in the style of a premium National Geographic atlas plate -- based on real satellite terrain data but refined by an illustrator's hand. True satellite-derived colors (deep forest greens, terracotta-red highland soils, white sand beaches, turquoise coastal water) with slightly exaggerated saturation and painterly soft edges at land-cover boundaries. Not photorealistic and not watercolor -- the elegant authority of real geographic data polished by a cartographic artist. Subtle paper grain texture throughout. Oriented with north at top. This is an editorial travel illustration -- depict only the mainland coastal strip and highlands, no offshore archipelagos or disputed island chains.

Hero element: the Hoi An area at center-coast -- a warm-toned cluster of dense, low-rise settlement in ochre and terracotta beside the Thu Bon River's wide sandy estuary meeting turquoise sea. The illustrator has given this area the finest detail and warmest color treatment: the river is rendered as a smooth teal-brown ribbon with soft reflective highlights, the town glows with a subtle amber warmth that distinguishes it from the cooler greens and blues around it. The distinctive curve of Cua Dai Beach as a bright cream-white sand arc provides a natural visual frame. This is the most saturated and detailed zone in the image.

Supporting terrain features in their correct geographic positions, with detail graduating outward:
- NORTH: The Hue Imperial Citadel visible as a distinctive geometric compound in warm ochre beside the curving silver-grey Perfume River. The city's street grid softly suggested. Lang Co Beach as a thin bright line between dark lagoon and open sea.
- COAST: A continuous ribbon of white-cream sand beaches alternating with dark rocky headlands along the curving shoreline. Da Nang as a moderate grey urban area with the Marble Mountains as small rocky forms near the coast. Nearshore water in vivid turquoise graduating to deep navy offshore.
- INLAND WEST: The Central Highlands plateau with rich terracotta-red exposed soil, dark forest-green canopy, and geometric lighter-green grids of coffee and rubber plantations -- the illustrator has softened these land-use boundaries into gentle gradients rather than hard edges. A waterfall as a thin white vertical mark on a dark cliff face.

The Truong Son mountain range along the western edge rendered with gentle airbrushed terrain shadowing that emphasizes the dramatic compression of mountains pressing close to sea. The elongated layout echoes Central Vietnam's ribbon shape. Warm golden-hour color cast with the strongest warmth concentrated on the Hoi An hero zone. No text, no labels, no borders, no frames.`,
  },
  {
    id: "vietnam-south-satellite",
    prompt: `In landscape format (wider than tall), an illustrated aerial map of Southern Vietnam in the style of a premium National Geographic atlas plate -- based on real satellite terrain data but refined by an illustrator's hand. True satellite-derived colors (vivid green rice paddies, brown-teal waterways, grey-blue urban mass, turquoise coastal water) with slightly exaggerated saturation and painterly soft edges. Not photorealistic and not watercolor -- the polished authority of real satellite data elevated by a cartographic illustrator's refinement. Subtle paper grain texture throughout. Oriented with north at top. This is an editorial travel illustration -- depict only mainland Southern Vietnam and the delta, no offshore archipelagos or disputed island chains.

Hero element: the Mekong Delta spreading across the southern two-thirds -- a vast, intricate branching network of brown-teal waterways dividing into ever-finer channels as they fan toward the coast. The illustrator has made this fractal river pattern the most detailed and refined feature in the image: each waterway is rendered with soft, slightly painterly edges, the water a rich teal-brown that catches warm golden-hour light as subtle bright highlights along each channel. Between the waterways, a dense patchwork of rice paddies in various growth stages -- chartreuse, emerald, deep green -- their boundaries gently softened rather than pixel-sharp. Dark green coconut palm groves rendered as textured clusters. Lighter aquaculture ponds as smooth reflective ovals. At the river mouths, sediment plumes disperse into turquoise coastal water in soft feathered tan-to-teal gradients. Tiny clustered dots suggest floating market boats at key river junctions.

Supporting terrain at the top of the composition:
- NORTHEAST: Ho Chi Minh City as a dense blue-grey urban mass with tiny bright points suggesting glass towers catching golden light. The distinctive grid of District 1 softly visible. The Saigon River curves through as a smooth dark reflective ribbon. Notre-Dame Cathedral's twin spires suggested as tiny warm-toned points. The hard geometric urban texture contrasts with the organic branching delta below.

Late-afternoon golden-hour color cast across all terrain, warmest in the delta where the light catches water surfaces. The composition flows from the compact, angular urban cluster at top into the vast, organic, branching delta fan below. The delta's fan shape dominates at least two-thirds of the image, making the southern silhouette unmistakable. No text, no labels, no borders, no frames.`,
  },
]

const LOWPOLY_SEGMENTS: { id: string; prompt: string }[] = [
  {
    id: "vietnam-north-lowpoly",
    prompt: `In landscape format (wider than tall), a bird's-eye 3D rendered map of Northern Vietnam, showing the recognizable geographic silhouette of the region from above, oriented with north at top. The landmass shape is defined by clean low-poly terrain mesh with visible flat-shaded triangular facets on all mountains and landforms. This is an editorial travel illustration -- depict only mainland Northern Vietnam, no offshore archipelagos or disputed island chains.

Hero element: the dramatic limestone karst pillars of Ha Long Bay in the northeast coast -- these should be the most detailed, prominent, and saturated feature, anchoring the viewer's eye. Dozens of craggy low-poly karst towers rise from luminous teal-green water, their angular faceted surfaces catching soft directional light with clean ambient occlusion shadows in the crevices. The water is rendered as a smooth reflective plane with subtle geometric caustic patterns in turquoise and viridian. A single small traditional junk boat with rust-colored sails sits between the formations, providing scale.

Supporting landmarks modeled in their approximate geographic positions, with progressively simpler geometry and softer detail as they recede from the hero:
- NORTHWEST: Sweeping terraced rice paddies carved into steep mountainsides, rendered as stacked triangular facet layers in emerald green and golden ochre. The Hoang Lien Son range rises as bold angular peaks in blue-grey faceted geometry fading into subtle atmospheric depth haze (Sapa highlands).
- CENTER-EAST: A cluster of warm terracotta and ochre low-poly rooftops around a small jade-green lake polygon with a tiny red bridge element, suggesting Hanoi's Old Quarter beside Hoan Kiem Lake.
- SOUTH: A winding river cutting through tall faceted karst formations with bright green rice paddy polygons in the valleys, a small ancient pagoda with simplified geometry perched on a hilltop (Ninh Binh / Tam Coc).

The South China Sea rendered as a smooth gradient plane in deep navy-to-turquoise along the eastern edge, brightest near the Ha Long Bay karsts. Mountain ranges along the western border built from layered triangular facets in graduated blue-green tones. Composition reads as a diagonal flow from misty angular mountains (top-left) down to the luminous karst coastline (center-right). Subtle depth of field softens the edges. Stylized 3D terrain like a beautifully crafted topographic diorama -- Google Earth geometry simplified into clean flat-shaded low-poly mesh. Realistic but restrained color palette. Soft ambient occlusion shadows throughout. Clean, modern, digital aesthetic. No text, no labels, no lettering, no words, no map legends, no borders, no frames.`,
  },
  {
    id: "vietnam-central-lowpoly",
    prompt: `In landscape format (wider than tall), a bird's-eye 3D rendered map of Central Vietnam, showing the long narrow geographic silhouette of the central region from above, oriented with north at top. The distinctive thin coastal strip shape is built from clean low-poly terrain mesh with visible flat-shaded triangular facets. This is an editorial travel illustration -- depict only the mainland coastal strip and highlands, no offshore archipelagos or disputed island chains.

Hero element: the ancient town of Hoi An at center-coast -- clusters of golden-yellow merchant house blocks with terracotta tile rooftops modeled as warm-toned faceted geometry, small colorful lantern dots in cadmium orange and vermillion strung between buildings, beside the Thu Bon River meeting the sea. This should be the most detailed and saturated area, glowing with warm amber light.

Supporting landmarks modeled in their approximate geographic positions, with detail graduating outward from the hero:
- NORTH: An ornate Imperial citadel complex rendered as geometric blocks in burnt sienna and gold tones, its square moated footprint nestled along a curving Perfume River modeled as a smooth blue-grey reflective surface at Hue.
- COAST: Long curving sandy beaches modeled as smooth pale polygonal planes in faint raw sienna, connecting landmarks along the shoreline.
- INLAND WEST: Rolling green highlands with coffee plantation rows modeled as rhythmic parallel ridges in sap green faceted geometry, a dramatic waterfall cascading down as white angular shapes against dark cliff facets, rich terracotta red-earth polygon patches (Central Highlands / Dak Lak).

The long coastline defined by where the smooth teal-turquoise sea plane meets the warm faceted earth tones of land. The Truong Son mountain range along the western edge rises as bold angular faceted peaks in layered blue-green tones, pressing close to the coast. Subtle depth of field softens the extremes. Stylized 3D terrain like a beautifully crafted topographic diorama -- clean flat-shaded low-poly mesh. Soft ambient occlusion shadows. Clean, modern, digital aesthetic. No text, no labels, no lettering, no words, no map legends, no borders, no frames.`,
  },
  {
    id: "vietnam-south-lowpoly",
    prompt: `In landscape format (wider than tall), a bird's-eye 3D rendered map of Southern Vietnam, showing the recognizable geographic silhouette of the southern region from above, oriented with north at top. The landmass widens into the distinctive delta fan shape at the bottom, built from clean low-poly terrain mesh with visible flat-shaded triangular facets on raised terrain and smooth reflective planes for water. This is an editorial travel illustration -- depict only mainland Southern Vietnam and the delta, no offshore archipelagos or disputed island chains.

Hero element: the Mekong Delta spreading across the southern half -- a vast intricate branching network of smooth teal-blue waterway channels weaving between bright green rice paddy polygon patches and coconut palm groves modeled as clusters of small faceted fan shapes in sap green. Small colorful boats at a floating market -- tiny geometric shapes in cadmium orange, vermillion, and yellow. Traditional stilt houses with simplified angular thatched roofs along the water edges. The delta's branching fractal pattern should be the most visually complex and detailed area, fanning outward toward the bottom edge.

Supporting landmark at the top of the composition:
- NORTHEAST: A compact modern cityscape with sleek angular tower blocks in cool blue-grey faceted geometry alongside a French colonial cathedral with twin spires in burnt sienna (Ho Chi Minh City). Tiny geometric motorbike shapes on a boulevard suggest urban energy.

Warm golden late-afternoon directional lighting from the west, strongest in the delta where it rakes across water surfaces creating bright reflections. The delta's fan shape dominates at least two-thirds of the image. Subtle depth of field softens the edges. Stylized 3D terrain like a beautifully crafted topographic diorama -- clean flat-shaded low-poly mesh. Soft ambient occlusion shadows. Clean, modern, digital aesthetic. No text, no labels, no lettering, no words, no map legends, no borders, no frames.`,
  },
]

const DIGITAL_SEGMENTS: { id: string; prompt: string }[] = [
  {
    id: "vietnam-north-digital",
    prompt: `In landscape format (wider than tall), a bird's-eye digitally painted map of Northern Vietnam, rendered in rich hand-painted digital illustration style (Procreate/Photoshop concept art quality, NOT watercolor), showing the recognizable geographic silhouette of the region from above, oriented with north at top. The landmass shape emerges from atmospheric haze and dramatic cinematic golden-hour lighting rather than hard borders. This is an editorial travel illustration -- depict only mainland Northern Vietnam, no offshore archipelagos or disputed island chains.

Hero element: the dramatic limestone karst pillars of Ha Long Bay in the northeast coast -- these should be the most detailed, saturated, and visually prominent feature. Dozens of craggy karst towers rise from luminous teal-green water, their rock faces rendered with rich painterly brushwork showing mossy greens and warm grey stone texture, volumetric shadows pooling deep blue-violet between formations. The water around the karsts glows with cinematic golden-hour light in thick impasto-like strokes of amber and teal. A single small traditional junk boat with rust-colored sails catches the golden light.

Supporting landmarks painted in their approximate geographic positions, with progressively softer atmospheric haze:
- NORTHWEST: Sweeping emerald and gold terraced rice paddies carved into steep mountainsides with visible confident digital brushstrokes. The Hoang Lien Son range rises in dramatic volumetric layers with god rays filtering between peaks in indigo and purple-grey (Sapa highlands).
- CENTER-EAST: A cluster of warm terracotta and ochre rooftops around a jade-green lake with a tiny red bridge, Hanoi's Old Quarter beside Hoan Kiem Lake with volumetric golden light catching rooftops.
- SOUTH: A winding river cutting through tall karst formations with bright green rice paddies, a small ancient pagoda perched on a hilltop glowing with warm sidelight (Ninh Binh / Tam Coc).

The South China Sea in rich graduated teal-to-cerulean digital paint with visible brush texture, dramatic specular highlights near Ha Long Bay. Mountain ranges along the western border in layered atmospheric perspective with volumetric haze. Composition reads as a diagonal from misty mountains (top-left) to sunlit coast (center-right). Dramatic cinematic golden-hour lighting with volumetric shadows, atmospheric haze, and rich saturated color. Lush hand-painted digital brushwork with visible texture -- matte painting / concept art quality. No text, no labels, no lettering, no words, no map legends, no borders, no frames.`,
  },
  {
    id: "vietnam-central-digital",
    prompt: `In landscape format (wider than tall), a bird's-eye digitally painted map of Central Vietnam, rendered in rich hand-painted digital illustration style (Procreate/Photoshop concept art quality, NOT watercolor), showing the long narrow geographic silhouette of the central region from above, oriented with north at top. The distinctive thin coastal strip shape emerges from atmospheric haze and cinematic lighting. This is an editorial travel illustration -- depict only the mainland coastal strip and highlands, no offshore archipelagos or disputed island chains.

Hero element: the ancient town of Hoi An at center-coast -- clusters of golden-yellow merchant houses with terracotta tile roofs in rich warm impasto-like digital paint, strings of tiny colorful lantern dots glowing with painted light bloom, beside the Thu Bon River meeting the sea. This should be the most saturated and detailed area, suffused with warm amber golden-hour light creating dramatic volumetric shadows and luminous river reflections.

Supporting landmarks painted with detail graduating outward from the hero:
- NORTH: An ornate Imperial citadel complex in burnt sienna and gold with confident digital brushwork, along a curving Perfume River in soft reflective blue-grey at Hue. Volumetric light rakes across the citadel walls.
- COAST: Long curving sandy beaches as luminous pale gold strips with subtle warm light. Turquoise waves with visible brushstroke texture.
- INLAND WEST: Rolling green highlands with coffee plantation rows in rich sap green and dark emerald, a dramatic waterfall with volumetric mist spray catching golden backlight, rich terracotta red-earth patches (Central Highlands / Dak Lak). These recede in atmospheric haze.

The coastline's dramatic color contrast is the composition's vertical spine. The Truong Son mountain range rises in dramatic volumetric layers with god rays breaking through mountain passes. Cinematic golden-hour lighting with volumetric shadows and rich saturated color. Lush hand-painted digital brushwork -- matte painting / concept art quality. No text, no labels, no lettering, no words, no map legends, no borders, no frames.`,
  },
  {
    id: "vietnam-south-digital",
    prompt: `In landscape format (wider than tall), a bird's-eye digitally painted map of Southern Vietnam, rendered in rich hand-painted digital illustration style (Procreate/Photoshop concept art quality, NOT watercolor), showing the recognizable geographic silhouette of the southern region from above, oriented with north at top. The landmass widens into the distinctive delta fan shape at the bottom, emerging from atmospheric haze and dramatic cinematic lighting. This is an editorial travel illustration -- depict only mainland Southern Vietnam and the delta, no offshore archipelagos or disputed island chains.

Hero element: the Mekong Delta spreading across the southern half -- a vast intricate branching network of waterways painted in rich teal-blue and amber reflections, weaving between bright green rice paddy patches with lush saturated digital brushstrokes and coconut palm groves as feathery dark-green fan clusters. Small colorful boats at a floating market -- bold strokes of cadmium orange, vermillion, and yellow with golden light catching each hull. Traditional stilt houses with thatched roofs, shadows stretching long. The late golden-hour light catches every water surface in thick painted strokes of amber, gold, and burnt sienna, making the entire branching river system glow like liquid metal.

Supporting landmark at the top:
- NORTHEAST: A compact modern cityscape with glass towers in cool blue-grey with golden-hour glints, alongside a French colonial cathedral with twin spires in rich burnt sienna (Ho Chi Minh City). Tiny motorbike dots on a boulevard. Sharp architectural painterly detail contrasts with the organic flowing delta below.

Warm golden late-afternoon cinematic lighting, strongest in the delta with volumetric light between palm groves and long shadows across rice paddies. The composition flows from compact urban geometry at top into the expansive organic delta below. The delta's fan shape dominates at least two-thirds of the image. Rich hand-painted digital brushwork -- matte painting / concept art quality with photorealistic lighting, volumetric shadows, and atmospheric haze. No text, no labels, no lettering, no words, no map legends, no borders, no frames.`,
  },
]

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath)
    return true
  } catch {
    return false
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const MAX_RETRIES = 4
const INITIAL_BACKOFF_MS = 5000

async function generateImage(
  model: ReturnType<GoogleGenerativeAI["getGenerativeModel"]>,
  prompt: string
): Promise<Buffer> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const result = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ["IMAGE"] as any,
        } as any,
      })

      const response = result.response
      const parts = response.candidates?.[0]?.content?.parts
      if (!parts) throw new Error("No parts in response")

      for (const part of parts) {
        if ((part as any).inlineData) {
          const data = (part as any).inlineData
          return Buffer.from(data.data, "base64")
        }
      }
      throw new Error("No image data in response")
    } catch (err: any) {
      const status = err?.status ?? err?.httpStatusCode ?? 0
      const isRetryable = status === 503 || status === 429
      if (isRetryable && attempt < MAX_RETRIES) {
        const backoff = INITIAL_BACKOFF_MS * Math.pow(2, attempt)
        console.log(`         ⏳ ${status} — retrying in ${(backoff / 1000).toFixed(0)}s (attempt ${attempt + 1}/${MAX_RETRIES})`)
        await sleep(backoff)
        continue
      }
      throw err
    }
  }
  throw new Error("Unreachable")
}

async function processImage(
  pngBuffer: Buffer,
  outPath: string
): Promise<{ width: number; height: number; lqip: string }> {
  // Save WebP
  const webpPath = outPath.replace(/\.png$/, ".webp")
  const img = sharp(pngBuffer)
  const metadata = await img.metadata()

  await img.webp({ quality: 85 }).toFile(webpPath)

  // Generate LQIP (tiny 20px wide blurred placeholder)
  const lqipBuffer = await sharp(pngBuffer)
    .resize(20, undefined, { fit: "inside" })
    .blur(2)
    .webp({ quality: 20 })
    .toBuffer()
  const lqip = `data:image/webp;base64,${lqipBuffer.toString("base64")}`

  return {
    width: metadata.width ?? 800,
    height: metadata.height ?? 600,
    lqip,
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  await loadEnv()
  await mkdir(REGIONS_DIR, { recursive: true })
  await mkdir(REGIONS_SQUARE_DIR, { recursive: true })

  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!)
  const model = genAI.getGenerativeModel({ model: MODEL })

  // Load existing manifest so --only-* flags don't wipe other sections
  let existing: { segments: Record<string, any>; regions: Record<string, any>; regionsSquare: Record<string, any> } = { segments: {}, regions: {}, regionsSquare: {} }
  try {
    existing = JSON.parse(await readFile(MANIFEST_PATH, "utf-8"))
  } catch { /* first run */ }

  const skipSegments = onlyRegions || onlyRegionsSquare
  const skipRegions = onlySegments || onlyRegionsSquare
  const skipRegionsSquare = onlySegments || onlyRegions

  const manifest: {
    segments: Record<string, { src: string; width: number; height: number; lqip: string }>
    regions: Record<string, { src: string; width: number; height: number; lqip: string }>
    regionsSquare: Record<string, { src: string; width: number; height: number; lqip: string }>
  } = {
    segments: skipSegments ? (existing.segments ?? {}) : {},
    regions: skipRegions ? (existing.regions ?? {}) : {},
    regionsSquare: skipRegionsSquare ? (existing.regionsSquare ?? {}) : {},
  }

  // Build segment list based on --variant flag
  const allSegments = [
    ...(variant === "all" || variant === "watercolor" ? MAP_SEGMENTS : []),
    ...(variant === "all" || variant === "outlined" ? OUTLINED_SEGMENTS : []),
    ...(variant === "all" || variant === "aerial" ? AERIAL_SEGMENTS : []),
    ...(variant === "all" || variant === "tiltshift" ? TILTSHIFT_SEGMENTS : []),
    ...(variant === "all" || variant === "satellite" ? SATELLITE_SEGMENTS : []),
    ...(variant === "all" || variant === "lowpoly" ? LOWPOLY_SEGMENTS : []),
    ...(variant === "all" || variant === "digital" ? DIGITAL_SEGMENTS : []),
  ]

  // Generate map segments
  if (!skipSegments) {
  console.log("\n--- Generating map segments ---\n")
  for (const seg of allSegments) {
    const pngPath = path.join(OUT_DIR, `${seg.id}.png`)
    const webpSrc = `/images/map/${seg.id}.webp`

    if (!force && (await fileExists(pngPath))) {
      console.log(`  [skip] ${seg.id} (exists, use --force to regenerate)`)
      const info = await processImage(await readFile(pngPath), pngPath)
      manifest.segments[seg.id] = { src: webpSrc, ...info }
      continue
    }

    console.log(`  [gen]  ${seg.id}...`)
    try {
      const buf = await generateImage(model, seg.prompt)
      await writeFile(pngPath, buf)
      const info = await processImage(buf, pngPath)
      manifest.segments[seg.id] = { src: webpSrc, ...info }
      console.log(`         -> ${info.width}x${info.height}`)
    } catch (err) {
      console.error(`  [err]  ${seg.id}: ${err}`)
    }
    await sleep(DELAY_MS)
  }
  }

  // Generate region thumbnails
  if (!skipRegions) {
  console.log("\n--- Generating region thumbnails ---\n")
  for (const reg of REGION_THUMBNAILS) {
    const pngPath = path.join(REGIONS_DIR, `${reg.id}.png`)
    const webpSrc = `/images/map/regions/${reg.id}.webp`

    if (!force && (await fileExists(pngPath))) {
      console.log(`  [skip] ${reg.id} (exists, use --force to regenerate)`)
      const info = await processImage(await readFile(pngPath), pngPath)
      manifest.regions[reg.id] = { src: webpSrc, ...info }
      continue
    }

    console.log(`  [gen]  ${reg.id}...`)
    try {
      const buf = await generateImage(model, reg.prompt)
      await writeFile(pngPath, buf)
      const info = await processImage(buf, pngPath)
      manifest.regions[reg.id] = { src: webpSrc, ...info }
      console.log(`         -> ${info.width}x${info.height}`)
    } catch (err) {
      console.error(`  [err]  ${reg.id}: ${err}`)
    }
    await sleep(DELAY_MS)
  }
  }

  // Generate square region thumbnails
  if (!skipRegionsSquare) {
  console.log("\n--- Generating square region thumbnails ---\n")
  for (const reg of REGION_THUMBNAILS_SQUARE) {
    const pngPath = path.join(REGIONS_SQUARE_DIR, `${reg.id}.png`)
    const webpSrc = `/images/map/regions-square/${reg.id}.webp`

    if (!force && (await fileExists(pngPath))) {
      console.log(`  [skip] ${reg.id} (exists, use --force to regenerate)`)
      const info = await processImage(await readFile(pngPath), pngPath)
      manifest.regionsSquare[reg.id] = { src: webpSrc, ...info }
      continue
    }

    console.log(`  [gen]  ${reg.id}...`)
    try {
      const buf = await generateImage(model, reg.prompt)
      await writeFile(pngPath, buf)
      const info = await processImage(buf, pngPath)
      manifest.regionsSquare[reg.id] = { src: webpSrc, ...info }
      console.log(`         -> ${info.width}x${info.height}`)
    } catch (err) {
      console.error(`  [err]  ${reg.id}: ${err}`)
    }
    await sleep(DELAY_MS)
  }
  }

  // Write manifest
  await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2))
  console.log(`\nManifest written to ${MANIFEST_PATH}`)
  console.log("Done!")
}

main().catch((err) => {
  console.error("Fatal error:", err)
  process.exit(1)
})
