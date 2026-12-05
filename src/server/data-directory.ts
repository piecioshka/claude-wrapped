import { homedir } from 'node:os';
import { join } from 'node:path';

/** `$CLAUDE_CONFIG_DIR`, falling back to `~/.claude`; empty counts as not set. */
export function dataDirectoryFor(
  env: NodeJS.ProcessEnv = process.env,
  home: string = homedir(),
): string {
  return env.CLAUDE_CONFIG_DIR || join(home, '.claude');
}
