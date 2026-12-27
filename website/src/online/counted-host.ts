/**
 * Decides whether this page's visits and games count towards the shared
 * statistics.
 *
 * @module
 * @remarks
 * Only the real site counts. A development server - on this machine, or on
 * a phone in the same network reaching it by its local address - is somebody
 * building or testing the site, and its starts and play time would end up on
 * the "Beliebt" shelf as if real visitors had played.
 */

/** Host names that always mean this machine. */
const LOCAL_HOSTS: readonly string[] = [
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "[::1]",
  "::1",
];

/** Address prefixes of private networks (RFC 1918) and link-local ones. */
const PRIVATE_PREFIXES: readonly RegExp[] = [
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
];

/**
 * Whether a host name belongs to a development setup rather than the site.
 *
 * @param host - the page's host name, without port
 * @returns true for this machine, a private network address or a `.local`
 *   name
 */
export function isLocalHost(host: string): boolean {
  const name = host.toLowerCase();
  return (
    LOCAL_HOSTS.includes(name) ||
    name.endsWith(".localhost") ||
    name.endsWith(".local") ||
    PRIVATE_PREFIXES.some((prefix) => prefix.test(name))
  );
}

/**
 * Whether this page may count towards the shared statistics.
 *
 * @returns true in a browser on the real site; false on the server and on
 *   any development host
 */
export function countsUsage(): boolean {
  return (
    typeof window !== "undefined" && !isLocalHost(window.location.hostname)
  );
}
