import { Download } from 'lucide-react';
import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { WrappedReport } from '../../shared/report.ts';
import { useI18n } from '../i18n/index.tsx';
import { cardModel, type CardModel } from './card-model.ts';
import { printCard, saveFile, toPng } from './files.ts';

async function saveCard(model: CardModel, fileName: string): Promise<void> {
  saveFile(await toPng(await printCard(model)), fileName);
}

/** What the card shows, as text, so it follows the privacy switch. */
function CardText({ model, id }: { model: CardModel; id: string }) {
  return (
    <div className="visually-hidden" id={id}>
      <p>{model.title}</p>
      <p>{model.hero.text}</p>
      {model.groups.map(({ dates, stats }) => (
        <Fragment key={dates}>
          {dates !== null && <p>{dates}</p>}
          {stats.length > 0 && (
            <ul>
              {stats.map(({ value, label }) => (
                <li key={label}>{`${value} ${label}`}</li>
              ))}
            </ul>
          )}
        </Fragment>
      ))}
      {model.projects.length > 0 && (
        <p>{`${model.projectsLabel} ${model.projects.join(', ')}`}</p>
      )}
    </div>
  );
}

function CardPreview({
  model,
  label,
  textId,
  onResult,
}: {
  model: CardModel;
  label: string;
  textId: string;
  onResult: (failed: boolean) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let current = true;
    printCard(model).then(
      (card) => {
        if (current) {
          ref.current?.getContext('2d')?.drawImage(card, 0, 0);
          onResult(false);
        }
      },
      () => {
        if (current) {
          onResult(true);
        }
      },
    );
    return () => {
      current = false;
    };
  }, [model, onResult]);

  return (
    <canvas
      className="share-card print"
      data-story-ignore
      ref={ref}
      width={1080}
      height={1920}
      role="img"
      aria-label={label}
      aria-describedby={textId}
    />
  );
}

export function ShareSlide({
  report,
  showProjects,
}: {
  report: WrappedReport;
  showProjects: boolean;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const textId = useId();
  const [failed, setFailed] = useState(false);
  const model = useMemo(
    () => cardModel(report, i18n, { showProjects }),
    [report, i18n, showProjects],
  );
  const download = () => {
    saveCard(model, `claude-wrapped-${report.year}.png`).then(
      () => setFailed(false),
      () => setFailed(true),
    );
  };
  return (
    <div className="poster poster-share">
      <CardPreview
        model={model}
        label={t('share.preview')}
        textId={textId}
        onResult={setFailed}
      />
      <CardText model={model} id={textId} />
      <div className="share-text">
        <h2 className="poster-heading">{t('share.heading')}</h2>
        <button
          type="button"
          className="poster-button share-download"
          onClick={download}
        >
          <Download className="icon" size={20} aria-hidden="true" />
          {t('share.download')}
        </button>
        {failed && (
          <p className="share-error" role="alert">
            {t('share.error')}
          </p>
        )}
      </div>
    </div>
  );
}
