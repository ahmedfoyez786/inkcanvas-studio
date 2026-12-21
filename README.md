# InkCanvas Studio

An offline-first handwriting, geometry, math, and PDF-annotation canvas for students, engineers, and teachers. It runs entirely in the browser — no account, subscription, or install required.

**Live app:** https://ahmedfoyez786.github.io/inkcanvas-studio/
**User guide:** https://ahmedfoyez786.github.io/inkcanvas-studio/guide.html (also via the **User guide** button in the app; PDF version in this repo)

## Features

- **Infinite canvas and page mode** — endless workspace or structured pages (A4, Letter, slides, custom sizes) with PDF/image backgrounds.
- **Handwriting** — pressure-sensitive pens, highlighter, eraser modes, laser pointer, and palm rejection for stylus use.
- **Technical geometry** — lines, arrows, shapes, polygons, ruler, compass, snapping, node/endpoint editing, quick trim, and CAD-style length/radius/angle dimensions.
- **Math and rich content** — text boxes, LaTeX equations (MathJax), function/equation/point graphs, and images from file or clipboard.
- **PDF workflow** — open multi-page PDFs to annotate, and export notes back to PDF.
- **Selection tools** — box and lasso selection, move/resize/rotate, layers, copy/paste/duplicate, undo/redo.
- **Local, private storage** — notes stay in your browser (IndexedDB, with localStorage fallback) or in a local folder you choose as `.goatnote` files; legacy `.inknote`/`.json` import is supported.
- **Themes** — Midnight Dark, Obsidian AMOLED, Nordic Slate, Warm Charcoal, Clean Light, and Naval Blueprint.

## Project structure

```text
.
├── index.html                  # Page markup only
├── guide.html                  # User guide page
├── assets/
│   ├── css/
│   │   └── styles.css          # All styles
│   ├── js/
│   │   ├── app.js              # Main application logic
│   │   ├── splash.js           # Splash screen dismissal
│   │   └── mathjax-config.js   # MathJax configuration (loads before MathJax)
│   └── img/
│       └── favicon.svg
└── README.md
```

There is no build step. PDF.js and MathJax are loaded from CDNs; the core drawing app still works without them, but PDF opening and LaTeX rendering need an internet connection the first time.

## Run locally

Serve the folder with any static server (recommended, so browser storage and folder sync behave like they do online):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

The layout is responsive: phones get a two-row toolbar, slide-over explorer, and larger touch targets; tablets and desktops keep the full workspace. For local folder sync, use a desktop Chromium browser (Chrome/Edge), as mobile browsers do not support direct folder access.

## Privacy

Notes are stored locally in your browser or in a folder you select. The only network requests are the PDF.js/MathJax CDN files and a check of the GitHub API for update notes.

## Compatibility notes

- Existing `.goatnote`, `.inknote`, and `.json` backups remain importable.
- Browser storage keys are unchanged, so notes saved by the single-file version on the same origin are preserved.

## Author

Created and maintained by **Foyez Ahmed** ([@ahmedfoyez786](https://github.com/ahmedfoyez786)).
