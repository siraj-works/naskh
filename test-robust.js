// Directive-2 robustness checks: emoji, composed Unicode, mixed text, currencies/dates/numbers.
// NOTE: prepare() reorders runs into VISUAL order; unshape() only folds presentation
// forms back to base letters (it cannot un-reorder). Correctness = no char loss,
// digit sequences intact, emoji/ZWJ intact. Visual order itself is covered by
// test-verify.js against the bidi-js reference.
const naskh = require('./src/index');
const assert = require('assert');
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; console.log('PASS', name); } catch (e) { fail++; console.log('FAIL', name, '-', e.message); } }
const ms = (x) => [...x.replace(/\s/g, '')].sort().join(''); // char multiset
function sameChars(a, b, label) { assert(ms(a) === ms(b), 'char multiset changed: ' + label); }

t('emoji pass through unchanged (generic)', () => {
  const s = 'أحمد يحب 🍕 و 🚀 كثيرا';
  const out = naskh.prepare(s, { renderer: 'generic' });
  assert(out.includes('🍕') && out.includes('🚀'), 'emoji lost');
  sameChars(naskh.unshape(out), s, 'emoji');
});
t('ZWJ family emoji survives', () => {
  const s = 'عائلة 👨‍👩‍👧‍👦 سعيدة';
  const out = naskh.prepare(s, { renderer: 'generic' });
  assert(out.includes('👨‍👩‍👧‍👦'), 'ZWJ sequence broken');
});
t('composed + decomposed Unicode survive (é both forms)', () => {
  for (const e of ['é', 'é']) {
    const s = `قهوة café ${e} نهاية`;
    const out = naskh.unshape(naskh.prepare(s, { renderer: 'generic' }));
    sameChars(out, s, 'é form ' + e);
    assert(out.normalize('NFC').includes('café') || out.includes('café'), 'latin accents lost');
  }
});
t('currency: digits+symbol intact, no loss', () => {
  const s = 'السعر $1,500.00 أو €99.99 فقط';
  const out = naskh.prepare(s, { renderer: 'generic' });
  assert(out.includes('1,500.00') && out.includes('99.99') && out.includes('$') && out.includes('€'), 'currency chars lost');
  sameChars(naskh.unshape(out), s, 'currency');
});
t('Arabic-Indic digits + percent intact', () => {
  const s = 'النسبة ٥٠٪ = 50%';
  const out = naskh.prepare(s, { renderer: 'generic' });
  assert(out.includes('٪') && out.includes('50'), 'digits/percent lost');
  sameChars(naskh.unshape(out), s, 'percent');
});
t('date: digits intact; visual flip 2026-11-28 -> 28-11-2026 is conformant UAX#9', () => {
  const s = 'بتاريخ 2026-11-28 تم';
  const out = naskh.prepare(s, { renderer: 'generic' });
  assert(out.includes('28-11-2026'), 'expected conformant visual flip missing: ' + out);
  sameChars(naskh.unshape(out), s, 'date');
});
t('engine path (pdfkit) keeps emoji + accents + digits', () => {
  const s = 'نص 🚀 مختلط Café 123';
  const out = naskh.prepare(s, { renderer: 'pdfkit' });
  assert(out.includes('🚀') && out.includes('Café') && out.includes('123'), 'engine path corrupted chars');
  sameChars(out, s, 'engine path');
});
t('empty and whitespace-only inputs safe', () => {
  assert(naskh.prepare('', { renderer: 'generic' }) === '');
  assert(naskh.prepare('   ', { renderer: 'generic' }) === '   ');
});
t('Hebrew RTL text reorders without char loss (no shaping applied to it)', () => {
  const s = 'שלום Hello 123';
  const out = naskh.prepare(s, { renderer: 'generic' });
  assert(out.includes('םולש') && out.includes('Hello') && out.includes('123'), 'hebrew mangled'); // generic path: RTL run must be visually reversed
  sameChars(out, s, 'hebrew');
});
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
