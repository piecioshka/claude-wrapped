import { hourShare, MORNING_HOURS, NIGHT_HOURS } from '../../core/archetype.ts';
import type {
  ArchetypeId,
  DateRange,
  WrappedReport,
} from '../../shared/report.ts';
import { BigName } from '../components/BigName.tsx';
import { Coverage } from '../components/Coverage.tsx';
import { useI18n, type I18n } from '../i18n/index.tsx';
import { ArchetypeMark } from './ArchetypeMark.tsx';

interface Evidence {
  text: (report: WrappedReport, i18n: I18n) => string;
  range: (report: WrappedReport) => DateRange | null;
}

/** The number that earned each type, and the dates it was counted from. */
const EVIDENCE: Record<ArchetypeId, Evidence> = {
  'night-owl': {
    text: ({ hours }, { t, formatShare }) =>
      t('archetype.night-owl.evidence', {
        share: formatShare(hourShare(hours, NIGHT_HOURS)),
      }),
    range: ({ coverage }) => coverage.usage,
  },
  'early-bird': {
    text: ({ hours }, { t, formatShare }) =>
      t('archetype.early-bird.evidence', {
        share: formatShare(hourShare(hours, MORNING_HOURS)),
      }),
    range: ({ coverage }) => coverage.usage,
  },
  conductor: {
    text: ({ agents }, { plural }) =>
      plural('archetype.conductor.evidence', agents),
    range: ({ coverage }) => coverage.transcripts,
  },
  marathoner: {
    text: ({ longestStreak }, { plural }) =>
      plural('archetype.marathoner.evidence', longestStreak?.days ?? 0),
    range: ({ coverage }) => coverage.activity,
  },
  explorer: {
    text: ({ projectCount }, { plural }) =>
      plural('archetype.explorer.evidence', projectCount),
    range: ({ coverage }) => coverage.transcripts,
  },
};

export function ArchetypeSlide({ report }: { report: WrappedReport }) {
  const i18n = useI18n();
  const { archetype: id } = report;
  if (id === null) {
    return null;
  }
  const { text, range } = EVIDENCE[id];
  const name = i18n.t(`archetype.${id}.name`);
  const lines = name.includes(' ') ? 'archetype-two-lines' : '';
  return (
    <div className="poster poster-archetype">
      <ArchetypeMark id={id} />
      <div className={`archetype-text ${lines}`}>
        <h2 className="poster-title">
          <span className="poster-line">
            {i18n.t(`archetype.${id}.before`)}
          </span>{' '}
          <BigName text={name} />
        </h2>
        <p className="archetype-line">{i18n.t(`archetype.${id}.line`)}</p>
        <p className="poster-note">{text(report, i18n)}</p>
      </div>
      <Coverage range={range(report)} />
    </div>
  );
}
