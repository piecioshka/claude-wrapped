import { readFile, stat } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve, sep, type win32 } from 'node:path';

const CLAUDE_WORKTREES = `${sep}.claude${sep}worktrees${sep}`;

export interface ProjectRoots {
  /** Directory that is never a project itself (its subdirectories are). */
  home: string;
  /** Directories whose whole subtree is never a project. */
  tempRoots: string[];
}

/** `/private/var` and `/var` (also tmp, etc) are one place on macOS. */
function canonical(path: string): string {
  return resolve(path).replace(/^\/private(?=\/(?:var|tmp|etc)(?:\/|$))/, '');
}

function isInside(path: string, root: string): boolean {
  return path === root || path.startsWith(root + sep);
}

function defaultRoots(): ProjectRoots {
  return {
    home: homedir(),
    tempRoots: [tmpdir(), '/tmp', '/var/tmp', '/var/folders'],
  };
}

async function kindOf(path: string): Promise<'file' | 'directory' | null> {
  try {
    const info = await stat(path);
    return info.isDirectory() ? 'directory' : 'file';
  } catch {
    return null;
  }
}

/**
 * The repository that a worktree belongs to, null for any other git directory.
 * Git writes forward slashes on Windows too, hence `resolve`.
 */
export function mainRepository(
  directory: string,
  gitdir: string,
  paths: Pick<typeof win32, 'resolve' | 'sep'> = { resolve, sep },
): string | null {
  const target = paths.resolve(directory, gitdir);
  const index = target.indexOf(['', '.git', 'worktrees', ''].join(paths.sep));
  return index >= 0 ? target.slice(0, index) : null;
}

/** Main repository root for a linked worktree, else the directory itself. */
async function rootFromGitFile(directory: string): Promise<string> {
  try {
    const text = await readFile(join(directory, '.git'), 'utf8');
    const gitdir = /^gitdir:\s*(.+)$/m.exec(text)?.[1]?.trim();
    const main =
      gitdir === undefined ? null : mainRepository(directory, gitdir);
    return main ?? directory;
  } catch {
    return directory;
  }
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

type Excluded = (path: string) => boolean;

/** Walks up from an existing directory to the first one holding `.git`. */
async function findGitRoot(
  start: string,
  excluded: Excluded,
): Promise<string | null> {
  let current = start;
  while (!excluded(current)) {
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

async function locate(directory: string, excluded: Excluded): Promise<string> {
  const marker = directory.indexOf(CLAUDE_WORKTREES);
  if (marker > 0 && (await kindOf(directory)) === null) {
    return directory.slice(0, marker);
  }
  const existing = await nearestExisting(directory);
  const root = existing === null ? null : await findGitRoot(existing, excluded);
  return root ?? directory;
}

/**
 * Builds a resolver from a working directory to its absolute project root.
 * Lookups are cached per directory.
 */
export function createProjectResolver(
  roots: ProjectRoots,
): (cwd: string) => Promise<string | null> {
  const home = canonical(roots.home);
  const temps = roots.tempRoots.map(canonical);
  const cache = new Map<string, Promise<string | null>>();
  const excluded: Excluded = (path) => {
    const candidate = canonical(path);
    return (
      candidate === home || temps.some((root) => isInside(candidate, root))
    );
  };
  const compute = async (cwd: string): Promise<string | null> => {
    const directory = resolve(cwd);
    const project = excluded(directory)
      ? null
      : await locate(directory, excluded);
    return project === null || excluded(project) ? null : project;
  };
  return (cwd) => {
    const cached = cache.get(cwd) ?? compute(cwd);
    cache.set(cwd, cached);
    return cached;
  };
}

/** Absolute project root for a working directory, null when it is not a project. */
export const resolveProject = createProjectResolver(defaultRoots());
