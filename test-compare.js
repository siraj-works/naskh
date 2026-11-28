// A/B pixel comparison: raw vs naskh-processed, per renderer.
const fs = require('fs');
const naskh = require('./src/index');
const FONT = __dirname + '/assets/Amiri-Regular.ttf';

const LINES = [
  'مرحبا بالعالم',
  'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
  'فاتورة Invoice رقم 123 بتاريخ 2026-11-28',
  'مبلغ 1,500 جنيه (شامل الضريبة)',
  'اجمالي (المبلغ): ٣٤٥ ريال',
  'السعر 99.99 دولار فقط!',
];

// ---- PDFKit: raw (left page) vs naskh (same page below) ----
const PDFDocument = require('pdfkit');
const doc = new PDFDocument();
doc.pipe(fs.createWriteStream('/tmp/ab_pdfkit.pdf'));
doc.registerFont('amiri', FONT);
doc.fontSize(16);
doc.font('Helvetica').text('PDFKit RAW:', 50, 40);
doc.font('amiri');
LINES.forEach((l, i) => doc.text(l, 50, 70 + i * 30));
doc.font('Helvetica').text('PDFKit + naskh:', 50, 280);
doc.font('amiri');
LINES.forEach((l, i) => doc.text(naskh.prepare(l, { renderer: 'pdfkit' }), 50, 310 + i * 30));
doc.end();

// ---- jsPDF: raw vs naskh generic (visual base letters AND shaped) ----
const { jsPDF } = require('jspdf');
const j = new jsPDF();
j.addFileToVFS('Amiri-Regular.ttf', fs.readFileSync(FONT).toString('base64'));
j.addFont('Amiri-Regular.ttf', 'Amiri', 'normal');
j.setFontSize(14);
j.setFont('helvetica');
j.text('jsPDF RAW:', 15, 15);
j.setFont('Amiri');
LINES.forEach((l, i) => j.text(l, 15, 25 + i * 12));
j.setFont('helvetica');
j.text('jsPDF + naskh generic (shaped visual):', 15, 110);
j.setFont('Amiri');
LINES.forEach((l, i) => j.text(naskh.prepare(l, { renderer: 'generic' }), 15, 120 + i * 12));
j.setFont('helvetica');
j.text('jsPDF + naskh visual base letters (unshaped):', 15, 200);
j.setFont('Amiri');
LINES.forEach((l, i) => j.text(naskh.toVisual(l), 15, 210 + i * 12));
fs.writeFileSync('/tmp/ab_jspdf.pdf', Buffer.from(j.output('arraybuffer')));

// ---- canvas: raw vs direction=rtl hint vs naskh generic ----
const { createCanvas, registerFont } = require('canvas');
registerFont(FONT, { family: 'Amiri' });
const cv = createCanvas(900, 700);
const ctx = cv.getContext('2d');
ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 900, 700);
ctx.fillStyle = '#000';
ctx.font = '18px sans-serif'; ctx.textAlign = 'left';
ctx.fillText('canvas RAW (align right):', 20, 30);
ctx.font = '20px Amiri'; ctx.textAlign = 'right';
LINES.forEach((l, i) => ctx.fillText(l, 880, 60 + i * 32));
ctx.font = '18px sans-serif'; ctx.textAlign = 'left';
ctx.fillText('canvas RAW + direction rtl:', 20, 280);
ctx.font = '20px Amiri'; ctx.textAlign = 'right';
ctx.direction = 'rtl';
LINES.forEach((l, i) => ctx.fillText(l, 880, 310 + i * 32));
ctx.direction = 'ltr';
fs.writeFileSync('/tmp/ab_canvas.png', cv.toBuffer('image/png'));

// ---- PDFKit engine path: verify naskh output feeds fontkit correctly ----
setTimeout(() => console.log('done'), 500);
