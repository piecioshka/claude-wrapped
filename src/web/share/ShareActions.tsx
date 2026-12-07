import { Eye, EyeOff, LoaderCircle, Share2 } from 'lucide-react';
import { useId, useRef } from 'react';
import type { WrappedReport } from '../../shared/report.ts';
import { useStoryExport, type ExportKind } from '../export/useStoryExport.tsx';
import { useI18n, type MessageKey } from '../i18n/index.tsx';
import { canCopyImage } from './files.ts';
import type { StorySlide } from '../story/Story.tsx';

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
