// A/B round 3: piece-placed rendering via naskh.visualPieces for pdfkit and node-canvas.
const fs = require('fs');
const naskh = require('./src/index');
const { drawText } = require('./src/integrations/pdfkit');
const FONT = __dirname + '/assets/Amiri-Regular.ttf';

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

// ---- PDFKit piece-placed ----
const PDFDocument = require('pdfkit');
const doc = new PDFDocument();
doc.pipe(fs.createWriteStream('/tmp/pieces_pdfkit.pdf'));
doc.registerFont('amiri', FONT);
doc.font('Helvetica').fontSize(14).text('PDFKit + naskh visualPieces (right-aligned):', 50, 40);
doc.font('amiri').fontSize(18);
LINES.forEach((l, i) => drawText(doc, l, 540, 80 + i * 34, { align: 'right' }));
doc.end();

// ---- node-canvas piece-placed ----
const { createCanvas, registerFont } = require('canvas');
registerFont(FONT, { family: 'Amiri' });
const cv = createCanvas(900, 460);
const ctx = cv.getContext('2d');
ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 900, 460);
ctx.fillStyle = '#000';
ctx.font = '14px sans-serif'; ctx.textAlign = 'left';
ctx.fillText('node-canvas + naskh visualPieces (right-aligned):', 20, 30);
ctx.font = '20px Amiri';
LINES.forEach((l, i) => {
  const pieces = naskh.visualPieces(l, { engine: 'pango' });
  const widths = pieces.map((p) => ctx.measureText(p.text).width);
  let cursor = 880 - widths.reduce((a, b) => a + b, 0);
  ctx.textAlign = 'left';
  pieces.forEach((p, j) => { ctx.fillText(p.text, cursor, 70 + i * 36); cursor += widths[j]; });
});
fs.writeFileSync('/tmp/pieces_canvas.png', cv.toBuffer('image/png'));

setTimeout(() => console.log('done'), 400);
