import { I18nProvider, useI18n } from './i18n/index.tsx';
import { Topbar } from './layout/Topbar.tsx';
import { RefreshContext } from './report/refresh-context.ts';
import { useReport, type UseReport } from './report/useReport.ts';
import { Empty } from './screens/Empty.tsx';
import { Failure } from './screens/Failure.tsx';
import { Loading } from './screens/Loading.tsx';
import { ShareActions } from './share/ShareActions.tsx';
import { useProjectNames } from './share/useProjectNames.ts';
import { buildSlides } from './slides/build-slides.tsx';
import { Story } from './story/Story.tsx';

function Screen({ report }: { report: UseReport }) {
  const i18n = useI18n();
  const { state, refreshing, refresh } = report;
  const [showProjects, toggleProjects] = useProjectNames();

  if (state?.status === 'empty') {
    return (
      <Empty directory={state.directory} busy={refreshing} onRetry={refresh} />
    );
  }
  // From here a report always wins: a scan or an error must not end the story.
  if (report.report) {
    const failed = state?.status === 'error';
    const data = report.report;
    const slides = buildSlides(data, i18n, { showProjects });
    return (
      <RefreshContext value={{ refreshing, failed, refresh }}>
        <Story
          slides={slides}
          actions={(current) => (
            <ShareActions
              report={data}
              slides={slides}
              current={current}
              showProjects={showProjects}
              onToggleProjects={toggleProjects}
            />
          )}
        />
      </RefreshContext>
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
      <Topbar />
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
