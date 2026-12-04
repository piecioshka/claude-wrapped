import { readFile, stat } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';

const CLAUDE_WORKTREES = `${sep}.claude${sep}worktrees${sep}`;
const cache = new Map<string, Promise<string | null>>();

function excludedDirectories(): Set<string> {
  return new Set(
    [homedir(), tmpdir(), '/tmp', '/private/tmp'].map((p) => resolve(p)),
  );
}

async function kindOf(path: string): Promise<'file' | 'directory' | null> {
  try {
    const info = await stat(path);
    return info.isDirectory() ? 'directory' : 'file';
  } catch {
    return null;
  }
}

/** Main repository root for a linked worktree, else the directory itself. */
async function rootFromGitFile(directory: string): Promise<string> {
  try {
    const text = await readFile(join(directory, '.git'), 'utf8');
    const gitdir = /^gitdir:\s*(.+)$/m.exec(text)?.[1]?.trim();
    const marker = `${sep}.git${sep}worktrees${sep}`;
    const index = gitdir === undefined ? -1 : gitdir.indexOf(marker);
    return gitdir !== undefined && index >= 0
      ? gitdir.slice(0, index)
      : directory;
  } catch {
    return directory;
  }
}

/** Walks up from an existing directory to the first one holding `.git`. */
async function findGitRoot(
  start: string,
  stop: Set<string>,
): Promise<string | null> {
  let current = start;
  while (!stop.has(current)) {
    const kind = await kindOf(join(current, '.git'));
    if (kind === 'directory') {
      return current;
    }
    if (kind === 'file') {
      return rootFromGitFile(current);
    }
    const parent = dirname(current);
    if (parent === current) {
      return null;
    }
    current = parent;
  }
  return null;
}

async function nearestExisting(path: string): Promise<string | null> {
  let current = path;
  while ((await kindOf(current)) !== 'directory') {
    const parent = dirname(current);
    if (parent === current) {
      return null;
    }
    current = parent;
  }
  return current;
}

async function compute(cwd: string): Promise<string | null> {
  const stop = excludedDirectories();
  const directory = resolve(cwd);
  if (stop.has(directory)) {
    return null;
  }
  const marker = directory.indexOf(CLAUDE_WORKTREES);
  if (marker > 0 && (await kindOf(directory)) === null) {
    return directory.slice(0, marker);
  }
  const existing = await nearestExisting(directory);
  const root = existing === null ? null : await findGitRoot(existing, stop);
  return root ?? directory;
}

/** Absolute project root for a session's working directory, null when not a project. */
export function resolveProject(cwd: string): Promise<string | null> {
  const cached = cache.get(cwd);
  if (cached !== undefined) {
    return cached;
  }
  const result = compute(cwd);
  cache.set(cwd, result);
  return result;
}
