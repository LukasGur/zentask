/** Field name to translation key of its error, for example `{title: 'validation.required'}`. */
export type ValidationErrors<Field extends string> = Partial<Record<Field, string>>;

const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;

/**
 * Checks the login or register form before it is sent.
 *
 * Login only checks that both fields are filled: telling a user "your
 * password is too short" on login would leak the rules for nothing. Register
 * mirrors the rules of the API (backend/src/Dto/RegisterRequest.php), so the
 * user sees most mistakes without a round trip. The API still validates.
 */
export function validateCredentials(
  values: {username: string; password: string},
  mode: 'login' | 'register'
): ValidationErrors<'username' | 'password'> {
  const errors: ValidationErrors<'username' | 'password'> = {};
  const username = values.username.trim();

  if (username === '') {
    errors.username = 'validation.required';
  } else if (mode === 'register' && (username.length < 3 || username.length > 32)) {
    errors.username = 'validation.usernameLength';
  } else if (mode === 'register' && !USERNAME_PATTERN.test(username)) {
    errors.username = 'validation.usernameFormat';
  }

  if (values.password === '') {
    errors.password = 'validation.required';
  } else if (mode === 'register' && values.password.length < 8) {
    errors.password = 'validation.passwordLength';
  }

  return errors;
}

/** A task needs a name that is not only whitespace. */
export function validateTodo(values: {title: string}): ValidationErrors<'title'> {
  return values.title.trim() === '' ? {title: 'validation.required'} : {};
}
