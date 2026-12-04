import { Download } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { WrappedReport } from '../../shared/report.ts';
import { useI18n } from '../i18n/index.tsx';
import { cardModel, type CardModel } from './card-model.ts';
import { drawCard } from './draw-card.ts';

/** A fresh canvas for every model, so a slow drawing never shows up late. */
async function printCard(model: CardModel): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  await drawCard(canvas, model);
  return canvas;
}

async function saveCard(model: CardModel, fileName: string): Promise<void> {
  const canvas = await printCard(model);
  canvas.toBlob((blob) => {
    if (!blob) {
      return;
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
    // Safari still reads the address after the click.
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }, 'image/png');
}

function CardPreview({ model, label }: { model: CardModel; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let current = true;
    void printCard(model).then((card) => {
      if (current) {
        ref.current?.getContext('2d')?.drawImage(card, 0, 0);
      }
    });
    return () => {
      current = false;
    };
  }, [model]);

  return (
    <canvas
      className="share-card print"
      ref={ref}
      width={1080}
      height={1920}
      role="img"
      aria-label={label}
    />
  );
}

export function ShareSlide({ report }: { report: WrappedReport }) {
  const i18n = useI18n();
  const { t } = i18n;
  const [showProjects, setShowProjects] = useState(false);
  const model = useMemo(
    () => cardModel(report, i18n, { showProjects }),
    [report, i18n, showProjects],
  );
  return (
    <div className="poster poster-share">
      <CardPreview model={model} label={t('share.preview')} />
      <div className="share-text">
        <h2 className="poster-heading">{t('share.heading')}</h2>
        {report.projects.length > 0 && (
          <button
            type="button"
            className="share-switch"
            role="switch"
            aria-checked={showProjects}
            onClick={() => setShowProjects(!showProjects)}
          >
            <span className="share-switch-track" aria-hidden="true" />
            {t('share.switch')}
          </button>
        )}
        <button
          type="button"
          className="poster-button share-download"
          onClick={() =>
            void saveCard(model, `claude-wrapped-${report.year}.png`)
          }
        >
          <Download className="icon" size={20} aria-hidden="true" />
          {t('share.download')}
        </button>
      </div>
    </div>
  );
}
