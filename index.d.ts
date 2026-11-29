export interface PrepareOptions {
  renderer?: 'pdfkit' | 'pdfmake' | 'generic';
  direction?: 'auto' | 'rtl' | 'ltr';
  assumeShaped?: boolean;
}

export interface Piece {
  text: string;
  rtl: boolean;
  neutral: boolean;
}

export interface Run {
  text: string;
  rtl: boolean;
  level: number;
  break?: boolean;
}

export type Direction = 'auto' | 'rtl' | 'ltr';

export function prepare(text: string, opts?: PrepareOptions): string;
export function shape(text: string): string;
export function unshape(text: string): string;
export function isShaped(text: string): boolean;
export function toVisual(text: string, opts?: { direction?: Direction }): string;
export function visualRuns(text: string, opts?: { direction?: Direction; mirror?: boolean }): Run[];
export function visualPieces(
  text: string,
  opts?: { direction?: Direction; mirror?: boolean; engine?: 'fontkit' | 'pango' }
): Piece[];
export function reorderForEngine(text: string, opts?: { direction?: Direction }): string;
export const version: string;
