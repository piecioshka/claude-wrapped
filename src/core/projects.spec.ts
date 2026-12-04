import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resolveProject } from './projects.ts';

describe('resolveProject', () => {
  let root = '';

  beforeEach(async () => {
    root = await realpath(await mkdtemp(join(tmpdir(), 'wrapped-proj-')));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('merges a subdirectory into its repository', async () => {
    const repo = join(root, 'repo');
    await mkdir(join(repo, '.git'), { recursive: true });
    await mkdir(join(repo, 'packages', 'a'), { recursive: true });
    expect(await resolveProject(join(repo, 'packages', 'a'))).toBe(repo);
    expect(await resolveProject(repo)).toBe(repo);
  });

  it('merges a git worktree into the main repository', async () => {
    const repo = join(root, 'repo');
    const worktree = join(root, 'elsewhere', 'feature');
    await mkdir(join(repo, '.git', 'worktrees', 'feature'), {
      recursive: true,
    });
    await mkdir(worktree, { recursive: true });
    await writeFile(
      join(worktree, '.git'),
      `gitdir: ${join(repo, '.git', 'worktrees', 'feature')}\n`,
    );
    expect(await resolveProject(worktree)).toBe(repo);
  });

  it('treats a git submodule as its own project', async () => {
    const parent = join(root, 'parent');
    const sub = join(parent, 'vendor', 'lib');
    await mkdir(join(parent, '.git', 'modules', 'lib'), { recursive: true });
    await mkdir(sub, { recursive: true });
    await writeFile(
      join(sub, '.git'),
      `gitdir: ${join(parent, '.git', 'modules', 'lib')}\n`,
    );
    expect(await resolveProject(sub)).toBe(sub);
  });

  it('maps a deleted Claude worktree to its owning project', async () => {
    const project = join(root, 'x');
    await mkdir(project);
    expect(
      await resolveProject(join(project, '.claude', 'worktrees', 'y')),
    ).toBe(project);
  });

  it('keeps a deleted plain directory as itself', async () => {
    const gone = join(root, 'gone', 'deep');
    expect(await resolveProject(gone)).toBe(gone);
  });

  it('returns null for the home and system temp directories', async () => {
    expect(await resolveProject(homedir())).toBeNull();
    expect(await resolveProject(tmpdir())).toBeNull();
    expect(await resolveProject('/tmp')).toBeNull();
  });
});
