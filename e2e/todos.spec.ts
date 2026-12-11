import {expect, test} from '@playwright/test';
import {createTask, registerUser, section} from './helpers';

test('a new user sees the empty state', async ({page}) => {
  await registerUser(page);

  await expect(page.getByText('You are amazing!')).toBeVisible();
  await expect(page.getByText('There is no more task to do.')).toBeVisible();
});

test('created tasks get sequential keys and appear in the to-do section', async ({page}) => {
  await registerUser(page);

  await createTask(page, 'Meeting with the contributors', 'Bring the agenda.');
  await createTask(page, 'Lunch with Eddie');

  const todo = section(page, 'To-do');
  await expect(todo.getByRole('listitem')).toHaveCount(2);
  await expect(todo.getByRole('listitem').nth(0)).toContainText('ZEN00001');
  await expect(todo.getByRole('listitem').nth(0)).toContainText('Bring the agenda.');
  await expect(todo.getByRole('listitem').nth(1)).toContainText('ZEN00002');
});

test('a task needs a name', async ({page}) => {
  await registerUser(page);
  await page.getByRole('link', {name: 'Add task'}).click();

  await page.getByLabel('Task name').fill('   ');
  await page.getByRole('button', {name: 'Create task'}).click();

  await expect(page.getByLabel('Task name')).toHaveAccessibleDescription('The field is mandatory');
  await expect(page.getByLabel('Task name')).toBeFocused();
  await expect(page).toHaveURL('/todos/new');
});

test('complete with the checkbox, reopen from the quick actions menu', async ({page}) => {
  await registerUser(page);
  await createTask(page, 'Write the report');

  await page.getByRole('checkbox', {name: 'Mark Write the report as completed'}).click();
  await expect(
    section(page, 'Completed').getByRole('link', {name: 'Write the report'})
  ).toBeVisible();
  await expect(page.getByText('You are amazing!')).toBeVisible();
  // The row moved to the other section. Its checkbox keeps the keyboard focus.
  await expect(
    page.getByRole('checkbox', {name: 'Mark Write the report as incomplete'})
  ).toBeFocused();

  await page.getByRole('button', {name: 'Actions for Write the report'}).click();
  await page.getByRole('menuitem', {name: 'Mark as incomplete'}).click();
  await expect(section(page, 'To-do').getByRole('link', {name: 'Write the report'})).toBeVisible();

  // The state is on the server, not only in the browser.
  await page.reload();
  await expect(section(page, 'To-do').getByRole('link', {name: 'Write the report'})).toBeVisible();
});

test('the quick actions menu works with the keyboard', async ({page}) => {
  await registerUser(page);
  await createTask(page, 'Keyboard task');

  await page.getByRole('button', {name: 'Actions for Keyboard task'}).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', {name: 'Complete'})).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(section(page, 'Completed').getByRole('link', {name: 'Keyboard task'})).toBeVisible();
});

test('the detail page shows the whole task and its actions', async ({page}) => {
  await registerUser(page);
  const longDescription = `First line.\n\n${'A long description. '.repeat(30)}`;
  await createTask(page, 'Read me', longDescription);

  await page.getByRole('link', {name: 'Read me'}).click();

  await expect(page).toHaveURL('/todos/ZEN00001');
  await expect(page.getByRole('heading', {name: 'Read me'})).toBeVisible();
  await expect(page.getByText('ZEN00001')).toBeVisible();
  await expect(page.getByText(longDescription.trim())).toBeVisible();

  await page.getByRole('button', {name: 'Mark as completed'}).click();
  await expect(page.getByRole('button', {name: 'Mark as incomplete'})).toBeVisible();

  await page.getByRole('link', {name: 'Back to tasks'}).click();
  await expect(section(page, 'Completed').getByRole('link', {name: 'Read me'})).toBeVisible();
});

test('edit a task from its detail', async ({page}) => {
  await registerUser(page);
  await createTask(page, 'Old name', 'Old description');
  await page.getByRole('link', {name: 'Old name'}).click();

  await page.getByRole('link', {name: 'Edit'}).click();
  await expect(page.getByLabel('Task name')).toHaveValue('Old name');
  await page.getByLabel('Task name').fill('New name');
  await page.getByLabel('Description (Optional)').fill('');
  await page.getByRole('button', {name: 'Save changes'}).click();

  // Saving returns to the task, where the result is visible.
  await expect(page).toHaveURL('/todos/ZEN00001');
  await expect(page.getByRole('heading', {name: 'New name'})).toBeVisible();
  await expect(page.getByText('No description.')).toBeVisible();

  await page.getByRole('link', {name: 'Back to tasks'}).click();
  await expect(page.getByRole('link', {name: 'New name'})).toBeVisible();
  await expect(page.getByText('Old description')).toHaveCount(0);
});

