// Baseline: what do renderers do with RAW logical Arabic (no naskh processing)?
const fs = require('fs');
const FONT = __dirname + '/assets/Amiri-Regular.ttf';
const LINES = [
  'مرحبا بالعالم',
  'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
  'فاتورة Invoice رقم 123 بتاريخ 2026-11-28',
  'مبلغ 1,500 جنيه (شامل الضريبة)',
  'اجمالي (المبلغ): ٣٤٥ ريال',
];

// 1. PDFKit
const PDFDocument = require('pdfkit');
const doc = new PDFDocument();
doc.pipe(fs.createWriteStream('/tmp/base_pdfkit.pdf'));
doc.registerFont('amiri', FONT);
doc.font('amiri').fontSize(20);
LINES.forEach((l, i) => doc.text(l, 50, 60 + i * 40));
doc.end();

// 2. jsPDF
const { jsPDF } = require('jspdf');
const fontB64 = fs.readFileSync(FONT).toString('base64');
const j = new jsPDF();
j.addFileToVFS('Amiri-Regular.ttf', fontB64);
j.addFont('Amiri-Regular.ttf', 'Amiri', 'normal');
j.setFont('Amiri');
j.setFontSize(20);
LINES.forEach((l, i) => j.text(l, 15, 25 + i * 15));
fs.writeFileSync('/tmp/base_jspdf.pdf', Buffer.from(j.output('arraybuffer')));

// 3. node-canvas
const { createCanvas, registerFont } = require('canvas');
registerFont(FONT, { family: 'Amiri' });
const cv = createCanvas(800, 300);
const ctx = cv.getContext('2d');
ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 800, 300);
ctx.fillStyle = '#000'; ctx.font = '24px Amiri'; ctx.textAlign = 'right';
LINES.forEach((l, i) => ctx.fillText(l, 780, 40 + i * 50));
fs.writeFileSync('/tmp/base_canvas.png', cv.toBuffer('image/png'));

