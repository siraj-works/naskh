// naskh - Arabic & RTL text preparation for PDF and canvas renderers.
// Logical order in, renderer-ready output out. See README.md for the integration matrix.
'use strict';

const { shape, unshape, isShaped } = require('./shaping');
const { toVisual, visualRuns, visualPieces, reorderForEngine } = require('./bidi');

// Renderers with their own GSUB shaping + RTL run reversal (verified empirically):
// give them run-level reordered, mirrored, UNSHAPED text.
const ENGINE_RENDERERS = new Set(['pdfkit', 'pdfmake']);
// Renderers with no shaping at all: full shaping + visual order.
const GENERIC_RENDERERS = new Set(['generic', 'svg', 'raw']);

/**
 * Prepare logical-order text for a renderer.
 * @param {string} text logical-order input (never mutated)
 * @param {object} opts
 *   renderer: 'pdfkit' | 'pdfmake' | 'generic'  (see README for jsPDF/canvas notes)
 *   direction: 'auto' | 'rtl' | 'ltr' paragraph base direction
 *   assumeShaped: if true, do not normalize pre-shaped input (default false:
 *     pre-shaped input is folded back to base letters first, so calling
 *     prepare() twice never double-shapes)
 */
function prepare(text, { renderer = 'pdfkit', direction = 'auto', assumeShaped = false } = {}) {
  if (typeof text !== 'string') throw new TypeError('naskh: text must be a string');
  let t = text;
  if (!assumeShaped && isShaped(t)) {
    // Double-application guard: text already carries presentation forms.
    // For generic renderers it is already fully prepared: return it unchanged
    // (makes prepare() idempotent on its own output). For engine renderers we
    // can only fold back to base letters; note that bidi order of pre-shaped
    // visual text cannot be recovered reliably - do not prepare() twice. See LIMITATIONS.
    if (GENERIC_RENDERERS.has(renderer)) return t;
    t = unshape(t);
  }
  if (ENGINE_RENDERERS.has(renderer)) return reorderForEngine(t, { direction });
  if (GENERIC_RENDERERS.has(renderer)) return toVisual(shape(t), { direction });
  throw new RangeError(`naskh: unknown renderer "${renderer}" (see README integration matrix)`);
}

module.exports = {
  prepare,
  shape,
  unshape,
  isShaped,
  toVisual,
  visualRuns,
  visualPieces,
  reorderForEngine,
  version: require('../package.json').version,
};
