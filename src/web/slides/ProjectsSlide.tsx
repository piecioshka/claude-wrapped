import type { WrappedReport } from '../../shared/report.ts';
import { Coverage } from '../components/Coverage.tsx';
import { RankedList } from '../components/RankedList.tsx';
import { useI18n } from '../i18n/index.tsx';

export function ProjectsSlide({ report }: { report: WrappedReport }) {
  const { plural } = useI18n();
  return (
    <div className="poster">
      <h2 className="poster-heading">
        {plural('slide.projects.heading', report.projects.length)}
      </h2>
      <RankedList items={report.projects} />
      <p className="poster-note">
        {plural('slide.projects.note', report.projectCount)}
      </p>
      <Coverage range={report.coverage.transcripts} />
    </div>
  );
}
