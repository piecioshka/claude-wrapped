import { useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { WrappedReport } from '../../shared/report.ts';
import { useI18n } from '../i18n/index.tsx';
import { ENTRANCE_MS } from '../motion/useEntrance.ts';
import { cardModel } from '../share/card-model.ts';
import { copyImage, printCard, saveFile, toPng } from '../share/files.ts';
import type { StorySlide } from '../story/Story.tsx';
import type { StoryEncoder } from './encoders.ts';
import { ExportStage, type StageFrame } from './ExportStage.tsx';
import {
  createSnapshotter,
  STORY_HEIGHT,
  STORY_WIDTH,
  type Snapshotter,
} from './snapshot.ts';
import { printedAt, storyShots, type Shot } from './timeline.ts';

export type ExportKind = 'video' | 'gif' | 'image' | 'copy';

interface ExportInput {
  report: WrappedReport;
  slides: StorySlide[];
  showProjects: boolean;
  /** The slide on screen, for a picture of it. */
  current: number;
}

export interface StoryExport {
  busy: ExportKind | null;
  /** 0..1 of the work done. */
  progress: number;
  failed: boolean;
  /** The last run put a picture on the clipboard. */
  copied: boolean;
  run: (kind: ExportKind) => void;
  stage: ReactNode;
}

function nextPaint(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/** Waits until the fonts are in and the posters have measured their type. */
async function settle(): Promise<void> {
  await document.fonts.ready;
  for (let paint = 0; paint < 3; paint += 1) {
    await nextPaint();
  }
}

function blankCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  return canvas;
}

function copyInto(target: HTMLCanvasElement, source: HTMLCanvasElement): void {
  target.getContext('2d')?.drawImage(source, 0, 0, target.width, target.height);
}

export function useStoryExport({
  report,
  slides,
  showProjects,
  current,
}: ExportInput): StoryExport {
  const i18n = useI18n();
  const [busy, setBusy] = useState<ExportKind | null>(null);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [frame, setFrame] = useState<StageFrame | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const card = () => printCard(cardModel(report, i18n, { showProjects }));

  /** Puts a slide on the stage at a moment and prints it on the canvas. */
  const shoot = async (
    snapshotter: Snapshotter,
    canvas: HTMLCanvasElement,
    next: StageFrame,
    fresh: boolean,
  ) => {
    flushSync(() => setFrame(next));
    if (fresh) {
      await settle();
    }
    if (!stageRef.current) {
      throw new Error('The stage is gone');
    }
    await snapshotter.print(stageRef.current, canvas, printedAt(next.at));
  };

  const recordStory = async (
    encoder: StoryEncoder,
    canvas: HTMLCanvasElement,
  ) => {
    const story = slides.filter((slide) => slide.id !== 'share');
    const shots: Shot[] = storyShots(story.length, encoder.fps);
    const snapshotter = await createSnapshotter();
    let shown: StorySlide | null = null;
    for (const [done, shot] of shots.entries()) {
      if (shot.kind === 'card') {
        copyInto(canvas, await card());
      } else {
        const slide = story[shot.slide];
        if (slide) {
          await shoot(
            snapshotter,
            canvas,
            { slide, at: shot.at },
            slide !== shown,
          );
          shown = slide;
        }
      }
      await encoder.add(canvas, shot.duration);
      setProgress((done + 1) / shots.length);
    }
    return encoder.finish();
  };

  const picture = async (canvas: HTMLCanvasElement) => {
    const slide = slides[current];
    if (!slide || slide.id === 'share') {
      return { blob: await toPng(await card()), name: 'card' };
    }
    const snapshotter = await createSnapshotter();
    await shoot(snapshotter, canvas, { slide, at: ENTRANCE_MS }, true);
    return { blob: await toPng(canvas), name: slide.id };
  };

  const make = async (kind: ExportKind) => {
    const canvas = blankCanvas();
    const base = `claude-wrapped-${report.year}`;
    if (kind === 'copy') {
      // No await before the write: it must start inside the click.
      await copyImage(picture(canvas).then(({ blob }) => blob));
      setCopied(true);
      return;
    }
    if (kind === 'image') {
      const { blob, name } = await picture(canvas);
      saveFile(blob, `${base}-${name}.png`);
      return;
    }
    // The encoders weigh more than the rest of the app; they load on first use.
    const { createGifEncoder, createVideoEncoder } =
      await import('./encoders.ts');
    if (kind === 'gif') {
      saveFile(await recordStory(createGifEncoder(), canvas), `${base}.gif`);
    } else {
      const encoder = await createVideoEncoder(canvas);
      saveFile(await recordStory(encoder, canvas), `${base}.mp4`);
    }
  };

  const run = (kind: ExportKind) => {
    if (busy) {
      return;
    }
    setBusy(kind);
    setProgress(0);
    setFailed(false);
    setCopied(false);
    make(kind)
      .catch(() => setFailed(true))
      .finally(() => {
        setBusy(null);
        setFrame(null);
      });
  };

  const stage = frame ? <ExportStage frame={frame} ref={stageRef} /> : null;
  return { busy, progress, failed, copied, run, stage };
}
