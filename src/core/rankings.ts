import { sep } from 'node:path';
import type { RankedItem, RankedModel } from '../shared/report.ts';
import { isClaudeModel, modelName } from './model-name.ts';
import type { TranscriptData } from './transcripts.ts';

const TOP = 5;
const AGENT_TOOLS = ['Agent', 'Task'];

function sortTop(items: RankedItem[], limit = TOP): RankedItem[] {
  return [...items]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

function rank(counts: Map<string, number>, limit = TOP): RankedItem[] {
  return sortTop(
    [...counts].map(([name, count]) => ({ name, count })),
    limit,
  );
}

function increment(counts: Map<string, number>, key: string, by = 1) {
  counts.set(key, (counts.get(key) ?? 0) + by);
}

/** All models by the tokens they wrote. */
export function summarizeModels(
  messages: TranscriptData['messages'],
): RankedModel[] {
  const tokens = new Map<string, number>();
  const claude = new Set<string>();
  for (const { model, outputTokens } of messages) {
    const name = modelName(model);
    increment(tokens, name, outputTokens);
    if (isClaudeModel(model)) {
      claude.add(name);
    }
  }
  return rank(tokens, tokens.size).map((item) => ({
    ...item,
    isClaude: claude.has(item.name),
  }));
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

function labels(roots: string[]): Map<string, string> {
  const parts = new Map(
    roots.map((root) => [root, root.split(sep).filter(Boolean)]),
  );
  const result = new Map<string, string>();
  const label = (root: string, depth: number) =>
    (parts.get(root) ?? []).slice(-depth).join('/');
  let pending = roots;
  for (let depth = 1; pending.length > 0; depth += 1) {
    const counts = new Map<string, number>();
    pending.forEach((root) => increment(counts, label(root, depth)));
    const exhausted = pending.every(
      (root) => depth >= (parts.get(root)?.length ?? 0),
    );
    pending = pending.filter((root) => {
      const unique = counts.get(label(root, depth)) === 1;
      if (unique || exhausted) {
        result.set(root, label(root, depth));
      }
      return !(unique || exhausted);
    });
  }
  return result;
}

/** Sessions per project root, top 5; colliding names gain parent segments. */
export function summarizeProjects(sessionsPerRoot: Map<string, number>): {
  projects: RankedItem[];
  projectCount: number;
} {
  const names = labels([...sessionsPerRoot.keys()]);
  const entries = [...sessionsPerRoot].map(([root, count]) => ({
    name: names.get(root) ?? root,
    count,
  }));
  return { projects: sortTop(entries), projectCount: sessionsPerRoot.size };
}
