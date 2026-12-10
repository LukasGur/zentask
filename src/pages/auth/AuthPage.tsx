import {useRef, useState, type FormEvent} from 'react';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {Link} from 'react-router';
import {useLoginMutation, useRegisterMutation} from '../../api/api';
import {getErrorMessageKey, getFieldErrors} from '../../api/errors';
import {Alert} from '../../components/Alert';
import {Button} from '../../components/Button';
import {PasswordField} from '../../components/PasswordField';
import {TextField} from '../../components/TextField';
import {validateCredentials} from '../../utils/validation';
import styles from './AuthPage.module.css';

type Mode = 'login' | 'register';
type FieldErrors = {username?: string; password?: string};

/**
 * The login page and the register page. They share the layout and the two
 * fields. They differ in texts, validation rules and the API call.
 *
 * There is no redirect after success here: the session query changes and
 * <GuestOnly> sends the logged-in user to the tasks.
 */
export function AuthPage({mode}: {mode: Mode}) {
  const {t} = useTranslation();
  const [login, loginState] = useLoginMutation();
  const [register, registerState] = useRegisterMutation();
  const [submit, {isLoading}] = mode === 'login' ? [login, loginState] : [register, registerState];

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const showFieldErrors = (errors: FieldErrors) => {
    setFieldErrors(errors);
    // Move focus to the first problem, so keyboard and screen reader users land on it.
    if (errors.username) {
      usernameRef.current?.focus();
    } else if (errors.password) {
      passwordRef.current?.focus();
    }
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const invalid = validateCredentials({username, password}, mode);
    if (invalid.username || invalid.password) {
      showFieldErrors({
        username: invalid.username && t(invalid.username),
        password: invalid.password && t(invalid.password),
      });
      return;
    }

    try {
      await submit({username: username.trim(), password}).unwrap();
    } catch (error) {
      const serverFieldErrors = getFieldErrors(error);

      if (serverFieldErrors.username || serverFieldErrors.password) {
        showFieldErrors(serverFieldErrors);
      } else {
        setFieldErrors({});
        setFormError(t(getErrorMessageKey(error)));
      }
    }
  };

  const otherMode = mode === 'login' ? 'register' : 'login';

  return (
    <>
      <Helmet>
        <title>{t(`auth.${mode}.pageTitle`)}</title>
      </Helmet>

      <h1 className={styles.title}>{t(`auth.${mode}.title`)}</h1>
      <p className={styles.intro}>{t(`auth.${mode}.intro`)}</p>

      <form onSubmit={onSubmit} noValidate>
        {formError && (
          <div className={styles.formError}>
            <Alert>{formError}</Alert>
          </div>
        )}
        <TextField
          ref={usernameRef}
          label={t('field.username')}
          required
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={32}
          value={username}
          error={fieldErrors.username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <PasswordField
          ref={passwordRef}
          label={t('field.password')}
          required
          name="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          maxLength={128}
          value={password}
          error={fieldErrors.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" block icon="forward" loading={isLoading}>
          {t(`auth.${mode}.submit`)}
        </Button>
      </form>

      <p className={styles.switch}>
        {t(`auth.${mode}.switchPrompt`)}{' '}
        <Link to={`/${otherMode}`}>{t(`auth.${mode}.switchLink`)}</Link>
      </p>
    </>
  );
}
