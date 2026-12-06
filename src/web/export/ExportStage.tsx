import type { Ref } from 'react';
import { createPortal } from 'react-dom';
import { SlideClock } from '../motion/clock.ts';
import type { StorySlide } from '../story/Story.tsx';

export interface StageFrame {
  slide: StorySlide;
  /** Milliseconds since the slide appeared. */
  at: number;
}

/**
 * Lays a slide out off screen, at the size of a phone, and holds it still at
 * one moment; the export takes its picture from here.
 */
export function ExportStage({
  frame,
  ref,
}: {
  frame: StageFrame;
  ref: Ref<HTMLDivElement>;
}) {
  return createPortal(
    <div className="export-stage" aria-hidden="true" inert>
      <div className="export-root" ref={ref}>
        <div className={`story export-frame story-on-${frame.slide.id}`}>
          <div className="story-stage">
            <div className="story-slide" key={frame.slide.id}>
              <SlideClock value={frame.at}>{frame.slide.render()}</SlideClock>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
