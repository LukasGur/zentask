import {validateCredentials, validateTodo} from './validation';

describe('validateCredentials', () => {
  it('requires both fields', () => {
    expect(validateCredentials({username: '  ', password: ''}, 'login')).toEqual({
      username: 'validation.required',
      password: 'validation.required',
    });
  });

  it('does not apply the register rules on login', () => {
    expect(validateCredentials({username: 'a b', password: 'x'}, 'login')).toEqual({});
  });

  it.each([
    ['ab', 'validation.usernameLength'],
    ['a'.repeat(33), 'validation.usernameLength'],
    ['anette black', 'validation.usernameFormat'],
    ['anette@home', 'validation.usernameFormat'],
  ])('rejects the username %p on register', (username, error) => {
    expect(validateCredentials({username, password: 'long-enough'}, 'register')).toEqual({
      username: error,
    });
  });

  it('rejects a short password on register', () => {
    expect(validateCredentials({username: 'anette', password: '1234567'}, 'register')).toEqual({
      password: 'validation.passwordLength',
    });
  });

  it('accepts valid register input', () => {
    expect(
      validateCredentials({username: 'Anette.B-1_x', password: '12345678'}, 'register')
    ).toEqual({});
  });
});

describe('validateTodo', () => {
  it('requires a title that is not only whitespace', () => {
    expect(validateTodo({title: ' \n '})).toEqual({title: 'validation.required'});
    expect(validateTodo({title: 'Buy milk'})).toEqual({});
  });
});
