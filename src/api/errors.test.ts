import {getErrorMessageKey, getFieldErrors, getProblem, isNotFound} from './errors';

const problem = (
  code: string,
  status: number,
  violations?: Array<{field: string; message: string}>
) => ({
  status,
  data: {type: 'about:blank', title: 'Error', status, code, detail: 'Detail', violations},
});

describe('getProblem', () => {
  it('reads the problem body of a failed request', () => {
    expect(getProblem(problem('not_found', 404))?.code).toBe('not_found');
  });

  it.each([
    ['a network error', {status: 'FETCH_ERROR', error: 'TypeError: Failed to fetch'}],
    ['an HTML error page', {status: 502, data: '<html>Bad Gateway</html>'}],
    ['nothing', undefined],
  ])('returns null for %s', (_name, error) => {
    expect(getProblem(error)).toBeNull();
  });
});

describe('getFieldErrors', () => {
  it('maps violations to fields and keeps the first message of a field', () => {
    const error = problem('validation_failed', 422, [
      {field: 'title', message: 'Enter a task name.'},
      {field: 'title', message: 'Second message.'},
      {field: 'description', message: 'Use at most 5000 characters.'},
    ]);

    expect(getFieldErrors(error)).toEqual({
      title: 'Enter a task name.',
      description: 'Use at most 5000 characters.',
    });
  });

  it('returns an empty object when there are no violations', () => {
    expect(getFieldErrors(problem('not_found', 404))).toEqual({});
    expect(getFieldErrors({status: 'FETCH_ERROR', error: 'offline'})).toEqual({});
  });
});

describe('getErrorMessageKey', () => {
  it.each([
    [problem('invalid_credentials', 401), 'error.invalidCredentials'],
    [problem('too_many_attempts', 429), 'error.tooManyAttempts'],
    [problem('not_found', 404), 'error.notFound'],
    [problem('internal_error', 500), 'error.unexpected'],
    [{status: 'FETCH_ERROR', error: 'offline'}, 'error.network'],
  ])('picks the message for %j', (error, key) => {
    expect(getErrorMessageKey(error)).toBe(key);
  });
});

describe('isNotFound', () => {
  it('is true only for a not_found problem', () => {
    expect(isNotFound(problem('not_found', 404))).toBe(true);
    expect(isNotFound(problem('internal_error', 500))).toBe(false);
  });
});
