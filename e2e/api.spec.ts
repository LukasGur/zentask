import {expect, test} from '@playwright/test';
import {csrfToken, registerViaApi} from './helpers';

/**
 * Checks against the running server that unit tests cannot make: real cookie
 * flags and real parallel requests.
 */

test('the session cookie is HttpOnly and SameSite=Lax', async ({request}) => {
  await registerViaApi(request);

  const {cookies} = await request.storageState();
  const session = cookies.find((cookie) => cookie.name === 'zentask_session');

  expect(session).toBeDefined();
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe('Lax');
});

test('a state-changing request without the CSRF token is refused', async ({request}) => {
  await registerViaApi(request);

  const response = await request.post('/api/todos', {data: {title: 'Forged'}});

  expect(response.status()).toBe(403);
  expect((await response.json()).code).toBe('csrf_token_invalid');
});

test('parallel creates of one user never produce a duplicate or a gap in the keys', async ({
  request,
}) => {
  await registerViaApi(request);
  const token = await csrfToken(request);
  const count = 25;

  const responses = await Promise.all(
    Array.from({length: count}, (_, index) =>
      request.post('/api/todos', {
        headers: {'X-CSRF-Token': token},
        data: {title: `Parallel ${index}`},
      })
    )
  );

  expect(responses.map((response) => response.status())).toEqual(Array(count).fill(201));

  const keys = await Promise.all(responses.map(async (response) => (await response.json()).key));
  const expected = Array.from(
    {length: count},
    (_, index) => `ZEN${String(index + 1).padStart(5, '0')}`
  );
  expect([...keys].sort()).toEqual(expected);
});
