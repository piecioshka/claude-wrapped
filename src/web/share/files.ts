import type { CardModel } from './card-model.ts';
import { drawCard } from './draw-card.ts';

/** A fresh canvas for every model, so a slow drawing never shows up late. */
export async function printCard(model: CardModel): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  await drawCard(canvas, model);
  return canvas;
}

export function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('The browser made no PNG'));
      }
    }, 'image/png');
  });
}

/** The browser can put a picture on the clipboard. */
export function canCopyImage(): boolean {
  return (
    typeof ClipboardItem !== 'undefined' &&
    typeof navigator.clipboard?.write === 'function'
  );
}

/**
 * Puts a PNG on the clipboard. Call it straight from the click: Safari only
 * allows the write inside the gesture, so the picture comes as a promise.
 */
export function copyImage(png: Promise<Blob>): Promise<void> {
  return navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
}

/** Hands a file to the browser as a download. */
export function saveFile(blob: Blob, fileName: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  // Safari still reads the address after the click.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
