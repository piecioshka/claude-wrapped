import { describe, expect, it } from 'vitest';
import { pickArchetype, type ArchetypeInput } from './archetype.ts';

function input(overrides: Partial<ArchetypeInput>): ArchetypeInput {
  const hours = Array.from({ length: 24 }, () => 1);
  return {
    hours,
    agents: 0,
    transcriptSessions: 10,
    longestStreakDays: 1,
    projectCount: 1,
    ...overrides,
  };
}

function hoursWith(active: number[], value: number): number[] {
  return Array.from({ length: 24 }, (_, hour) =>
    active.includes(hour) ? value : 0,
  );
}

describe('pickArchetype', () => {
  it('returns null when there are no sessions', () => {
    expect(
      pickArchetype({
        hours: Array.from({ length: 24 }, () => 0),
        agents: 0,
        transcriptSessions: 0,
        longestStreakDays: 0,
        projectCount: 0,
      }),
    ).toBeNull();
  });

  it('picks night owl for late hours', () => {
    expect(pickArchetype(input({ hours: hoursWith([23, 0, 1], 10) }))).toBe(
      'night-owl',
    );
  });

  it('picks early bird for morning hours', () => {
    expect(pickArchetype(input({ hours: hoursWith([6, 7], 10) }))).toBe(
      'early-bird',
    );
  });

  it('picks conductor for many agents per session', () => {
    expect(pickArchetype(input({ agents: 50 }))).toBe('conductor');
  });

  it('picks marathoner for a long streak', () => {
    expect(pickArchetype(input({ longestStreakDays: 60 }))).toBe('marathoner');
  });

  it('picks explorer for many projects', () => {
    expect(pickArchetype(input({ projectCount: 200 }))).toBe('explorer');
  });

  it('lets the type that exceeds its threshold the most win', () => {
    expect(
      pickArchetype(
        input({ longestStreakDays: 28, projectCount: 40, agents: 30 }),
      ),
    ).toBe('conductor');
    expect(
      pickArchetype(input({ longestStreakDays: 28, projectCount: 40 })),
    ).toBe('marathoner');
  });
});
