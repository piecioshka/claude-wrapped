import { Eye, EyeOff, LoaderCircle, Share2 } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import type { WrappedReport } from '../../shared/report.ts';
import { useStoryExport, type ExportKind } from '../export/useStoryExport.tsx';
import { useI18n, type MessageKey } from '../i18n/index.tsx';
import { canCopyImage } from './files.ts';
import type { StorySlide } from '../story/Story.tsx';
import { isFormControl } from '../story/useStoryPlayer.ts';

const FORMATS: { kind: ExportKind; label: MessageKey }[] = [
  { kind: 'video', label: 'share.video' },
  { kind: 'gif', label: 'share.gif' },
  { kind: 'image', label: 'share.image' },
  { kind: 'copy', label: 'share.copy' },
];

function offered({ kind }: { kind: ExportKind }): boolean {
  return kind !== 'copy' || canCopyImage();
}

interface ShareActionsProps {
  report: WrappedReport;
  slides: StorySlide[];
  current: number;
  showProjects: boolean;
  onToggleProjects: () => void;
}

/** A plain `S`, pressed outside text fields and open dialogs. */
function isShareKey(event: KeyboardEvent): boolean {
  return (
    event.key.toLowerCase() === 's' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !isFormControl(event.target) &&
    document.querySelector('dialog[open]') === null
  );
}

/** `S` opens or closes the share menu, unless a file is being made. */
function useShareShortcut(menu: { current: HTMLDivElement | null }) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const opener = document.querySelector<HTMLButtonElement>('.share-button');
      if (!isShareKey(event) || !menu.current || opener?.disabled) {
        return;
      }
      event.preventDefault();
      menu.current.togglePopover();
      menu.current.querySelector('button')?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menu]);
}

/** The project-names switch and the share menu, below the story. */
export function ShareActions({
  report,
  slides,
  current,
  showProjects,
  onToggleProjects,
}: ShareActionsProps) {
  const { t, formatShare } = useI18n();
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const share = useStoryExport({ report, slides, showProjects, current });
  const busy = share.busy !== null;
  const label = busy
    ? t('share.busy', { progress: formatShare(share.progress) })
    : t('share.menu');

  useShareShortcut(menuRef);

  const pick = (kind: ExportKind) => {
    menuRef.current?.hidePopover?.();
    share.run(kind);
  };

  return (
    <>
      {report.projects.length > 0 && (
        <button
          type="button"
          className="icon-button"
          aria-label={t('share.names')}
          title={t('share.names')}
          aria-pressed={showProjects}
          onClick={onToggleProjects}
        >
          {showProjects ? (
            <Eye className="icon" size={22} aria-hidden="true" />
          ) : (
            <EyeOff className="icon" size={22} aria-hidden="true" />
          )}
        </button>
      )}
      <button
        type="button"
        className="button share-button"
        popoverTarget={menuId}
        disabled={busy}
        aria-busy={busy}
        aria-keyshortcuts="S"
        title={t('share.shortcut')}
      >
        {busy ? (
          <LoaderCircle
            className="icon icon-spin"
            size={20}
            aria-hidden="true"
          />
        ) : (
          <Share2 className="icon" size={20} aria-hidden="true" />
        )}
        <span className="share-button-label">{label}</span>
        {!busy && (
          <kbd className="share-button-key" aria-hidden="true">
            S
          </kbd>
        )}
      </button>
      <div className="share-menu" id={menuId} ref={menuRef} popover="auto">
        {FORMATS.filter(offered).map(({ kind, label: item }) => (
          <button
            key={kind}
            type="button"
            className="share-menu-item"
            onClick={() => pick(kind)}
          >
            {t(item)}
          </button>
        ))}
      </div>
      <p className="visually-hidden" role="status">
        {share.copied ? t('share.copied') : ''}
      </p>
      {share.failed && (
        <p className="story-alert" role="alert">
          {t('share.failed')}
        </p>
      )}
      {share.stage}
    </>
  );
}
