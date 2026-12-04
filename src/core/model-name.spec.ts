import { describe, expect, it } from 'vitest';
import { modelName } from './model-name.ts';

describe('modelName', () => {
  it('formats a dated model id', () => {
    expect(modelName('claude-opus-4-5-20251101')).toBe('Opus 4.5');
  });

  it('formats a model id with a minor version', () => {
    expect(modelName('claude-fable-5-2')).toBe('Fable 5.2');
  });

  it('formats a model id without a minor version', () => {
    expect(modelName('claude-opus-5')).toBe('Opus 5');
  });

  it('leaves unknown ids unchanged', () => {
    expect(modelName('gpt-whatever')).toBe('gpt-whatever');
    expect(modelName('claude-3-5-sonnet-20241022')).toBe(
      'claude-3-5-sonnet-20241022',
    );
  });
});
