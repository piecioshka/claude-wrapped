import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../i18n/index.tsx';
import { Empty } from './Empty.tsx';
import { Failure } from './Failure.tsx';
import { Loading } from './Loading.tsx';

function wrap(node: React.ReactNode) {
  return render(<I18nProvider>{node}</I18nProvider>);
}

describe('screens', () => {
  it('shows scan progress in a real progress element', () => {
    wrap(<Loading progress={0.42} />);
    const bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('value')).toBe('42');
    expect(screen.getByText('42%')).toBeTruthy();
  });

  it('names the directory and what to do next when there is no data', () => {
    const onRetry = vi.fn();
    wrap(<Empty directory="/work/.claude" busy={false} onRetry={onRetry} />);
    expect(screen.getByText(/\/work\/\.claude/)).toBeTruthy();
    expect(screen.getByText(/CLAUDE_CONFIG_DIR/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Scan again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('says that it is scanning again while busy', () => {
    wrap(<Empty directory="/work/.claude" busy onRetry={vi.fn()} />);
    const busy = screen.getByRole('button', { name: 'Scanning again…' });
    expect(busy.hasAttribute('disabled')).toBe(true);
  });

  it('offers Try again on failure and keeps the verb while busy', () => {
    const onRetry = vi.fn();
    const { rerender } = wrap(
      <Failure message="boom" busy={false} onRetry={onRetry} />,
    );
    expect(screen.getByRole('alert').textContent).toBe('boom');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
    rerender(
      <I18nProvider>
        <Failure message="boom" busy onRetry={onRetry} />
      </I18nProvider>,
    );
    const busy = screen.getByRole('button', { name: 'Trying again…' });
    expect(busy.hasAttribute('disabled')).toBe(true);
    expect(busy.getAttribute('aria-busy')).toBe('true');
  });
});
