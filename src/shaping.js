// naskh - Arabic contextual shaping (logical base letters -> Arabic Presentation Forms-B).
// Pure, dependency-free, O(n). Works on logical-order text; never reorders.
// Scope: Arabic block U+0621..U+064A, tatweel, lam-alef ligatures, combining marks
// pass through untouched. Letters outside the table (e.g. Persian-only letters) pass
// through unshaped - see LIMITATIONS.md.

'use strict';

// codepoint: [isolated, final, initial, medial] (null = no such form / does not join)
const SHAPING = {
  0x0621: [0xFE80, null, null, null], // hamza
  0x0622: [0xFE81, 0xFE82, null, null], // alef madda
  0x0623: [0xFE83, 0xFE84, null, null], // alef hamza above
  0x0624: [0xFE85, 0xFE86, null, null], // waw hamza
  0x0625: [0xFE87, 0xFE88, null, null], // alef hamza below
  0x0626: [0xFE89, 0xFE8A, 0xFE8B, 0xFE8C], // yeh hamza
  0x0627: [0xFE8D, 0xFE8E, null, null], // alef
  0x0628: [0xFE8F, 0xFE90, 0xFE91, 0xFE92], // beh
  0x0629: [0xFE93, 0xFE94, null, null], // teh marbuta
  0x062A: [0xFE95, 0xFE96, 0xFE97, 0xFE98], // teh
  0x062B: [0xFE99, 0xFE9A, 0xFE9B, 0xFE9C], // theh
  0x062C: [0xFE9D, 0xFE9E, 0xFE9F, 0xFEA0], // jeem
  0x062D: [0xFEA1, 0xFEA2, 0xFEA3, 0xFEA4], // hah
  0x062E: [0xFEA5, 0xFEA6, 0xFEA7, 0xFEA8], // khah
  0x062F: [0xFEA9, 0xFEAA, null, null], // dal
  0x0630: [0xFEAB, 0xFEAC, null, null], // thal
  0x0631: [0xFEAD, 0xFEAE, null, null], // reh
  0x0632: [0xFEAF, 0xFEB0, null, null], // zain
  0x0633: [0xFEB1, 0xFEB2, 0xFEB3, 0xFEB4], // seen
  0x0634: [0xFEB5, 0xFEB6, 0xFEB7, 0xFEB8], // sheen
  0x0635: [0xFEB9, 0xFEBA, 0xFEBB, 0xFEBC], // sad
  0x0636: [0xFEBD, 0xFEBE, 0xFEBF, 0xFEC0], // dad
  0x0637: [0xFEC1, 0xFEC2, 0xFEC3, 0xFEC4], // tah
  0x0638: [0xFEC5, 0xFEC6, 0xFEC7, 0xFEC8], // zah
  0x0639: [0xFEC9, 0xFECA, 0xFECB, 0xFECC], // ain
  0x063A: [0xFECD, 0xFECE, 0xFECF, 0xFED0], // ghain
  0x0640: [0x0640, 0x0640, 0x0640, 0x0640], // tatweel (joins both ways)
  0x0641: [0xFED1, 0xFED2, 0xFED3, 0xFED4], // feh
  0x0642: [0xFED5, 0xFED6, 0xFED7, 0xFED8], // qaf
  0x0643: [0xFED9, 0xFEDA, 0xFEDB, 0xFEDC], // kaf
  0x0644: [0xFEDD, 0xFEDE, 0xFEDF, 0xFEE0], // lam
  0x0645: [0xFEE1, 0xFEE2, 0xFEE3, 0xFEE4], // meem
  0x0646: [0xFEE5, 0xFEE6, 0xFEE7, 0xFEE8], // noon
  0x0647: [0xFEE9, 0xFEEA, 0xFEEB, 0xFEEC], // heh
  0x0648: [0xFEED, 0xFEEE, null, null], // waw
  0x0649: [0xFEEF, 0xFEF0, null, null], // alef maksura
  0x064A: [0xFEF1, 0xFEF2, 0xFEF3, 0xFEF4], // yeh
};

