import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../i18n/index.tsx';
import { BigNumber } from './BigNumber.tsx';
import { Coverage } from './Coverage.tsx';
import { HoursChart } from './HoursChart.tsx';
import { RankedList } from './RankedList.tsx';

function wrap(node: React.ReactNode) {
  return render(<I18nProvider>{node}</I18nProvider>);
}

function printed(): string | null | undefined {
  return document.querySelector('svg text')?.textContent;
}

describe('BigNumber', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'performance'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('counts up for less than 1.2 s and then stands still', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false })),
    );
    wrap(<BigNumber value={864} />);
    expect(printed()).toBe('0');
    act(() => void vi.advanceTimersByTime(1200));
    expect(printed()).toBe('864');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('shows the final value at once with reduced motion', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true })),
    );
    wrap(<BigNumber value={864} />);
    expect(printed()).toBe('864');
  });
});

describe('Coverage', () => {
  it('shows the counted dates, or nothing without a range', () => {
    const { container, rerender } = wrap(
      <Coverage
        range={{ from: '2026-01-02', to: '2026-11-28', activeDays: 9 }}
      />,
    );
    expect(container.textContent).toContain('2026-01-02 - 2026-11-28');
    rerender(
      <I18nProvider>
        <Coverage range={null} />
      </I18nProvider>,
    );
    expect(container.textContent).toBe('');
  });
});

describe('RankedList', () => {
  it('keeps the full name in a title and scales bars to the first item', () => {
    const name = 'a-very-long-repository-name-that-never-seems-to-end';
    wrap(
      <RankedList
        items={[
          { name, count: 200 },
          { name: 'acme-web', count: 50 },
        ]}
      />,
    );
    expect(screen.getByTitle(name).textContent).toBe(name);
    const bars = [...document.querySelectorAll('rect')];
    expect(bars.map((bar) => bar.getAttribute('width'))).toEqual([
      '100%',
      '25%',
    ]);
  });
});

describe('HoursChart', () => {
  it('draws 24 bars and marks the busiest hour', () => {
    const hours = Array.from({ length: 24 }, (_, hour) => hour % 15);
    wrap(<HoursChart hours={hours} peak={14} label="Sessions by hour" />);
    expect(screen.getByRole('img', { name: 'Sessions by hour' })).toBeTruthy();
    const bars = [...document.querySelectorAll('rect')];
    expect(bars).toHaveLength(24);
    expect(
      bars.findIndex((bar) => bar.classList.contains('hours-bar-peak')),
    ).toBe(14);
  });
});
