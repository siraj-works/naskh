// generic renderer: presentation-form visual string for engines with no shaping.
const naskh = require('../src/index');

const logical = 'فاتورة رقم 123 بتاريخ 2026-11-28';
const visual = naskh.prepare(logical, { renderer: 'generic' });
console.log('paint this LTR with an Amiri-class font:', visual);

// keep the original for storage/search:
console.log('store this:', logical);

// safe to call twice (idempotent):
console.log('idempotent:', naskh.prepare(visual, { renderer: 'generic' }) === visual);
