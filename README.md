# GetGo Travel - Ha Long Bay Cruises

A high-converting single-page travel agency website for Ha Long Bay cruise tours in Vietnam.

## Stack

- Single-file HTML with Tailwind CSS (CDN)
- Plus Jakarta Sans font (Google Fonts)
- Vanilla JS for interactivity
- Python build script to generate HTML from tour data JSON

## Files

- `index.html` - The generated website (ready to deploy)
- `build_site.py` - Python script that reads `data.json` and generates `index.html`
- `data.json` - Tour data (6 Ha Long Bay cruises with pricing, itineraries, and images)

## Development

To regenerate the HTML after editing the build script or data:

```bash
python3 build_site.py
```

## Deployment

The `index.html` file is fully self-contained and can be deployed to any static hosting:
- GitHub Pages
- Netlify
- Vercel
- Any web server
