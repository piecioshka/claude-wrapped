import { describe, expect, it } from 'vitest';
import { parsePort } from './port.ts';

describe('parsePort', () => {
  it.each(['1', '3011', '65535'])('accepts %s', (value) => {
    expect(parsePort(value)).toBe(Number(value));
  });

  it.each(['', 'abc', '0', '-1', '65536', '3000.5', '12abc', ' '])(
    'rejects %j with a clear message',
    (value) => {
      expect(() => parsePort(value)).toThrow(/PORT.*1 and 65535/);
    },
  );
});
