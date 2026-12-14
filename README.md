# Amul Kool Gold — Exotic Rose Flavour

Interactive 240-frame scroll-driven HTML5 Canvas showcase for **Amul Kool Gold (Exotic Rose Flavour)**.

## Project Structure

- `index.html` — Sticky scroll animation stage, editorial story beats, product features, showcase, and interactive shop modal.
- `styles.css` — Custom styling for the preloader, floating navigation bar, story cards, and scrub HUD.
- `app.js` — Parallel frame preloader, high-DPI canvas cover renderer, smooth scroll interpolation, chapter navigation, and auto-play controller.
- `frames/` — 240 sequential JPEG frames (`ezgif-frame-001.jpg` to `ezgif-frame-240.jpg`).
- `assets/` — Product showcase photography (`product-showcase.png`).
- `vercel.json` — Zero-build Vercel configuration with long-lived CDN caching for `frames/` and `assets/`.

## Local Development

Run any static HTTP server from the project root:

```bash
python -m http.server 5500
```

Or with Node.js:

```bash
npm run dev
```

Then open `http://localhost:5500`.

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the repository in the Vercel Dashboard (no build command or framework preset required — `vercel.json` sets `outputDirectory: "."`).
3. Or deploy directly via CLI:

```bash
npx vercel --prod
```
