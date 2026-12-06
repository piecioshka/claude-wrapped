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

/** Hands a file to the browser as a download. */
export function saveFile(blob: Blob, fileName: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  // Safari still reads the address after the click.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
