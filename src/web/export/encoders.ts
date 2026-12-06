import { applyPalette, GIFEncoder, quantize } from 'gifenc';
import {
  BufferTarget,
  CanvasSource,
  getFirstEncodableVideoCodec,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
} from 'mediabunny';
import { framesOf } from './timeline.ts';

/** Takes pictures one by one and gives back the finished file. */
export interface StoryEncoder {
  fps: number;
  /** Adds the picture now on the canvas, shown for `duration` ms. */
  add: (canvas: HTMLCanvasElement, duration: number) => Promise<void>;
  finish: () => Promise<Blob>;
}

export const VIDEO_FPS = 30;
export const GIF_FPS = 10;
/** A GIF at full size would weigh tens of megabytes; half is enough for a chat. */
const GIF_SCALE = 0.5;

/** H.264 plays everywhere; the others only where the browser cannot make it. */
const VIDEO_CODECS = ['avc', 'vp9', 'av1'] as const;

export async function createVideoEncoder(
  canvas: HTMLCanvasElement,
): Promise<StoryEncoder> {
  const format = new Mp4OutputFormat({ fastStart: 'in-memory' });
  const codec = await getFirstEncodableVideoCodec(
    format
      .getSupportedVideoCodecs()
      .filter((name) => VIDEO_CODECS.some((wanted) => wanted === name)),
    { width: canvas.width, height: canvas.height },
  );
  if (!codec) {
    throw new Error('The browser cannot make a video');
  }
  const target = new BufferTarget();
  const output = new Output({ format, target });
  const source = new CanvasSource(canvas, { codec, quality: QUALITY_HIGH });
  output.addVideoTrack(source, { frameRate: VIDEO_FPS });
  await output.start();
  let frame = 0;
  return {
    fps: VIDEO_FPS,
    async add(_canvas, duration) {
      // A steady frame rate, which every player and upload form expects.
      for (let left = framesOf(duration, VIDEO_FPS); left > 0; left -= 1) {
        await source.add(frame / VIDEO_FPS, 1 / VIDEO_FPS);
        frame += 1;
      }
    },
    async finish() {
      source.close();
      await output.finalize();
      if (!target.buffer) {
        throw new Error('The video came out empty');
      }
      return new Blob([target.buffer], { type: format.mimeType });
    },
  };
}

export function createGifEncoder(): StoryEncoder {
  // gifenc names its factory like a class; it is a plain function.
  // eslint-disable-next-line new-cap
  const gif = GIFEncoder();
  const small = document.createElement('canvas');
  const ctx = small.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('The canvas has no 2d context');
  }
  let first = true;
  return {
    fps: GIF_FPS,
    async add(canvas, duration) {
      small.width = Math.round(canvas.width * GIF_SCALE);
      small.height = Math.round(canvas.height * GIF_SCALE);
      ctx.drawImage(canvas, 0, 0, small.width, small.height);
      const { data } = ctx.getImageData(0, 0, small.width, small.height);
      // Every poster has its own few inks, so each picture gets its own palette.
      const palette = quantize(data, 256);
      gif.writeFrame(applyPalette(data, palette), small.width, small.height, {
        palette,
        delay: duration,
        ...(first ? { repeat: 0 } : {}),
      });
      first = false;
    },
    async finish() {
      gif.finish();
      return new Blob([gif.bytes()], { type: 'image/gif' });
    },
  };
}
