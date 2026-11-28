// naskh - bidirectional reordering built on bidi-js (UAX#9, conformance-tested).
// Two output shapes:
//   toVisual()      -> full visual-order string for renderers with NO shaping/bidi engine
//                      (use together with shaping.js presentation forms).
//   visualRuns()    -> runs in visual order, each kept in LOGICAL character order, for
//                      engines that shape and reverse RTL runs themselves (pdfkit/fontkit).
'use strict';

const bidiFactory = require('bidi-js');
const { isCombiningMark } = require('./shaping');

let bidi = null;
const engine = () => (bidi || (bidi = bidiFactory()));

const PARA_SPLIT = /\r\n|[\n\r\u2028\u2029]/;

function paragraphs(text) {
  // split into UAX#9 paragraphs, remembering the separators
  const parts = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (PARA_SPLIT.test(text[i])) {
      parts.push({ text: text.slice(start, i), sep: text[i] });
      start = i + 1;
      PARA_SPLIT.lastIndex = 0;
    }
  }
  PARA_SPLIT.lastIndex = 0;
  parts.push({ text: text.slice(start), sep: '' });
  return parts;
}

function levelsFor(paraText, direction) {
  const paraLevel = direction === 'rtl' ? 1 : direction === 'ltr' ? 0 : 'auto';
  return engine().getEmbeddingLevels(paraText, paraLevel);
}

// Visual-order run list for one paragraph.
// Returns [{ text, rtl, level }] in visual order; each run's text in LOGICAL order,
// with bracket mirroring applied where UAX#9 requires it (odd levels).
function visualRunsOf(paraText, direction, mirrorEnabled) {
  if (!paraText) return [];
  const b = engine();
  const levelsResult = levelsFor(paraText, direction);
  const indices = b.getReorderedIndices(paraText, levelsResult);
  const levels = levelsResult.levels;
  const chars = paraText.split(''); // code units: bidi-js indices are UTF-16 (surrogate-pair safe)
  const mirror = mirrorEnabled ? b.getMirroredCharactersMap(paraText, levels) : new Map();

  const runs = [];
  let cur = null; // { rtl, level, idxs: [original indices in logical order] }
  for (let v = 0; v < indices.length; v++) {
    const orig = indices[v];
    const rtl = (levels[orig] & 1) === 1;
    if (cur && cur.rtl === rtl && (rtl ? orig === cur.last - 1 : orig === cur.last + 1)) {
      cur.idxs.push(orig); cur.last = orig;
    } else {
      if (cur) runs.push(cur);
      cur = { rtl, level: levels[orig], idxs: [orig], last: orig };
    }
  }
  if (cur) runs.push(cur);

  return runs.map((r) => {
    r.idxs.sort((a, b2) => a - b2);
    let text = '';
    for (const i of r.idxs) text += (mirror.get(i) || chars[i]);
    return { text, rtl: r.rtl, level: r.level };
  });
}

// Full visual-order string for one paragraph, combining-mark safe:
// a combining mark always stays AFTER its base character in memory,
// which is what LTR glyph-painting renderers (PDF writers, canvas) expect.
function toVisualOf(paraText, direction) {
  if (!paraText) return '';
  const b = engine();
  const levelsResult = levelsFor(paraText, direction);
  const visual = [...b.getReorderedString(paraText, levelsResult)]; // mirroring applied by bidi-js
  // fix mark clusters: [mark..., base] -> [base, mark...] (marks reversed with their base)
  for (let i = 0; i < visual.length - 1; i++) {
    if (isCombiningMark(visual[i].codePointAt(0))) {
      let j = i;
      while (j < visual.length - 1 && isCombiningMark(visual[j].codePointAt(0))) j++;
      if (!isCombiningMark(visual[j].codePointAt(0)) && j > i) {
        // rotate: base char at j moves to position i
        const base = visual[j];
        for (let k = j; k > i; k--) visual[k] = visual[k - 1];
        visual[i] = base;
        i = j; // continue after this cluster
      }
    }
  }
  return visual.join('');
}

function mapParagraphs(text, fn, direction) {
  return paragraphs(text).map((p) => fn(p.text, direction) + p.sep).join('');
}