test('discarding an edit changes nothing', async ({page}) => {
  await registerUser(page);
  await createTask(page, 'Stay the same');

  await page.getByRole('button', {name: 'Actions for Stay the same'}).click();
  await page.getByRole('menuitem', {name: 'Edit'}).click();
  await page.getByLabel('Task name').fill('Changed my mind');
  await page.getByRole('link', {name: 'Discard changes'}).click();

  await expect(page).toHaveURL('/todos/ZEN00001');
  await expect(page.getByRole('heading', {name: 'Stay the same'})).toBeVisible();

  // The back arrow of the edit form leads to the task too, not to the list.
  await page.getByRole('link', {name: 'Edit'}).click();
  await page.getByRole('link', {name: 'Back to the task'}).click();
  await expect(page).toHaveURL('/todos/ZEN00001');
});

test('delete asks first, and a deleted key is never used again', async ({page}) => {
  await registerUser(page);
  await createTask(page, 'First');
  await createTask(page, 'Second');

  await page.getByRole('button', {name: 'Actions for Second'}).click();
  await page.getByRole('menuitem', {name: 'Delete'}).click();
  const dialog = page.getByRole('dialog', {name: 'Delete this task?'});
  await expect(dialog).toContainText('Second');

  await dialog.getByRole('button', {name: 'Keep task'}).click();
  await expect(page.getByRole('link', {name: 'Second'})).toBeVisible();
  await expect(page.getByRole('button', {name: 'Actions for Second'})).toBeFocused();

  await page.getByRole('button', {name: 'Actions for Second'}).click();
  await page.getByRole('menuitem', {name: 'Delete'}).click();
  await dialog.getByRole('button', {name: 'Delete task'}).click();
  await expect(page.getByRole('link', {name: 'Second'})).toHaveCount(0);
  // The focused menu button left with the row. Keyboard focus must not fall back to the top of the page.
  await expect(page.getByRole('heading', {level: 1})).toBeFocused();

  await createTask(page, 'Third');
  await expect(section(page, 'To-do').getByRole('listitem').last()).toContainText('ZEN00003');
});

test('delete from the detail returns to the list', async ({page}) => {
  await registerUser(page);
  await createTask(page, 'Short-lived');
  await page.getByRole('link', {name: 'Short-lived'}).click();

  await page.getByRole('button', {name: 'Delete'}).click();
  await page.getByRole('button', {name: 'Delete task'}).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByRole('link', {name: 'Short-lived'})).toHaveCount(0);
  await expect(page.getByRole('main')).toBeFocused();
});

test('a user never sees the tasks of another user', async ({page, browser}) => {
  await registerUser(page);
  await createTask(page, 'Private task');

  const otherPage = await (await browser.newContext()).newPage();
  await registerUser(otherPage);

  await expect(otherPage.getByText('Private task')).toHaveCount(0);

  // The other user has no ZEN00001. The key of the first user must not open for them.
  await otherPage.goto('/todos/ZEN00001');
  await expect(otherPage.getByRole('heading', {name: 'Task not found'})).toBeVisible();
});

test('a failed request is shown to the user and can be retried', async ({page}) => {
  await registerUser(page);
  await createTask(page, 'Still here');

  await page.route('**/api/todos', (route) =>
    route.fulfill({
      status: 500,
      contentType: 'application/problem+json',
      body: JSON.stringify({
        type: 'about:blank',
        title: 'Internal Server Error',
        status: 500,
        code: 'internal_error',
        detail: 'An unexpected error occurred.',
      }),
    })
  );
  await page.reload();

  await expect(
    page.getByRole('alert').filter({hasText: 'Your tasks could not be loaded.'})
  ).toBeVisible();

  await page.unroute('**/api/todos');
  await page.getByRole('button', {name: 'Try again'}).click();

  await expect(page.getByRole('link', {name: 'Still here'})).toBeVisible();
});

test('a failed action is undone and reported', async ({page}) => {
  await registerUser(page);
  await createTask(page, 'Cannot complete');

  await page.route('**/api/todos/ZEN00001', (route) => route.abort());
  await page.getByRole('checkbox', {name: 'Mark Cannot complete as completed'}).click();

  await expect(
    page.getByRole('alert').filter({hasText: 'We could not reach the server.'})
  ).toBeVisible();
  await expect(section(page, 'To-do').getByRole('link', {name: 'Cannot complete'})).toBeVisible();
  // The row went to "Completed" and back. The keyboard user is still on its checkbox.
  await expect(
    page.getByRole('checkbox', {name: 'Mark Cannot complete as completed'})
  ).toBeFocused();
});
