import type { WrappedReport } from '../../shared/report.ts';
import { Coverage } from '../components/Coverage.tsx';
import { RankedList } from '../components/RankedList.tsx';
import { useI18n } from '../i18n/index.tsx';

export function ToolsSlide({ report }: { report: WrappedReport }) {
  const { t } = useI18n();
  const { tools, skills } = report;
  return (
    <div className="poster">
      <h2 className="poster-heading">{t('slide.tools.heading')}</h2>
      <div className="tools">
        {tools.length > 0 && (
          <section className="tools-group">
            <h3 className="tools-title">{t('slide.tools.tools')}</h3>
            <RankedList items={tools} />
          </section>
        )}
        {skills.length > 0 && (
          <section
            className={
              tools.length > 0
                ? 'tools-group tools-group-mirrored'
                : 'tools-group'
            }
          >
            <h3 className="tools-title">{t('slide.tools.skills')}</h3>
            <RankedList items={skills} />
          </section>
        )}
      </div>
      <Coverage range={report.coverage.transcripts} />
    </div>
  );
}
