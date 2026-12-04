import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { scanTranscripts } from './transcripts.ts';

interface LineOptions {
  type?: string;
  sessionId?: string;
  timestamp?: string;
  cwd?: string;
  isSidechain?: boolean;
  messageId?: string;
  model?: string;
  outputTokens?: number;
  tools?: { id: string; name: string; input?: unknown }[];
}

function line(options: LineOptions): string {
  const type = options.type ?? 'assistant';
  const assistant = type === 'assistant';
  return JSON.stringify({
    type,
    sessionId: options.sessionId ?? 's1',
    timestamp: options.timestamp ?? '2026-02-01T10:00:00.000Z',
    cwd: options.cwd,
    isSidechain: options.isSidechain,
    message: assistant
      ? {
          id: options.messageId ?? 'm1',
          model: options.model ?? 'claude-opus-4-1',
          usage: { output_tokens: options.outputTokens ?? 10 },
          content: (options.tools ?? []).map((tool) => ({
            type: 'tool_use',
            ...tool,
          })),
        }
      : { content: 'hello' },
  });
}

describe('scanTranscripts', () => {
  let directory = '';

  async function write(relative: string, lines: string[], tail = '\n') {
    const path = join(directory, 'projects', relative);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, lines.join('\n') + tail);
  }

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'wrapped-scan-'));
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  describe('messages and tools', () => {
    it('counts a message id once at its largest value across lines and files', async () => {
      const lines = [
        line({ messageId: 'a', outputTokens: 5 }),
        line({ messageId: 'a', outputTokens: 40 }),
        line({ messageId: 'a', outputTokens: 12 }),
      ];
      await write('p/one.jsonl', lines);
      await write('p/two.jsonl', lines);
      const data = await scanTranscripts(directory, () => {});
      expect(data.messages).toHaveLength(1);
      expect(data.messages[0]?.outputTokens).toBe(40);
    });

    it('counts a tool_use id once and reads the skill name', async () => {
      const tools = [
        { id: 't1', name: 'Bash' },
        { id: 't2', name: 'Skill', input: { skill: 'tdd' } },
      ];
      await write('p/one.jsonl', [line({ messageId: 'a', tools })]);
      await write('p/two.jsonl', [line({ messageId: 'b', tools })]);
      const data = await scanTranscripts(directory, () => {});
      expect(data.tools.map((tool) => [tool.name, tool.skill])).toEqual([
        ['Bash', null],
        ['Skill', 'tdd'],
      ]);
    });

    it('survives a truncated last line and an empty file', async () => {
      await write('p/ok.jsonl', [line({ messageId: 'a' })]);
      await write(
        'p/cut.jsonl',
        [line({ messageId: 'b' }), '{"type":"assistant","message":{"id":"c"'],
        '',
      );
      await write('p/empty.jsonl', [], '');
      const data = await scanTranscripts(directory, () => {});
      expect(data.messages).toHaveLength(2);
    });

    it('survives files that cannot be read and a missing directory', async () => {
      await write('p/ok.jsonl', [line({ messageId: 'a' })]);
      const folder = join(directory, 'projects', 'p');
      await symlink(join(directory, 'nowhere'), join(folder, 'dangling.jsonl'));
      await symlink(directory, join(folder, 'unreadable.jsonl'));
      const seen: number[] = [];
      const data = await scanTranscripts(directory, (value) =>
        seen.push(value),
      );
      expect(data.messages).toHaveLength(1);
      expect(seen.at(-1)).toBe(1);
      await expect(
        scanTranscripts(join(directory, 'missing'), () => {}),
      ).resolves.toEqual({ sessions: [], messages: [], tools: [] });
    });

    it('ignores other line types, synthetic models and bad JSON', async () => {
      await write('p/a.jsonl', [
        JSON.stringify({ type: 'attachment', sessionId: 's9' }),
        JSON.stringify({
          type: 'system',
          sessionId: 's9',
          note: '"type":"user"',
        }),
        line({ messageId: 'x', model: '<synthetic>', outputTokens: 99 }),
        'not json "type":"user"',
        line({ messageId: 'y', outputTokens: 7 }),
      ]);
      const data = await scanTranscripts(directory, () => {});
      expect(data.messages.map((message) => message.outputTokens)).toEqual([7]);
      expect(data.sessions.map((session) => session.id)).toEqual(['s1']);
    });

    it('accepts a space after the colon in the type field', async () => {
      await write('p/a.jsonl', [
        JSON.stringify(
          { type: 'user', sessionId: 's2', timestamp: '2026-02-01T10:00:00Z' },
          null,
          0,
        ).replace('"type":"user"', '"type": "user"'),
      ]);
      const data = await scanTranscripts(directory, () => {});
      expect(data.sessions.map((session) => session.id)).toEqual(['s2']);
    });

    it('adds tokens and tools of sidechains but no session', async () => {
      await write('p/s/subagents/side.jsonl', [
        line({
          sessionId: 'side',
          isSidechain: true,
          messageId: 'z',
          outputTokens: 30,
          tools: [{ id: 'tz', name: 'Read' }],
        }),
      ]);
      const data = await scanTranscripts(directory, () => {});
      expect(data.sessions).toEqual([]);
      expect(data.messages[0]?.outputTokens).toBe(30);
      expect(data.tools[0]?.name).toBe('Read');
    });
  });

  describe('sessions and progress', () => {
    it('takes session start and cwd from the earliest main line, whatever the order', async () => {
      await write('p/a.jsonl', [
        line({
          type: 'user',
          timestamp: '2026-02-01T12:00:00.000Z',
          cwd: '/late',
        }),
      ]);
      await write('p/b.jsonl', [
        line({
          type: 'user',
          timestamp: '2026-02-01T08:00:00.000Z',
          cwd: '/early',
        }),
      ]);
      const data = await scanTranscripts(directory, () => {});
      expect(data.sessions).toEqual([
        { id: 's1', startedAt: '2026-02-01T08:00:00.000Z', cwd: '/early' },
      ]);
    });

    it('takes the earliest cwd that exists when the earliest line has none', async () => {
      await write('p/a.jsonl', [
        line({ type: 'user', timestamp: '2026-02-01T08:00:00.000Z' }),
        line({
          type: 'user',
          timestamp: '2026-02-01T12:00:00.000Z',
          cwd: '/b',
        }),
        line({
          type: 'user',
          timestamp: '2026-02-01T10:00:00.000Z',
          cwd: '/c',
        }),
      ]);
      const data = await scanTranscripts(directory, () => {});
      expect(data.sessions).toEqual([
        { id: 's1', startedAt: '2026-02-01T08:00:00.000Z', cwd: '/c' },
      ]);
    });

    it('keeps progress within 0..1 when every file is empty', async () => {
      await write('p/a.jsonl', [], '');
      await write('p/b.jsonl', [], '');
      const seen: number[] = [];
      await scanTranscripts(directory, (value) => seen.push(value));
      expect(seen.every((value) => value >= 0 && value <= 1)).toBe(true);
      expect(seen.at(-1)).toBe(1);
    });

    it('reports monotonic progress ending at exactly 1', async () => {
      for (let index = 0; index < 20; index += 1) {
        await write(`p/f${index}.jsonl`, [line({ messageId: `m${index}` })]);
      }
      const seen: number[] = [];
      await scanTranscripts(directory, (fraction) => seen.push(fraction));
      expect(seen.at(-1)).toBe(1);
      expect(seen.filter((value) => value === 1)).toHaveLength(1);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
    });

    it('reports 1 when there is nothing to scan', async () => {
      const seen: number[] = [];
      await scanTranscripts(directory, (fraction) => seen.push(fraction));
      expect(seen).toEqual([1]);
    });
  });
});
