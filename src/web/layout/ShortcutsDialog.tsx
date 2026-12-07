import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useI18n, type MessageKey } from '../i18n/index.tsx';

const SHORTCUTS: { keys: string[]; label: MessageKey }[] = [
  { keys: ['→'], label: 'shortcuts.next' },
  { keys: ['←'], label: 'shortcuts.previous' },
  { keys: ['Space'], label: 'shortcuts.pause' },
  { keys: ['Home'], label: 'shortcuts.first' },
  { keys: ['End'], label: 'shortcuts.last' },
  { keys: ['S'], label: 'shortcuts.share' },
  { keys: ['?'], label: 'shortcuts.help' },
];

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

/** Native modal dialog; the browser traps focus and gives it back on close. */
export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && open && !dialog.open) {
      dialog.showModal();
    } else if (dialog && !open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="shortcuts"
      aria-labelledby="shortcuts-title"
      onClose={onClose}
    >
      <div className="shortcuts-head">
        <h2 id="shortcuts-title" className="shortcuts-title">
          {t('shortcuts.title')}
        </h2>
        <button
          type="button"
          className="icon-button"
          aria-label={t('shortcuts.close')}
          title={t('shortcuts.close')}
          onClick={onClose}
        >
          <X className="icon" size={20} aria-hidden="true" />
        </button>
      </div>
      <dl className="shortcuts-list">
        {SHORTCUTS.map(({ keys, label }) => (
          <div className="shortcuts-row" key={label}>
            <dt>
              {keys.map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
            </dt>
            <dd>{t(label)}</dd>
          </div>
        ))}
      </dl>
    </dialog>
  );
}
