import type {components} from './schema';

export type Problem = components['schemas']['Problem'];

/** Field name to message, for example `{title: 'Enter a task name.'}`. */
export type FieldErrors = Record<string, string>;

function isProblem(data: unknown): data is Problem {
  return typeof data === 'object' && data !== null && 'code' in data && 'status' in data;
}

/**
 * Reads the problem+json body of a failed request. Returns null when the
 * request did not reach the API (network error) or the body is something else.
 */
export function getProblem(error: unknown): Problem | null {
  if (typeof error !== 'object' || error === null || !('data' in error)) {
    return null;
  }

  return isProblem(error.data) ? error.data : null;
}

/** Validation messages of a 422 response, by field. The first message of a field wins. */
export function getFieldErrors(error: unknown): FieldErrors {
  const fieldErrors: FieldErrors = {};

  for (const violation of getProblem(error)?.violations ?? []) {
    fieldErrors[violation.field] ??= violation.message;
  }

  return fieldErrors;
}

const MESSAGE_KEYS: Partial<Record<Problem['code'], string>> = {
  invalid_credentials: 'error.invalidCredentials',
  too_many_attempts: 'error.tooManyAttempts',
  unauthenticated: 'error.unauthenticated',
  csrf_token_invalid: 'error.sessionChanged',
  not_found: 'error.notFound',
  validation_failed: 'error.validation',
};

/**
 * Translation key of the message to show for a failed request. Unknown
 * errors and network failures get a generic message. (Field messages of a 422
 * are the one server text the UI shows as it is, see getFieldErrors.)
 */
export function getErrorMessageKey(error: unknown): string {
  const problem = getProblem(error);

  if (problem === null) {
    return 'error.network';
  }

  return MESSAGE_KEYS[problem.code] ?? 'error.unexpected';
}

export function isNotFound(error: unknown): boolean {
  return getProblem(error)?.code === 'not_found';
}
