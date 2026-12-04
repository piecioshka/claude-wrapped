import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { useI18n } from '../i18n/index.tsx';
import { ShortcutsDialog } from '../layout/ShortcutsDialog.tsx';
import { useStoryPlayer } from './useStoryPlayer.ts';

export interface StorySlide {
  id: string;
  title: string;
  render: () => ReactNode;
}

const INTERACTIVE =
  'button, a, input, select, textarea, label, dialog, summary';

function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

/** Left third goes back, the rest goes forward; controls keep their own click. */
function sideOf(event: MouseEvent<HTMLElement>): 'back' | 'forward' | null {
  if (
    event.target instanceof Element &&
    event.target.closest(INTERACTIVE) !== null
  ) {
    return null;
  }
  const box = event.currentTarget.getBoundingClientRect();
  return event.clientX < box.left + box.width / 3 ? 'back' : 'forward';
}

function segmentClass(position: number, current: number): string {
  if (position < current) {
    return 'story-segment story-segment-done';
  }
  return position === current
    ? 'story-segment story-segment-active'
    : 'story-segment';
}

export function Story({ slides }: { slides: StorySlide[] }) {
  const { t, formatNumber } = useI18n();
  const [dialogOpen, setDialogOpen] = useState(false);
  const player = useStoryPlayer({ count: slides.length, dialogOpen });
  const slide = slides[player.index];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === '?' && !isTypingTarget(event.target)) {
        setDialogOpen(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!slide) {
    return null;
  }

  const onStageClick = (event: MouseEvent<HTMLElement>) => {
    const side = sideOf(event);
    if (side === 'back') {
      player.prev();
    } else if (side === 'forward') {
      player.next();
    }
  };
  const rootClass = player.paused ? 'story story-paused' : 'story';

  return (
    <section className={rootClass} aria-label={t('story.label')}>
      <ol className="story-progress">
        {slides.map((item, position) => (
          <li
            key={item.id}
            className={segmentClass(position, player.index)}
            aria-current={position === player.index ? 'step' : undefined}
          >
            <button
              type="button"
              className="story-segment-button"
              aria-label={item.title}
              title={item.title}
              onClick={() => player.goTo(position)}
            />
          </li>
        ))}
      </ol>
      <p className="visually-hidden" aria-live="polite">
        {t('story.progress', {
          current: formatNumber(player.index + 1),
          total: formatNumber(slides.length),
        })}
      </p>
      {/* Keyboard users have the arrow keys, so the tap zones skip the tab order. */}
      <div className="story-stage" role="presentation" onClick={onStageClick}>
        <div className="story-slide" key={slide.id}>
          <h2 className="story-slide-title">{slide.title}</h2>
          {slide.render()}
        </div>
      </div>
      <div className="story-controls">
        <button
          type="button"
          className="icon-button"
          aria-label={t('story.previous')}
          title={t('story.previous')}
          disabled={player.isFirst}
          onClick={player.prev}
        >
          <ChevronLeft className="icon" size={22} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label={t(player.paused ? 'story.play' : 'story.pause')}
          title={t(player.paused ? 'story.play' : 'story.pause')}
          onClick={player.togglePause}
        >
          {player.paused ? (
            <Play className="icon" size={22} aria-hidden="true" />
          ) : (
            <Pause className="icon" size={22} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label={t('story.next')}
          title={t('story.next')}
          disabled={player.isLast}
          onClick={player.next}
        >
          <ChevronRight className="icon" size={22} aria-hidden="true" />
        </button>
      </div>
      <ShortcutsDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  );
}
