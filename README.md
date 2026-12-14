# Varga Photography Website

A modern, mobile-friendly photography portfolio website showcasing travel, nature, and portrait photography. Built with HTML, CSS, and JavaScript.

## 🌍 Live Site

https://vargaphotography.art/

Deployed on Vercel (`vercel.json`). The build only regenerates gallery data; optimized images are committed to the repo.

## ✨ Features

### 🖼️ Gallery
- Category dropdown filter, defaulting to "All photos" (Nature, Landscape, Street, Portrait, Film, Architecture, Other)
- Architecture option appears automatically once photos are added to `assets/images/architecture/`
- Mobile list/grid layout toggle; the grid adapts to screen size
- Full-screen lightbox viewing with keyboard navigation
- Responsive WebP images with `srcset` (400w/800w thumbs, 1920px full)

### 🌐 Multilingual
- English, Hungarian, Chinese
- Auto-detects browser language

### 🌗 Light/Dark Mode
- System preference detection
- Manual toggle with persistence

## 🛠️ Local Development

```bash
npm start          # serve at http://localhost:8000
```

Do not open the HTML files directly via `file://` — the navbar, footer, and translations are loaded with `fetch()` and require an HTTP server.

## 🧪 Build / Images

After adding or changing source photos in `assets/images/<category>/`:

```bash
npm run update     # regenerate WebP images + js/gallery-data.js
```

`npm run update` runs:

- `npm run thumbs` — creates `web/` (1920px), `thumbs/` (800px), and `thumbs/*-400.webp` using ImageMagick (`magick`), plus `assets/images/hero.webp`.
- `npm run data` — rebuilds `js/gallery-data.js`.

Commit the generated `.webp` files. `.vercelignore` excludes the original JPG/PNG sources from deployments because the site only serves the WebP output.

### Photo captions & alt text

Optional per-image metadata lives in `scripts/photo-meta.json`, keyed by `category/filename-without-extension`:

```json
{
  "landscape/landscape_11": {
    "title": "Sunrise over the Huangshan peaks",
    "alt": "Mist rolling between mountain ridges at sunrise",
    "location": "Huangshan, China"
  }
}
```

Run `npm run data` (or `npm run update`) after editing it.

---

### 🎨 Designed & Developed by **Andras Varga**
