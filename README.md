# For Owena

React + Vite. No runtime dependencies beyond React; fonts are self-hosted (`@fontsource`), the tree is generated SVG,
petals / falling photos / fireworks are plain Canvas, the bird flap is native SVG animation. Nothing loads from a CDN.

    npm install
    npm run dev        # develop
    npm run build      # production build -> dist/
    npm run preview    # serve dist/ locally

`dist/` is fully static and uses relative paths (`base: './'`), so it works from any host or sub-folder
(Netlify, Vercel, GitHub Pages, cPanel, ...). Upload the *contents* of `dist/`.

Edit: `src/letter.js` (the letter, untouched), `src/assets/` (photos + song), `src/styles.css` (look).

## Motion & debugging on a phone

- All animations run on one shared `requestAnimationFrame` loop (`src/lib/scheduler.js`) with timestamp-based `dt`,
  pause/resume on visibility, a watchdog for dropped frames, and adaptive quality on slow devices.
- OS "reduce motion" no longer freezes the page: it switches to a *calm* mode (slower, fewer particles, plain fades).
  To restore the old freeze-everything rule set `STRICT_REDUCED_MOTION = true` in `src/lib/motion.js`.
- Open the site with `?debug` at the end of the address (e.g. `https://your-site.vercel.app/?debug`) to see a live panel:
  OS reduce-motion, motion mode, loop running, fps, quality, canvas sizes.
