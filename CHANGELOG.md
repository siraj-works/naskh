# Changelog

## 0.1.1 (2026-11-29)
- TypeScript declarations now match the published package name and both entry
  points. Previously `index.d.ts` declared `module 'naskh'`, so TypeScript users
  of `@siraj-works/naskh` got no types at all. Added `pdfkit.d.ts` and `types`
  conditions to the `exports` map (works with `node`, `node16`/`nodenext` and
  `bundler` resolution); verified with `tsc --strict` under all three.
- README: corrected the license note (the Amiri font does ship in `assets/`),
  documented TypeScript support.

## 0.1.0 (2026-11-28)
- Initial release: UAX#9 bidi reordering (via bidi-js), contextual Arabic
  shaping (U+0621–U+064A, tatweel, lam-alef), visual piece decomposition for
  script-itemizing engines (pdfkit/fontkit, node-canvas/Pango), pdfkit
  drawText/drawParagraphs integration, generic presentation-form path,
  idempotency guard, multiline paragraphs, automated tests incl. conformance
  cross-check against bidi-js and rendered before/after artifacts. Pre-release review fixes: surrogate-pair-safe
bidi run indexing (emoji no longer corrupt engine output), unshape() now folds
only presentation forms instead of a global NFKC, robustness suite covering
emoji/ZWJ/composed Unicode/currencies/dates/Hebrew.
