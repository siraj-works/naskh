// naskh pdfkit integration: run-placed bidi text.
// pdfkit/fontkit shapes and reverses each single-direction run correctly on its own,
// but has no cross-run bidi. We compute UAX#9 visual runs (bidi-js), then place each
// run left-to-right with measured widths. Works for mixed Arabic/Latin/digits/parens.
'use strict';

const { visualPieces } = require('../bidi');

/**
 * Draw (possibly mixed-direction) text into a pdfkit document.
 * Set font and fontSize BEFORE calling. x/y: the anchor point.
 * opts:
 *   direction: 'auto' | 'rtl' | 'ltr'  (base paragraph direction)
 *   align:     'left' | 'right'        (anchor side; RTL text is usually 'right')
 *   maxWidth:  optional; if the measured line is wider, it is left as-is (no wrap in v0.1)
 * Returns the total painted width.
 */
function drawText(doc, text, x, y, { direction = 'auto', align = 'left' } = {}) {
  const pieces = visualPieces(text, { direction }).filter((r) => !r.break);
  const widths = pieces.map((p) => doc.widthOfString(p.text));
  const total = widths.reduce((a, b) => a + b, 0);
  let cursor = align === 'right' ? x - total : x;
  pieces.forEach((p, i) => {
    doc.text(p.text, cursor, y, { lineBreak: false, continued: false });
    cursor += widths[i];
  });
  return total;
}

/**
 * Draw multiple paragraphs (splits on newlines). Returns final y.
 */
function drawParagraphs(doc, text, x, y, { direction = 'auto', align = 'left', lineGap } = {}) {
  const lines = String(text).split(/\r\n|[\n\r\u2028\u2029]/);
  let cy = y;
  for (const line of lines) {
    drawText(doc, line, x, cy, { direction, align });
    cy += lineGap !== undefined ? lineGap : doc.currentLineHeight(true);
  }
  return cy;
}

module.exports = { drawText, drawParagraphs };
