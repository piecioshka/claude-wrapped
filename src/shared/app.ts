const REPOSITORY = 'piecioshka/claude-wrapped';

/** The one place that knows the name, the repository and the command. */
export const APP = {
  name: 'Claude Wrapped',
  repository: REPOSITORY,
  repositoryUrl: `https://github.com/${REPOSITORY}`,
  command: `npx github:${REPOSITORY}`,
} as const;
