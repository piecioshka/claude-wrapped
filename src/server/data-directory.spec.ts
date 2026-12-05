import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dataDirectoryFor } from './data-directory.ts';

describe('dataDirectoryFor', () => {
  it('prefers CLAUDE_CONFIG_DIR', () => {
    expect(dataDirectoryFor({ CLAUDE_CONFIG_DIR: '/x' }, '/home/acme')).toBe(
      '/x',
    );
  });

  it.each([{}, { CLAUDE_CONFIG_DIR: '' }])(
    'falls back to ~/.claude for %j',
    (env) => {
      expect(dataDirectoryFor(env, '/home/acme')).toBe(
        join('/home/acme', '.claude'),
      );
    },
  );
});
