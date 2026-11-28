declare module 'naskh' {
  export interface PrepareOptions {
    renderer?: 'pdfkit' | 'pdfmake' | 'generic';
    direction?: 'auto' | 'rtl' | 'ltr';
    assumeShaped?: boolean;
  }
  export interface Piece { text: string; rtl: boolean; neutral: boolean; }
  export interface Run { text: string; rtl: boolean; level: number; break?: boolean; }
  export function prepare(text: string, opts?: PrepareOptions): string;
  export function shape(text: string): string;
  export function unshape(text: string): string;
  export function isShaped(text: string): boolean;
  export function toVisual(text: string, opts?: { direction?: 'auto' | 'rtl' | 'ltr' }): string;
  export function visualRuns(text: string, opts?: { direction?: 'auto' | 'rtl' | 'ltr'; mirror?: boolean }): Run[];
  export function visualPieces(text: string, opts?: { direction?: 'auto' | 'rtl' | 'ltr'; mirror?: boolean; engine?: 'fontkit' | 'pango' }): Piece[];
  export function reorderForEngine(text: string, opts?: { direction?: 'auto' | 'rtl' | 'ltr' }): string;
  export const version: string;
}
declare module 'naskh/pdfkit' {
  export function drawText(doc: any, text: string, x: number, y: number, opts?: { direction?: 'auto' | 'rtl' | 'ltr'; align?: 'left' | 'right' }): number;
  export function drawParagraphs(doc: any, text: string, x: number, y: number, opts?: { direction?: 'auto' | 'rtl' | 'ltr'; align?: 'left' | 'right'; lineGap?: number }): number;
}
