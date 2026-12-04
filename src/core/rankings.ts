import { dirname, basename } from 'node:path';
import type { RankedItem } from '../shared/report.ts';
import type { TranscriptData } from './transcripts.ts';

const TOP = 5;
const AGENT_TOOLS = ['Agent', 'Task'];

export function rank(counts: Map<string, number>, limit = TOP): RankedItem[] {
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

function increment(counts: Map<string, number>, key: string, by = 1) {
  counts.set(key, (counts.get(key) ?? 0) + by);
}

function toolLabel(name: string): string {
  const match = /^mcp__(.+?)__(.+)$/.exec(name);
  return match === null ? name : `${match[1]}: ${match[2]}`;
}

export interface ToolSummary {
  tools: RankedItem[];
  skills: RankedItem[];
  agents: number;
}

export function summarizeTools(calls: TranscriptData['tools']): ToolSummary {
  const tools = new Map<string, number>();
  const skills = new Map<string, number>();
  let agents = 0;
  for (const call of calls) {
    if (call.name !== 'Skill') {
      agents += AGENT_TOOLS.includes(call.name) ? 1 : 0;
      increment(tools, toolLabel(call.name));
    } else if (call.skill !== null) {
      increment(skills, call.skill);
    }
  }
  return { tools: rank(tools), skills: rank(skills), agents };
}

function shortName(root: string, withParent: boolean): string {
  return withParent
    ? `${basename(dirname(root))}/${basename(root)}`
    : basename(root);
}

/** Sessions per project root, top 5; equal folder names get `parent/name`. */
export function summarizeProjects(sessionsPerRoot: Map<string, number>): {
  projects: RankedItem[];
  projectCount: number;
} {
  const byName = new Map<string, number>();
  for (const root of sessionsPerRoot.keys()) {
    increment(byName, basename(root));
  }
  const named = new Map<string, number>();
  for (const [root, count] of sessionsPerRoot) {
    const ambiguous = (byName.get(basename(root)) ?? 0) > 1;
    increment(named, shortName(root, ambiguous), count);
  }
  return { projects: rank(named), projectCount: sessionsPerRoot.size };
}
