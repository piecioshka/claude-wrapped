import { useCallback, useEffect, useState } from 'react';
import type { ReportState, WrappedReport } from '../../shared/report.ts';

const POLL_MS = 500;

export interface UseReport {
  /** Latest server state; null until the first answer arrives. */
  state: ReportState | null;
  /** Last ready report. It stays while a refresh is scanning. */
  report: WrappedReport | null;
  refreshing: boolean;
  refresh: () => void;
}

function isReportState(value: unknown): value is ReportState {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    typeof value.status === 'string'
  );
}

async function fetchState(): Promise<ReportState> {
  try {
    const response = await fetch('/api/report');
    const body: unknown = await response.json();
    if (response.ok && isReportState(body)) {
      return body;
    }
    return { status: 'error', message: `Server answered ${response.status}` };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Server unreachable',
    };
  }
}

/** Loads the report and polls every 500 ms while the server is scanning. */
export function useReport(): UseReport {
  const [state, setState] = useState<ReportState | null>(null);
  const [report, setReport] = useState<WrappedReport | null>(null);
  const [requested, setRequested] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      const next = await fetchState();
      if (cancelled) {
        return;
      }
      setState(next);
      setRequested(false);
      if (next.status === 'ready') {
        setReport(next.report);
      } else if (next.status === 'scanning') {
        timer = setTimeout(() => void load(), POLL_MS);
      }
    };
    void load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [round]);

  const refresh = useCallback(() => {
    setRequested(true);
    fetch('/api/refresh', { method: 'POST' })
      .catch(() => undefined)
      .finally(() => setRound((value) => value + 1));
  }, []);

  const refreshing =
    requested || (report !== null && state?.status === 'scanning');
  return { state, report, refreshing, refresh };
}
