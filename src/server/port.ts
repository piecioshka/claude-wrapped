/** Parses a PORT value; throws a readable error when it is not a valid port. */
export function parsePort(value: string): number {
  const port = /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(
      `PORT must be a whole number between 1 and 65535, got "${value}"`,
    );
  }
  return port;
}