// lam-alef mandatory ligatures: alefCode -> [isolated, final]
const LAM_ALEF = {
  0x0622: [0xFEF5, 0xFEF6],
  0x0623: [0xFEF7, 0xFEF8],
  0x0625: [0xFEF9, 0xFEFA],
  0x0627: [0xFEFB, 0xFEFC],
};

const isArabicLetter = (cp) => cp >= 0x0621 && cp <= 0x064A;
const isCombiningMark = (cp) =>
  (cp >= 0x064B && cp <= 0x065F) || cp === 0x0670 || (cp >= 0x06D6 && cp <= 0x06DC);
const joinsAfter = (cp) => { const s = SHAPING[cp]; return !!s && s[2] !== null; };
const joinsBefore = (cp) => { const s = SHAPING[cp]; return !!s && s[1] !== null; };

// Shape one maximal run of Arabic letters (with interleaved combining marks).
// cps: array of codepoints (a single word, no spaces).
function shapeRun(cps) {
  const out = [];
  const consumed = new Set();
  for (let i = 0; i < cps.length; i++) {
    if (consumed.has(i)) continue;
    const cp = cps[i];
    if (!isArabicLetter(cp)) { out.push(cp); continue; }
    // neighbors, skipping combining marks
    let pi = i - 1; while (pi >= 0 && (isCombiningMark(cps[pi]) || consumed.has(pi))) pi--;
    let ni = i + 1; while (ni < cps.length && isCombiningMark(cps[ni])) ni++;
    let prev = pi >= 0 && isArabicLetter(cps[pi]) ? cps[pi] : null;
    // a lam already consumed into a lam-alef ligature cannot join to the next letter
    if (prev === 0x0644) {
      let li = pi + 1; while (li < cps.length && isCombiningMark(cps[li])) li++;
      if (li < cps.length && LAM_ALEF[cps[li]]) prev = null;
    }
    const next = ni < cps.length && isArabicLetter(cps[ni]) ? cps[ni] : null;
    const joinPrev = prev !== null && joinsAfter(prev) && joinsBefore(cp);
    // mandatory lam-alef ligature (joining context: lam would join next alef)
    if (cp === 0x0644 && next !== null && LAM_ALEF[next] && joinsBefore(next)) {
      const lig = LAM_ALEF[next][joinPrev ? 1 : 0];
      consumed.add(ni);
      out.push(lig);
      continue;
    }
    const joinNext = next !== null && joinsAfter(cp) && joinsBefore(next) &&
      !(cp === 0x0644 && LAM_ALEF[next]); // lam before alef is consumed above
    const forms = SHAPING[cp];
    let form;
    if (joinPrev && joinNext) form = forms[3];
    else if (joinPrev) form = forms[1];
    else if (joinNext) form = forms[2];
    else form = forms[0];
    out.push(form !== null && form !== undefined ? form : forms[0]);
  }
  return out;
}

// Contextually shape all Arabic words in `text` (logical order in, logical order out).
function shape(text) {
  const cps = [...text].map((c) => c.codePointAt(0));
  const out = [];
  let run = [];
  const flush = () => { if (run.length) { out.push(...shapeRun(run)); run = []; } };
  for (const cp of cps) {
    if (isArabicLetter(cp) || (isCombiningMark(cp) && run.length)) run.push(cp);
    else { flush(); out.push(cp); }
  }
  flush();
  return String.fromCodePoint(...out);
}

const PRESENTATION_RE = /[\uFB50-\uFDFF\uFE70-\uFEFF]/;

// True if the string already contains Arabic presentation forms (already shaped).
const isShaped = (text) => PRESENTATION_RE.test(text);

// Reverse of shape(): presentation forms -> base letters (NFKC folds them back).
// Fold Arabic presentation forms back to base letters WITHOUT touching the rest
// of the string (a global NFKC would also compose unrelated sequences, e.g.
// decomposed latin accents, changing the user's original text).
const PRESENTATION_ONLY = /[\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const unshape = (text) =>
  text.replace(PRESENTATION_ONLY, (ch) => ch.normalize('NFKC'));

module.exports = { shape, unshape, isShaped, isCombiningMark, isArabicLetter, SHAPING, LAM_ALEF };
