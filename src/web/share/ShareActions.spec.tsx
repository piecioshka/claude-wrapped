import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StoryExport } from '../export/useStoryExport.tsx';
import { I18nProvider } from '../i18n/index.tsx';
import { testReport } from '../test-report.ts';
import { ShareActions } from './ShareActions.tsx';

const exporting = vi.hoisted(() => ({
  state: {
    busy: null,
    progress: 0,
    failed: false,
    copied: false,
    run: () => undefined,
    stage: null,
  } as StoryExport,
}));

vi.mock('../export/useStoryExport.tsx', () => ({
  useStoryExport: () => exporting.state,
}));

function show(report = testReport(), showProjects = false) {
  const onToggle = vi.fn();
  render(
    <I18nProvider>
      <ShareActions
        report={report}
        slides={[]}
        current={0}
        showProjects={showProjects}
        onToggleProjects={onToggle}
      />
    </I18nProvider>,
  );
  return onToggle;
}

describe('ShareActions', () => {
  afterEach(() => {
    exporting.state = {
      ...exporting.state,
      busy: null,
      failed: false,
      copied: false,
    };
    vi.unstubAllGlobals();
  });

  it('switches project names and says whether they are shown', () => {
    const onToggle = show();
    const toggle = screen.getByRole('button', { name: 'Project names' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it('has no switch when there is no project to hide', () => {
    show(testReport({ projects: [] }));
    expect(screen.queryByRole('button', { name: 'Project names' })).toBeNull();
  });

  it('offers a video, a GIF and a picture of the slide', () => {
    const run = vi.fn();
    exporting.state = { ...exporting.state, run };
    show();
    const formats = ['Video (MP4)', 'Animation (GIF)', 'This slide (PNG)'];
    formats.forEach((name) =>
      fireEvent.click(screen.getByRole('button', { name, hidden: true })),
    );
    expect(run.mock.calls).toEqual([['video'], ['gif'], ['image']]);
  });

  it('copies the slide when the browser can write pictures to the clipboard', () => {
    const run = vi.fn();
    exporting.state = { ...exporting.state, run };
    vi.stubGlobal('ClipboardItem', class {});
    vi.stubGlobal('navigator', { clipboard: { write: vi.fn() } });
    show();
    fireEvent.click(
      screen.getByRole('button', { name: 'Copy this slide', hidden: true }),
    );
    expect(run).toHaveBeenCalledWith('copy');
  });

  it('leaves out copying where the clipboard takes no pictures', () => {
    vi.stubGlobal('ClipboardItem', undefined);
    show();
    expect(
      screen.queryByRole('button', { name: 'Copy this slide', hidden: true }),
    ).toBeNull();
  });

  it('says when the picture is on the clipboard', () => {
    exporting.state = { ...exporting.state, copied: true };
    show();
    expect(screen.getByRole('status').textContent).toBe(
      'Picture copied. Paste it where you share.',
    );
  });

  it('keeps the same verb while it works and tells how far it is', () => {
    exporting.state = { ...exporting.state, busy: 'video', progress: 0.42 };
    show();
    const button = screen.getByRole('button', { name: 'Sharing… 42%' });
    expect(button.hasAttribute('disabled')).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
  });

  it('says when the file could not be made', () => {
    exporting.state = { ...exporting.state, failed: true };
    show();
    expect(screen.getByRole('alert').textContent).toMatch(
      /Could not make the file/,
    );
  });
});
