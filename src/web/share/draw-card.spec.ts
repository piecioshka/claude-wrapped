// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { drawCard } from './draw-card.ts';

const model = {
  year: '2026',
  title: 'My year',
  hero: { text: '2026', mark: null },
  groups: [],
  projectsLabel: 'mostly on',
  projects: [],
  invitation: 'Make your own',
  command: 'npx example',
};

describe('drawCard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects when the canvas has no 2d context', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await expect(
      drawCard(document.createElement('canvas'), model),
    ).rejects.toThrow(/2d/);
  });
});