// Public: full visual-order string (for no-engine renderers; pair with shape()).
const toVisual = (text, { direction = 'auto' } = {}) =>
  mapParagraphs(text, toVisualOf, direction);

// Public: visual runs in logical order.
// mirror: substitute bracket glyphs for odd levels (default true). Set false when
// the target engine performs its own bidi mirroring (e.g. Pango / node-canvas).
const visualRuns = (text, { direction = 'auto', mirror = true } = {}) =>
  paragraphs(text).flatMap((p) => {
    const runs = visualRunsOf(p.text, direction, mirror);
    if (p.sep) runs.push({ text: p.sep, rtl: false, level: 0, break: true });
    return runs;
  });

// Public: run-level reordered string for shaping engines (pdfkit/pdfmake path).
// Runs concatenated in visual order; each run stays logical so the engine's own
// RTL reversal + GSUB shaping produces correct output.
const reorderForEngine = (text, { direction = 'auto' } = {}) =>
  visualRuns(text, { direction }).map((r) => r.text).join('');

// Split one run into placeable pieces: strong text (letters/digits/marks, with
// whitespace attached) vs neutral islands (brackets, punctuation - bidi class
// ON/CS/ES/ET/BN). Renderers that reverse by script itemization (fontkit, Pango)
// scramble neutral islands inside RTL runs, so pieces are placed individually in
// exact visual order. Within an RTL run the piece order is reversed; each strong
// piece stays in LOGICAL order (the engine shapes and reverses it internally).
const NEUTRAL_TYPES = new Set(['ON', 'CS', 'ES', 'ET', 'BN', 'B', 'S']);
const isArabicIndicDigit = (ch) => /[\u0660-\u0669\u06F0-\u06F9]/.test(ch);
// Piece model: an RTL run's conformant visual form is its full char-level reversal
// (UAX#9 L1). Engines reverse strong (same-script letter) text internally, so:
//  - strong letter pieces stay in LOGICAL order (engine reverses + shapes them)
//  - neutral/whitespace pieces are FINAL: chars reversed here, engine must not
//    touch them (common-script items are not reversed by fontkit/Pango)
//  - Arabic-Indic digit pieces are FINAL too: their script is Arabic so engines
//    would reverse them - we pre-reverse so the engine's reversal restores order.
function splitPieces(runText, rtl, engineName) {
  const b = engine();
  const pieces = [];
  let cur = null;
  const push = (text, kind) => { if (text) pieces.push({ text, kind }); };
  for (const ch of runText) {
    const type = b.getBidiCharTypeName(ch);
    const kind = NEUTRAL_TYPES.has(type) || type === 'WS' ? 'neutral'
      : isArabicIndicDigit(ch) ? 'digits' : 'strong';
    if (cur && cur.kind === kind) cur.text += ch;
    else { if (cur) pieces.push(cur); cur = { text: ch, kind }; }
  }
  if (cur) pieces.push(cur);
  const ordered = rtl ? [...pieces].reverse() : pieces;
  return ordered.map((p) => {
    if (p.kind === 'strong') return { text: p.text, rtl, neutral: false };
    // final pieces: exact visual chars. Both fontkit and Pango reverse
    // Arabic-script items (incl. Arabic-Indic digits) at draw time (verified
    // empirically on both), so digit pieces are always pre-reversed.
    const chars = [...p.text];
    const visual = rtl || p.kind === 'digits' ? chars.reverse().join('') : p.text;
    return { text: visual, rtl, neutral: true };
  });
}

// Public: fully decomposed, visual-ordered, placeable pieces for engine renderers.
// Each piece: { text, rtl, neutral }. Strong pieces are logical order; neutral
// pieces are final (pre-mirrored when mirror:true). Place left-to-right with
// measured widths; do not let the engine reorder across pieces.
const visualPieces = (text, { direction = 'auto', mirror = true, engine: engineName = 'fontkit' } = {}) =>
  visualRuns(text, { direction, mirror }).flatMap((r) => {
    if (r.break) return [r];
    return splitPieces(r.text, r.rtl, engineName).map((p) => ({ text: p.text, rtl: r.rtl, neutral: p.neutral }));
  });

module.exports = { toVisual, visualRuns, visualPieces, reorderForEngine };
