/**
 * CSRF token of the current session.
 *
 * The API accepts a POST, PATCH or DELETE only with this token in the
 * X-CSRF-Token header. The token lives in memory, never in localStorage, and
 * is fetched once per session.
 */
let pendingToken: Promise<string> | null = null;

async function fetchCsrfToken(): Promise<string> {
  const response = await fetch('/api/auth/csrf-token', {credentials: 'same-origin'});

  if (!response.ok) {
    throw new Error(`Could not get a CSRF token (HTTP ${response.status}).`);
  }

  const body: {csrfToken: string} = await response.json();

  return body.csrfToken;
}

/** Parallel callers share one request, so they cannot start two sessions. */
export function getCsrfToken(): Promise<string> {
  pendingToken ??= fetchCsrfToken().catch((error) => {
    pendingToken = null;
    throw error;
  });

  return pendingToken;
}

/**
 * Fetches the token now, without waiting for the first request that needs it.
 *
 * Called at the moment the app learns who is logged in, so the token and the
 * user on screen belong to the same session. If another tab logs somebody else
 * in later, this token is refused and the app notices (see baseQuery in
 * api.ts). A token fetched late would belong to the new user and the request
 * would silently change their data.
 */
export function prefetchCsrfToken(): void {
  getCsrfToken().catch(() => {
    // The request that needs the token tries again and reports the failure.
  });
}

/** The server issues a new token after login, register and logout. */
export function forgetCsrfToken(): void {
  pendingToken = null;
}
