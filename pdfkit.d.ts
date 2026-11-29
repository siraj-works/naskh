export interface PdfKitOptions {
  direction?: 'auto' | 'rtl' | 'ltr';
  align?: 'left' | 'right';
}

export interface PdfKitParagraphOptions extends PdfKitOptions {
  lineGap?: number;
}

export function drawText(doc: any, text: string, x: number, y: number, opts?: PdfKitOptions): number;
export function drawParagraphs(
  doc: any,
  text: string,
  x: number,
  y: number,
  opts?: PdfKitParagraphOptions
): number;
