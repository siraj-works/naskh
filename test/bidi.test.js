const test = require('node:test');
const assert = require('node:assert');
const bidi = require('bidi-js')();
const naskh = require('../src/index');

const CASES = [
  'مرحبا بالعالم',
  'فاتورة Invoice رقم 123 بتاريخ 2026-11-28',
  'مبلغ 1,500 جنيه (شامل الضريبة)',
  'اجمالي (المبلغ): ٣٤٥ ريال',
  'السعر 99.99 دولار فقط!',
  'Invoice رقم 123 مرفق',
  'تاريخ: 2026-11-28 الساعة 3:30 مساءً',
  'خصم 15% على (كل شيء)!',
  'النسبة 50% = النصف',
  'مبلغ 99.99 دولار',
];

test('visualRuns reconstruct the bidi-js reference visual order exactly', () => {
  for (const t of CASES) {
    const lv = bidi.getEmbeddingLevels(t, 'auto');
    const ref = bidi.getReorderedString(t, lv);
    const ours = naskh.visualRuns(t).filter((r) => !r.break)
      .map((r) => (r.rtl ? [...r.text].reverse().join('') : r.text)).join('');
    assert.strictEqual(ours, ref, t);
  }
});

test('multiline: paragraphs are independent', () => {
  assert.strictEqual(naskh.toVisual('مرحبا\nبالعالم'), 'ابحرم\nملاعلاب');
});

test('brackets mirrored in RTL context', () => {
  // logical '(' at odd level displays as ')' per UAX#9 mirroring
  assert.strictEqual(naskh.toVisual('اجمالي (المبلغ)'), '(غلبملا) يلامجا');
});

test('generic mode: prepare is idempotent (no double shaping)', () => {
  const t = 'فاتورة Invoice رقم 123';
  const once = naskh.prepare(t, { renderer: 'generic' });
  assert.strictEqual(naskh.prepare(once, { renderer: 'generic' }), once);
});

test('unknown renderer rejected', () => {
  assert.throws(() => naskh.prepare('x', { renderer: 'msword' }), RangeError);
});

test('performance: 100KB Arabic text processes fast', () => {
  const t = 'فاتورة رقم 123 بتاريخ 2026-11-28 مبلغ 1,500 جنيه شامل الضريبة. '.repeat(2000);
  const t0 = process.hrtime.bigint();
  naskh.visualPieces(t);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms < 1500, `took ${ms}ms`);
});
