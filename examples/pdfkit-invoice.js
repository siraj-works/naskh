// pdfkit + naskh: an Arabic invoice line block with mixed Latin/numbers/parens.
// Run: node examples/pdfkit-invoice.js  ->  invoice.pdf
const fs = require('fs');
const PDFDocument = require('pdfkit');
const { drawText, drawParagraphs } = require('../src/integrations/pdfkit');

const doc = new PDFDocument();
doc.pipe(fs.createWriteStream('invoice.pdf'));

// Amiri (OFL) verified; any fontkit-supported Arabic font with real Arabic coverage works.
doc.registerFont('amiri', __dirname + '/../assets/Amiri-Regular.ttf');
doc.font('amiri').fontSize(16);

const rightEdge = 550;
drawText(doc, 'فاتورة ضريبية', rightEdge, 60, { align: 'right' });
doc.fontSize(12);
drawParagraphs(doc, [
  'فاتورة Invoice رقم 123 بتاريخ 2026-11-28',
  'مبلغ 1,500 جنيه (شامل الضريبة)',
  'اجمالي (المبلغ): ٣٤٥ ريال',
  'خصم 15% على (كل شيء)!',
].join('\n'), rightEdge, 100, { align: 'right', lineGap: 26 });

doc.end();
console.log('wrote invoice.pdf');
