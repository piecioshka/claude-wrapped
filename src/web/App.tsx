import type { WrappedReport } from '../shared/report.ts';
import { I18nProvider, useI18n } from './i18n/index.tsx';
import { Topbar } from './layout/Topbar.tsx';
import { useReport, type UseReport } from './report/useReport.ts';
import { Empty } from './screens/Empty.tsx';
import { Failure } from './screens/Failure.tsx';
import { Loading } from './screens/Loading.tsx';
import { buildSlides } from './slides/placeholder-slides.tsx';
import { Story } from './story/Story.tsx';

/** The story stays up while a refresh scans; other states replace it. */
function readyReport({ state, report }: UseReport): WrappedReport | null {
  const keep = state?.status === 'ready' || state?.status === 'scanning';
  return keep ? report : null;
}

function Screen({ report }: { report: UseReport }) {
  const i18n = useI18n();
  const { state, refreshing, refresh } = report;
  const story = readyReport(report);

  if (story) {
    return <Story slides={buildSlides(story, i18n)} />;
  }
  if (state?.status === 'empty') {
    return (
      <Empty directory={state.directory} busy={refreshing} onRetry={refresh} />
    );
  }
  if (state?.status === 'error') {
    return (
      <Failure message={state.message} busy={refreshing} onRetry={refresh} />
    );
  }
  return (
    <Loading progress={state?.status === 'scanning' ? state.progress : 0} />
  );
}

function Main() {
  const report = useReport();
  return (
    <div className="app">
      <Topbar
        canRefresh={report.state !== null}
        refreshing={report.refreshing}
        onRefresh={report.refresh}
      />
      <main className="app-main">
        <Screen report={report} />
      </main>
    </div>
  );
}

export function App() {
  return (
    <I18nProvider>
      <Main />
    </I18nProvider>
  );
}
