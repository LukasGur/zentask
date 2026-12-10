import {expect, type APIRequestContext, type Page} from '@playwright/test';

export const PASSWORD = 'correct-horse-battery';

/** Every test works with its own new user, so tests can run in parallel and in any order. */
export function uniqueUsername(): string {
  return `e2e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function passwordField(page: Page) {
  // Exact: the show-password button has "password" in its name too.
  return page.getByLabel('Password', {exact: true});
}

/** Registers a new user through the UI and waits for the task list. */
export async function registerUser(page: Page): Promise<string> {
  const username = uniqueUsername();

  await page.goto('/register');
  await page.getByLabel('Username').fill(username);
  await passwordField(page).fill(PASSWORD);
  await page.getByRole('button', {name: 'Register'}).click();
  await expect(page.getByRole('heading', {name: `Hello ${username}!`})).toBeVisible();

  return username;
}

export async function createTask(page: Page, name: string, description = '') {
  await page.getByRole('link', {name: 'Add task'}).click();
  await page.getByLabel('Task name').fill(name);
  await page.getByLabel('Description (Optional)').fill(description);
  await page.getByRole('button', {name: 'Create task'}).click();
  await expect(page.getByRole('link', {name, exact: true})).toBeVisible();
}

/** The "To-do" or "Completed" section of the list. */
export function section(page: Page, name: 'To-do' | 'Completed') {
  return page.getByRole('region', {name});
}

/** A CSRF token for direct API calls. The request context keeps the session cookie. */
export async function csrfToken(request: APIRequestContext): Promise<string> {
  const response = await request.get('/api/auth/csrf-token');

  return (await response.json()).csrfToken;
}

/** Registers a new user through the API only. */
export async function registerViaApi(request: APIRequestContext): Promise<string> {
  const username = uniqueUsername();
  const response = await request.post('/api/auth/register', {
    headers: {'X-CSRF-Token': await csrfToken(request)},
    data: {username, password: PASSWORD},
  });
  expect(response.status()).toBe(201);

  return username;
}

/** Logs an existing user in through the API only: a second browser of the same person. */
export async function loginViaApi(request: APIRequestContext, username: string): Promise<void> {
  const response = await request.post('/api/auth/login', {
    headers: {'X-CSRF-Token': await csrfToken(request)},
    data: {username, password: PASSWORD},
  });
  expect(response.status()).toBe(200);
}
