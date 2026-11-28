const test = require('node:test');
const assert = require('node:assert');
const { shape, unshape, isShaped } = require('../src/shaping');
const hex = (s) => [...s].map((c) => c.codePointAt(0).toString(16)).join(' ');

test('contextual forms: مرحبا', () => {
  assert.strictEqual(hex(shape('مرحبا')), 'fee3 feae fea3 fe92 fe8e');
});
test('lam-alef mandatory ligature + no join after ligature (الإسلام)', () => {
  assert.strictEqual(hex(shape('الإسلام')), 'fe8d fef9 feb3 fefc fee1');
});
test('diacritics pass through, joining across shadda (اللَّهِ)', () => {
  assert.strictEqual(hex(shape('اللَّهِ')), 'fe8d fedf fee0 64e 651 feea 650');
});
test('non-joining letters stay final/isolated (أبواب)', () => {
  assert.strictEqual(hex(shape('أبواب')), 'fe83 fe91 feee fe8d fe8f');
});
test('unshape round-trips via NFKC', () => {
  assert.strictEqual(unshape(shape('مرحبا بالعالم')), 'مرحبا بالعالم');
});
test('isShaped detects presentation forms', () => {
  assert.ok(isShaped(shape('مرحبا')));
  assert.ok(!isShaped('مرحبا'));
});
test('latin and digits untouched', () => {
  assert.strictEqual(shape('abc 123'), 'abc 123');
});
test('input string is never mutated', () => {
  const s = 'مرحبا';
  const copy = String(s);
  shape(s);
  assert.strictEqual(s, copy);
});
