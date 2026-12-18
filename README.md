# 3:40

Escape room horror punta e clicca. Un'ora di tempo reale per scappare dallo scantinato prima che lui torni.

**Gioca:** https://brunopunzo20.github.io/3-40/ — da telefono, apri il link e scegli «Aggiungi a schermata Home» per installarlo.
**File unico (anche offline):** https://brunopunzo20.github.io/3-40/3-40.html

## Struttura

- `game/` — il gioco (HTML, CSS, JS senza build) e la PWA (`manifest.webmanifest`, `sw.js`)
- `art/originali/` — le immagini generate con l'AI, prima della conversione
- `tools/` — `import-images.py` (immagini → `game/img`), `items3d.js` (oggetti 3D con Three.js), `build-single.js` (file unico), `icons.js`
- `tests/` — `npm test` (regole, timer, spaventi), `node tests/ui.smoke.js` e `node tests/pwa.smoke.js` (Playwright)
- `docs/` — progetto e piano

A ogni push su `main` il workflow pubblica il sito sul ramo `gh-pages`.
Quando cambiano codice o immagini, alza `CACHE` in `game/sw.js` perché chi l'ha installato riceva la versione nuova.
