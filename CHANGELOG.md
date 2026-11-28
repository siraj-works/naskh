# Changelog

## 0.1.0 (unreleased)
- Initial release: UAX#9 bidi reordering (via bidi-js), contextual Arabic
  shaping (U+0621–U+064A, tatweel, lam-alef), visual piece decomposition for
  script-itemizing engines (pdfkit/fontkit, node-canvas/Pango), pdfkit
  drawText/drawParagraphs integration, generic presentation-form path,
  idempotency guard, multiline paragraphs, automated tests incl. conformance
  cross-check against bidi-js and rendered before/after artifacts. Pre-release review fixes: surrogate-pair-safe
bidi run indexing (emoji no longer corrupt engine output), unshape() now folds
only presentation forms instead of a global NFKC, robustness suite covering
emoji/ZWJ/composed Unicode/currencies/dates/Hebrew.
