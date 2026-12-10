import {expect, test} from '@playwright/test';
import {csrfToken, loginViaApi, registerViaApi} from './helpers';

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
  playwright,
  baseURL,
}) => {
  // PHP handles the requests of one session one after another (the session file is locked),
  // so a real race needs the same user logged in from several browsers. Five sessions send
  // five creates each, all at once.
  const sessionCount = 5;
  const createsPerSession = 5;
  const total = sessionCount * createsPerSession;

  const first = await playwright.request.newContext({baseURL});
  const username = await registerViaApi(first);
  const sessions = [first];
  for (let index = 1; index < sessionCount; index++) {
    const session = await playwright.request.newContext({baseURL});
    await loginViaApi(session, username);
    sessions.push(session);
  }
  const tokens = await Promise.all(sessions.map(csrfToken));

  const responses = await Promise.all(
    sessions.flatMap((session, sessionIndex) =>
      Array.from({length: createsPerSession}, (_, index) =>
        session.post('/api/todos', {
          headers: {'X-CSRF-Token': tokens[sessionIndex]},
          data: {title: `Parallel ${sessionIndex}.${index}`},
        })
      )
    )
  );

  expect(responses.map((response) => response.status())).toEqual(Array(total).fill(201));

  const keys = await Promise.all(responses.map(async (response) => (await response.json()).key));
  const expected = Array.from(
    {length: total},
    (_, index) => `ZEN${String(index + 1).padStart(5, '0')}`
  );
  expect([...keys].sort()).toEqual(expected);

  await Promise.all(sessions.map((session) => session.dispose()));
});
