# Glint — small games for sharp minds

Twelve short, original brain-training games across six skills, with a daily mix and a local skill profile.

| Skill | Games |
|---|---|
| Memory | Stepping Stones (repeat a path), Then & Now (spot the change) |
| Attention | Firefly Follow (track moving targets), Then & Now |
| Perception | Glimpse (estimate a count), Fair Cut (split a line), Bend It (match an angle), Bigger Slice (compare areas) |
| Spatial | Looking Glass (pick the reflection), Turn Table (rotation vs. mirror) |
| Rhythm | Echo Beat (tap a rhythm back) |
| Logic | Shape Sudoku (6×6 shapes, unique solution), Next Up (pattern completion) |

## Stack
Plain HTML, CSS and ES modules. No build step and no dependencies, so it is fast and can be hosted on any static host.

- `js/main.js`: routing (`#home`, `#daily`, `#profile`, `#play-<id>`) and pages
- `js/shell.js`: shared game frame (intro → play → result, hint/restart/exit)
- `js/games/*.js`: one file per game, each with its own rules, scoring and `mount(stage, ctx)`
- `js/profile.js`: skill profile from local history (not a clinical or IQ measure)
- `js/store.js`: `localStorage` with an in-memory fallback

## Phone app
Glint is an installable web app (PWA): `manifest.webmanifest` gives it a name, icon and full-screen mode, and `sw.js` caches every file so it works offline. Add any new file to the `FILES` list in `sw.js` (`npm test` checks this).
- **Android (Chrome):** open the site and tap **Install app**, or ⋮ menu → **Add to Home screen**.
- **iPhone (Safari):** open the site, tap **Share** → **Add to Home Screen**.

## Run
```bash
npm start        # serves on http://localhost:8080 (needs python3)
npm test         # logic self-checks (needs node 18+)
```
ES modules need a web server; opening `index.html` as a file won't work.

## Deploy
Live at https://dirtymolecule.github.io/glint/ (GitHub Pages, deploys from `main`). Any static host works.
