# naskh

Arabic & RTL text preparation for PDF and canvas renderers.

Logical-order text in, renderer-ready output out. naskh handles the two things most
PDF/canvas libraries get wrong with Arabic: **bidirectional ordering** (mixed
Arabic / Latin / numbers / punctuation, per the Unicode Bidirectional Algorithm,
UAX#9) and **contextual Arabic letter shaping** (isolated / initial / medial / final
forms, lam-alef ligatures) for renderers that have no shaping engine.

Built on [bidi-js](https://github.com/lojjic/bidi-js), a conformance-tested UAX#9
implementation (MIT license). naskh does not re-implement the bidi algorithm.

```
npm install @siraj-works/naskh
```

## Which renderer are you using?

| Renderer | Native Arabic? | What naskh does for you | Status |
|---|---|---|---|
| **pdfkit** | Shapes letters, but breaks mixed-direction lines and mirrored punctuation | `naskh/pdfkit` `drawText()` places UAX#9 visual pieces | ✅ tested (pixel + glyph level) |
| **pdfmake** | Same engine as pdfkit (bundles pdfkit/fontkit) | Pure-Arabic works natively; mixed bidi needs manual piece layout (no hook in v0.1) | ⚠️ partial |
| **jsPDF** | Has its own Arabic pipeline (works for pure Arabic with Amiri) | None — preprocessing conflicts with its pipeline. Mixed bidi is broken in jsPDF itself | ❌ use pdfkit for mixed text |
| **Browser canvas** | Browsers shape + bidi natively | Not needed | ✅ native |
| **node-canvas (Pango)** | Shapes, but breaks mixed-direction run order | `visualPieces()` + `fillText` per piece (see example) | ✅ tested (pixel) |
| **Anything with no shaping** (raw canvas-like, SVG, game engines) | None | `prepare(text, { renderer: 'generic' })` → presentation-form visual string | ✅ tested |

Every ✅ claim above is backed by an automated test or a rendered artifact in this
repository (see `test/` and `examples/`). We do not claim support we have not run.

## Quick start: pdfkit

```js
const PDFDocument = require('pdfkit');
const { drawText } = require('@siraj-works/naskh/pdfkit');

const doc = new PDFDocument();
doc.registerFont('amiri', 'Amiri-Regular.ttf');
doc.font('amiri').fontSize(18);

// right-aligned at x=540, correct mixed bidi:
drawText(doc, 'فاتورة Invoice رقم 123 بتاريخ 2026-11-28', 540, 100, { align: 'right' });
```

`drawText` returns the painted width. Set font and size **before** calling.
Single-line only in v0.1 (no automatic wrapping) — see LIMITATIONS.md.

## Quick start: node-canvas

```js
const naskh = require('@siraj-works/naskh');
const pieces = naskh.visualPieces(text, { engine: 'pango' });
let x = rightEdge - pieces.reduce((w, p) => w + ctx.measureText(p.text).width, 0);
for (const p of pieces) { ctx.fillText(p.text, x, y); x += ctx.measureText(p.text).width; }
```

See `examples/canvas.js`.

## Quick start: generic (no shaping engine)

```js
const naskh = require('@siraj-works/naskh');
const visual = naskh.prepare('مرحبا بالعالم', { renderer: 'generic' });
// visual-order string of Arabic Presentation Forms-B codepoints;
// paint it left-to-right with a font that covers presentation forms (e.g. Amiri).
```

## API

- `prepare(text, { renderer, direction, assumeShaped })` — one-call preparation.
  Calling `prepare()` on its own output is safe (never double-shapes).
- `visualPieces(text, { direction, mirror, engine })` — placeable pieces in exact
  visual order. Strong pieces stay logical (your engine shapes/reverses them);
  neutral pieces are final (mirrored, pre-reversed). `engine: 'fontkit' | 'pango'`.
- `visualRuns(text, { direction, mirror })` — UAX#9 runs in visual order.
- `toVisual(text)` — full visual-order string (unshaped).
- `shape(text)` / `unshape(text)` / `isShaped(text)` — contextual shaping utilities.

`direction` is `'auto' | 'rtl' | 'ltr'` (base paragraph direction; default auto,
first strong character). Multiline input: `\n` splits paragraphs, each handled
independently.

TypeScript types ship with the package for both entry points
(`@siraj-works/naskh` and `@siraj-works/naskh/pdfkit`); they resolve under
`node`, `node16`/`nodenext` and `bundler` module resolution.

## Fonts

Shaped output and presentation forms need a font that covers Arabic Presentation
Forms-B. [Amiri](https://github.com/aliftype/amiri) (OFL) is verified. Fonts that
only implement shaping via OpenType GSUB (many modern fonts) work for the pdfkit /
canvas paths but **not** for the `generic` presentation-form path — check cmap
coverage first.

## Correctness and honesty

- Bidi ordering is delegated to bidi-js, which passes the official UAX#9
  conformance tests (section UAX-C1). naskh's piece decomposition is verified
  against bidi-js output in `test/bidi.test.js`.
- We distinguish **visual rendering correctness** from **internal text
  structure**: prepared output is for painting only. Keep your original
  logical-order string for storage, search, copy/paste and accessibility.
  Text extracted from a PDF made with the generic path will contain presentation
  forms — see LIMITATIONS.md.
- We do **not** claim full Unicode shaping-spec conformance: the shaping table
  covers the Arabic block U+0621–U+064A + tatweel + lam-alef. Persian/Urdu-only
  letters pass through unshaped (they still get correct bidi order). See
  LIMITATIONS.md.

## License

MIT. Dependencies: bidi-js (MIT). The Amiri font in `assets/` is OFL-1.1 and
ships with the package; other fonts are your choice.
