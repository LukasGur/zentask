import {expect, test} from '@playwright/test';
import {PASSWORD, passwordField, registerUser, uniqueUsername} from './helpers';

test('an anonymous visitor is sent to the login page', async ({page}) => {
  await page.goto('/todos/ZEN00001');

  await expect(page).toHaveURL('/login');
  await expect(page.getByRole('heading', {name: 'It’s good to have you back!'})).toBeVisible();
});

test('register, log out and log in again', async ({page}) => {
  const username = await registerUser(page);
  await expect(page).toHaveURL('/');

  await page.getByRole('button', {name: 'Account menu'}).click();
  await page.getByRole('menuitem', {name: 'Log out'}).click();
  await expect(page).toHaveURL('/login');

  // The username is not case-sensitive.
  await page.getByLabel('Username').fill(username.toUpperCase());
  await passwordField(page).fill(PASSWORD);
  await page.getByRole('button', {name: 'Log in'}).click();

  await expect(page.getByRole('heading', {name: `Hello ${username}!`})).toBeVisible();
});

test('the session survives a page reload', async ({page}) => {
  const username = await registerUser(page);

  await page.reload();

  await expect(page.getByRole('heading', {name: `Hello ${username}!`})).toBeVisible();
});

test('a logged-in user does not see the login page', async ({page}) => {
  await registerUser(page);

  await page.goto('/login');

  await expect(page).toHaveURL('/');
});

test('an empty login form shows an error under each field and focuses the first one', async ({
  page,
}) => {
  await page.goto('/login');

  await page.getByRole('button', {name: 'Log in'}).click();

  await expect(page.getByText('The field is mandatory')).toHaveCount(2);
  await expect(page.getByLabel('Username')).toBeFocused();
  await expect(page.getByLabel('Username')).toHaveAttribute('aria-invalid', 'true');
});

test('a wrong password shows an error and keeps the user on the login page', async ({page}) => {
  const username = await registerUser(page);
  await page.getByRole('button', {name: 'Account menu'}).click();
  await page.getByRole('menuitem', {name: 'Log out'}).click();

  await page.getByLabel('Username').fill(username);
  await passwordField(page).fill('not-my-password');
  await page.getByRole('button', {name: 'Log in'}).click();

  await expect(
    page.getByRole('alert').filter({hasText: 'Wrong username or password.'})
  ).toBeVisible();
  await expect(page).toHaveURL('/login');
});

test('register explains what is wrong with the input', async ({page}) => {
  await page.goto('/register');

  await page.getByLabel('Username').fill('a b');
  await passwordField(page).fill('short');
  await page.getByRole('button', {name: 'Register'}).click();

  await expect(
    page.getByText('Use only letters, digits, dots, hyphens and underscores')
  ).toBeVisible();
  await expect(page.getByText('Use at least 8 characters')).toBeVisible();
});

test('a taken username is reported under the username field', async ({page, browser}) => {
  const username = await registerUser(page);

  const otherPage = await (await browser.newContext()).newPage();
  await otherPage.goto('/register');
  await otherPage.getByLabel('Username').fill(username);
  await passwordField(otherPage).fill(PASSWORD);
  await otherPage.getByRole('button', {name: 'Register'}).click();

  await expect(otherPage.getByLabel('Username')).toHaveAccessibleDescription(
    'This username is already taken.'
  );
});

test('the password can be shown and hidden', async ({page}) => {
  await page.goto('/login');
  await page.getByLabel('Username').fill(uniqueUsername());
  await passwordField(page).fill('secret');

  await page.getByRole('button', {name: 'Show password'}).click();
  await expect(passwordField(page)).toHaveAttribute('type', 'text');

  await page.getByRole('button', {name: 'Hide password'}).click();
  await expect(passwordField(page)).toHaveAttribute('type', 'password');
});
