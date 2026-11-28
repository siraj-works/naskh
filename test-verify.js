// Definitive verification: reconstruct the exact painted visual order that
// pdfkit would produce via naskh piece placement, compare to bidi-js reference.
const fontkit = require('fontkit');
const bidi = require('bidi-js')();
const naskh = require('./src/index');
const font = fontkit.openSync(__dirname + '/assets/Amiri-Regular.ttf');

const LINES = [
  'مرحبا بالعالم',
  'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
  'فاتورة Invoice رقم 123 بتاريخ 2026-11-28',
  'مبلغ 1,500 جنيه (شامل الضريبة)',
  'اجمالي (المبلغ): ٣٤٥ ريال',
  'السعر 99.99 دولار فقط!',
  'Invoice رقم 123 مرفق',
  'تاريخ: 2026-11-28 الساعة 3:30 مساءً',
  'خصم 15% على (كل شيء)!',
  'النسبة 50% = النصف',
];

// What pdfkit draws for one doc.text(piece) call: font.layout glyph sequence.
function paintedGlyphs(pieceText) {
  const run = font.layout(pieceText);
  return run.glyphs.map((g) => String.fromCodePoint(g.codePoints[0] || 0)).join('');
}

let pass = 0, fail = 0;
for (const t of LINES) {
  // reference: full visual order from conformance-tested bidi-js
  const lv = bidi.getEmbeddingLevels(t, 'auto');
  const ref = bidi.getReorderedString(t, lv);
  // ours: pieces placed L->R; each piece painted as pdfkit would
  const pieces = naskh.visualPieces(t).filter((p) => !p.break);
  const painted = pieces.map((p) => paintedGlyphs(p.text)).join('');
  // normalize for comparison: strip combining marks from both (GPOS may reorder them)
  const strip = (s) => s.replace(/[ً-ٰٟ]/g, '');
  const ok = strip(painted) === strip(ref);
  ok ? pass++ : fail++;
  console.log(ok ? 'PASS ' : 'FAIL ', JSON.stringify(t));
  if (!ok) {
    console.log('  ref    :', JSON.stringify(ref));
    console.log('  painted:', JSON.stringify(painted));
  }
}
console.log(`\n${pass} pass, ${fail} fail`);
