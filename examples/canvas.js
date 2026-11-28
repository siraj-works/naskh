// node-canvas + naskh visualPieces (engine: 'pango').
// Browser canvas does full bidi natively; naskh is not needed there.
const fs = require('fs');
const { createCanvas, registerFont } = require('canvas');
const naskh = require('../src/index');

registerFont(__dirname + '/../assets/Amiri-Regular.ttf', { family: 'Amiri' });
const cv = createCanvas(800, 120);
const ctx = cv.getContext('2d');
ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 800, 120);
ctx.fillStyle = '#000'; ctx.font = '20px Amiri'; ctx.textAlign = 'left';

const line = 'فاتورة Invoice رقم 123 بتاريخ 2026-11-28';
const pieces = naskh.visualPieces(line, { engine: 'pango' });
const widths = pieces.map((p) => ctx.measureText(p.text).width);
let x = 780 - widths.reduce((a, b) => a + b, 0); // right-align at 780
pieces.forEach((p, i) => { ctx.fillText(p.text, x, 70); x += widths[i]; });

fs.writeFileSync('canvas.png', cv.toBuffer('image/png'));
console.log('wrote canvas.png');
