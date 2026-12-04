import { createReadStream } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

export interface SessionStart {
  id: string;
  startedAt: string;
  cwd: string | null;
}

export interface TranscriptData {
  sessions: SessionStart[];
  messages: { timestamp: string; model: string; outputTokens: number }[];
  tools: { timestamp: string; name: string; skill: string | null }[];
}

interface TranscriptFile {
  path: string;
  size: number;
}

interface Accumulator {
  sessions: Map<string, SessionStart>;
  messages: Map<string, TranscriptData['messages'][number]>;
  tools: Map<string, TranscriptData['tools'][number]>;
  cwdTimes: Map<string, string>;
  anonymous: number;
}

type Json = Record<string, unknown>;

const CONCURRENCY = 8;
const SYNTHETIC_MODEL = '<synthetic>';
const RELEVANT_LINE = /"type":\s?"(?:user|assistant)"/;

function isRecord(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

async function listFiles(directory: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return [];
  }
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        return listFiles(path);
      }
      return entry.name.endsWith('.jsonl') ? [path] : [];
    }),
  );
  return nested.flat();
}

async function sized(paths: string[]): Promise<TranscriptFile[]> {
  const files = await Promise.all(
    paths.map(async (path) => {
      try {
        return { path, size: (await stat(path)).size };
      } catch {
        return null;
      }
    }),
  );
  return files.filter((file) => file !== null);
}

function pickCwd(
  accumulator: Accumulator,
  id: string,
  line: Json,
  timestamp: string,
  known: SessionStart | undefined,
): string | null {
  const cwd = text(line.cwd);
  const seenAt = accumulator.cwdTimes.get(id);
  if (cwd !== null && (seenAt === undefined || seenAt > timestamp)) {
    accumulator.cwdTimes.set(id, timestamp);
    return cwd;
  }
  return known?.cwd ?? null;
}

function recordSession(
  accumulator: Accumulator,
  line: Json,
  timestamp: string,
) {
  const id = text(line.sessionId);
  if (id === null || line.isSidechain === true) {
    return;
  }
  const known = accumulator.sessions.get(id);
  accumulator.sessions.set(id, {
    id,
    startedAt:
      known !== undefined && known.startedAt <= timestamp
        ? known.startedAt
        : timestamp,
    cwd: pickCwd(accumulator, id, line, timestamp, known),
  });
}

function toolUse(
  block: unknown,
): { id: string; name: string; skill: string | null } | null {
  if (!isRecord(block) || block.type !== 'tool_use') {
    return null;
  }
  const id = text(block.id);
  const name = text(block.name);
  if (id === null || name === null) {
    return null;
  }
  const skill =
    name === 'Skill' && isRecord(block.input) ? text(block.input.skill) : null;
  return { id, name, skill };
}

function recordTools(
  accumulator: Accumulator,
  content: unknown,
  timestamp: string,
) {
  for (const block of Array.isArray(content) ? content : []) {
    const use = toolUse(block);
    const known = use === null ? undefined : accumulator.tools.get(use.id);
    if (use !== null && (known === undefined || known.timestamp > timestamp)) {
      accumulator.tools.set(use.id, {
        timestamp,
        name: use.name,
        skill: use.skill,
      });
    }
  }
}

function recordMessage(
  accumulator: Accumulator,
  message: Json,
  timestamp: string,
) {
  const model = text(message.model);
  const usage = isRecord(message.usage) ? message.usage : {};
  const tokens = usage.output_tokens;
  if (
    model === null ||
    model === SYNTHETIC_MODEL ||
    typeof tokens !== 'number'
  ) {
    return;
  }
  accumulator.anonymous += 1;
  const key = text(message.id) ?? `anonymous:${accumulator.anonymous}`;
  const known = accumulator.messages.get(key);
  accumulator.messages.set(key, {
    timestamp:
      known !== undefined && known.timestamp < timestamp
        ? known.timestamp
        : timestamp,
    model,
    outputTokens: Math.max(known?.outputTokens ?? 0, tokens),
  });
}

function recordLine(accumulator: Accumulator, line: Json) {
  const timestamp = text(line.timestamp);
  if (timestamp === null || Number.isNaN(Date.parse(timestamp))) {
    return;
  }
  recordSession(accumulator, line, timestamp);
  if (line.type === 'assistant' && isRecord(line.message)) {
    recordMessage(accumulator, line.message, timestamp);
    recordTools(accumulator, line.message.content, timestamp);
  }
}

function handleLine(accumulator: Accumulator, raw: string) {
  if (!RELEVANT_LINE.test(raw)) {
    return;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      isRecord(parsed) &&
      (parsed.type === 'user' || parsed.type === 'assistant')
    ) {
      recordLine(accumulator, parsed);
    }
  } catch {
    // A line being written right now is truncated; skip it.
  }
}

async function readFileLines(
  file: TranscriptFile,
  accumulator: Accumulator,
  advance: (bytes: number) => void,
) {
  const stream = createReadStream(file.path, { encoding: 'utf8' });
  let counted = 0;
  const report = () => {
    advance(stream.bytesRead - counted);
    counted = stream.bytesRead;
  };
  try {
    const lines = createInterface({ input: stream, crlfDelay: Infinity });
    for await (const raw of lines) {
      handleLine(accumulator, raw);
      report();
    }
  } catch {
    // The file vanished or became unreadable mid-scan; keep what was read.
  }
  advance(file.size - counted);
}

/**
 * Scans `<directory>/projects/**\/*.jsonl` (directory is the Claude Code data
 * directory) and returns deduplicated sessions, messages and tool calls.
 */
export async function scanTranscripts(
  directory: string,
  onProgress: (fraction: number) => void,
): Promise<TranscriptData> {
  const files = await sized(await listFiles(join(directory, 'projects')));
  const total = files.reduce((sum, file) => sum + file.size, 0);
  const accumulator: Accumulator = {
    sessions: new Map(),
    messages: new Map(),
    tools: new Map(),
    cwdTimes: new Map(),
    anonymous: 0,
  };
  let done = 0;
  let next = 0;
  const advance = (bytes: number) => {
    done += bytes;
    onProgress(total === 0 ? 0 : Math.min(done / total, 0.999));
  };
  const worker = async () => {
    while (next < files.length) {
      const file = files[next];
      next += 1;
      if (file !== undefined) {
        await readFileLines(file, accumulator, advance);
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  onProgress(1);
  return {
    sessions: [...accumulator.sessions.values()],
    messages: [...accumulator.messages.values()],
    tools: [...accumulator.tools.values()],
  };
}
