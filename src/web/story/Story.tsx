import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useI18n } from '../i18n/index.tsx';
import { ShortcutsDialog } from '../layout/ShortcutsDialog.tsx';
import { isFormControl, useStoryPlayer } from './useStoryPlayer.ts';

export interface StorySlide {
  id: string;
  /** Names the slide in the progress bar. */
  title: string;
  /** Renders the poster with its own h2. */
  render: () => ReactNode;
}

const INTERACTIVE =
  'button, a, input, select, textarea, label, dialog, summary, [data-story-ignore]';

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

interface StoryProps {
  slides: StorySlide[];
  /** More buttons for the bar below the story, given the slide on screen. */
  actions?: (index: number) => ReactNode;
}

export function Story({ slides, actions }: StoryProps) {
  const { t, formatNumber } = useI18n();
  const [dialogOpen, setDialogOpen] = useState(false);
  const player = useStoryPlayer({ count: slides.length, dialogOpen });
  const slide = slides[player.index];
  const order = slides.map((item) => item.id).join(' ');
  const shownId = useRef(slide?.id);
  const { goTo } = player;

  // A slide that comes or goes (the project names switch) keeps the viewer on
  // the slide they were looking at.
  useLayoutEffect(() => {
    const at = order.split(' ').indexOf(shownId.current ?? '');
    if (at >= 0) {
      goTo(at);
    }
  }, [order, goTo]);

  useLayoutEffect(() => {
    shownId.current = slide?.id;
  }, [slide?.id]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === '?' && !isFormControl(event.target)) {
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
  const rootClass = `story story-on-${slide.id}${player.held ? ' story-paused' : ''}`;

  return (
    <section className="story-shell" aria-label={t('story.label')}>
      <div className={rootClass}>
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
            {slide.render()}
          </div>
        </div>
      </div>
      <div className="story-bar">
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
        <div className="story-actions">{actions?.(player.index)}</div>
      </div>
      <ShortcutsDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  );
}
