const MODEL_ID = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$/;

export function isClaudeModel(id: string): boolean {
  return MODEL_ID.test(id);
}

/** Display name of a model id: `claude-opus-4-5-20251101` -> `Opus 4.5`. */
export function modelName(id: string): string {
  const match = MODEL_ID.exec(id);
  const family = match?.[1];
  const major = match?.[2];
  if (family === undefined || major === undefined) {
    return id;
  }
  const minor = match?.[3];
  const version = minor === undefined ? major : `${major}.${minor}`;
  return `${family.charAt(0).toUpperCase()}${family.slice(1)} ${version}`;
}
