import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join, win32 } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createProjectResolver,
  mainRepository,
  resolveProject,
} from './projects.ts';

describe('resolveProject', () => {
  let root = '';

  beforeEach(async () => {
    root = await realpath(await mkdtemp(join(tmpdir(), 'wrapped-proj-')));
  });

  // Fixtures live in a real temp directory, so the resolver gets fake roots.
  const resolve = (cwd: string) =>
    createProjectResolver({
      home: join(root, 'home'),
      tempRoots: [join(root, 'system-temp')],
    })(cwd);

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('merges a subdirectory into its repository', async () => {
    const repo = join(root, 'repo');
    await mkdir(join(repo, '.git'), { recursive: true });
    await mkdir(join(repo, 'packages', 'a'), { recursive: true });
    expect(await resolve(join(repo, 'packages', 'a'))).toBe(repo);
    expect(await resolve(repo)).toBe(repo);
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
    expect(await resolve(worktree)).toBe(repo);
  });

  it('merges a worktree that git linked with a relative path', async () => {
    const repo = join(root, 'repo');
    const worktree = join(root, 'feature');
    await mkdir(join(repo, '.git', 'worktrees', 'feature'), {
      recursive: true,
    });
    await mkdir(worktree);
    await writeFile(
      join(worktree, '.git'),
      'gitdir: ../repo/.git/worktrees/feature\n',
    );
    expect(await resolve(worktree)).toBe(repo);
  });

  it('finds the main repository in the forward slashes git writes on Windows', () => {
    const find = (gitdir: string) =>
      mainRepository('C:\\work\\feature', gitdir, win32);
    expect(find('C:/work/repo/.git/worktrees/feature')).toBe('C:\\work\\repo');
    expect(find('C:/work/repo/.git/modules/lib')).toBeNull();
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
    expect(await resolve(sub)).toBe(sub);
  });

  it('maps a deleted Claude worktree to its owning project', async () => {
    const project = join(root, 'x');
    await mkdir(project);
    expect(await resolve(join(project, '.claude', 'worktrees', 'y'))).toBe(
      project,
    );
  });

  it('keeps a deleted plain directory as itself', async () => {
    const gone = join(root, 'gone', 'deep');
    expect(await resolve(gone)).toBe(gone);
  });

  it('maps a deleted directory inside a repository to that repository', async () => {
    const repo = join(root, 'repo');
    await mkdir(join(repo, '.git'), { recursive: true });
    expect(await resolve(join(repo, 'gone', 'deep'))).toBe(repo);
  });

  it('returns null for the home and system temp directories', async () => {
    expect(await resolveProject(homedir())).toBeNull();
    expect(await resolveProject(tmpdir())).toBeNull();
    expect(await resolveProject('/tmp')).toBeNull();
    expect(
      await resolveProject(join(tmpdir(), 'anything', 'inside')),
    ).toBeNull();
  });

  describe('with injected roots', () => {
    const home = () => join(root, 'home');
    const system = () => join(root, 'private', 'var', 'folders');
    const resolver = () =>
      createProjectResolver({ home: home(), tempRoots: [system()] });

    it('returns null for a deleted worktree owned by the home directory', async () => {
      await mkdir(home(), { recursive: true });
      expect(
        await resolver()(join(home(), '.claude', 'worktrees', 'y')),
      ).toBeNull();
    });

    it('returns null for anything inside a temp root', async () => {
      const inside = join(system(), 'abc', 'repo');
      await mkdir(join(inside, '.git'), { recursive: true });
      expect(await resolver()(inside)).toBeNull();
      expect(await resolver()(join(inside, 'sub'))).toBeNull();
    });

    it('treats /var and /private/var as the same place', async () => {
      const lookup = createProjectResolver({
        home: home(),
        tempRoots: ['/var/folders'],
      });
      expect(await lookup('/private/var/folders/xy/T/work')).toBeNull();
    });

    it('still resolves projects inside the home directory', async () => {
      const project = join(home(), 'code', 'app');
      await mkdir(join(project, '.git'), { recursive: true });
      expect(await resolver()(join(project, 'src'))).toBe(project);
    });
  });
});
