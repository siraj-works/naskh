# Known limitations (v0.1.0)

Honest list, verified against real renders. If it is not here or in the README
matrix, it is not claimed.

1. **Single-line layout.** `naskh/pdfkit` `drawText` and the canvas recipe place
   one visual line. Automatic line wrapping for long paragraphs is not in v0.1.
   `drawParagraphs` handles `\n`-separated lines only.
2. **No right-to-left justification / kashida.** Pieces are placed by measured
   widths; inter-word kashida stretching is not applied.
3. **Shaping coverage: Arabic block U+0621–U+064A + tatweel + lam-alef.**
   Persian/Urdu-only letters (e.g. پ چ ڤ گ) and Arabic Supplement/Extended blocks
   pass through unshaped in the generic path. Bidi ordering still applies.
   In the pdfkit/canvas paths the engine's own GSUB shaping covers them.
4. **jsPDF is not supported for preprocessing.** jsPDF has an internal Arabic
   pipeline; feeding it naskh output (shaped or reordered) breaks rendering —
   verified empirically. Pure-Arabic jsPDF+Amiri works natively; mixed-direction
   jsPDF is broken upstream with no input-side fix we could verify.
5. **pdfmake: no verified mixed-bidi hook.** pdfmake's layout engine takes the
   raw string; there is no place to inject piece placement in v0.1. Pure-Arabic
   works via its bundled pdfkit/fontkit engine.
6. **Copy/paste, search, and PDF text extraction.** The `generic` path emits
   Arabic Presentation Forms-B codepoints; extracted/copied text will contain
   those codepoints, not the original letters (mitigation: `naskh.unshape()`,
   an NFKC fold). The pdfkit/canvas paths keep original codepoints but the
   drawn order is visual, so extraction order may not match reading order.
   **Keep your logical-order source string** for storage, search, and a11y.
7. **prepare() twice on the pdfkit path is not recoverable.** The generic path
   is idempotent (presentation forms detected). The engine path reorders base
   letters; feeding its output back in will compute bidi on visual-order text.
   Do not chain prepare() calls.
8. **Dates and numbers follow UAX#9 strictly.** `2026-11-28` inside an RTL
   paragraph renders as `28-11-2026` (hyphen is a European separator; this is
   conformant behavior, identical to browsers/Pango). To pin a date in place,
   wrap it in LRI…PDI (U+2066…U+2069) or use direction marks.
9. **Fonts.** The generic path needs a font with Presentation Forms-B coverage
   in cmap (verified: Amiri). GSUB-only fonts render .notdef or isolated forms
   there. The pdfkit/canvas paths work with any properly hinted Arabic font
   supported by fontkit/Pango.
10. **No vertical text, no ruby/annotation text, no SVG textPath.**
11. **Emoji pass through safely but render only if the chosen font has emoji
    glyphs** (Amiri does not - a fallback emoji font is needed, same as any
    text engine).
12. **Performance.** Linear in input size, fine for documents; not designed for
    per-frame game loops (benchmark in test suite: ~100KB < 1.5s on a small VM).
