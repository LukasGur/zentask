import {useState, type FormEvent} from 'react';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {Link} from 'react-router';
import {useLoginMutation, useRegisterMutation} from '../../api/api';
import {Alert} from '../../components/Alert';
import {Button} from '../../components/Button';
import {PasswordField} from '../../components/PasswordField';
import {TextField} from '../../components/TextField';
import {useFormErrors} from '../../hooks/useFormErrors';
import {validateCredentials} from '../../utils/validation';
import styles from './AuthPage.module.css';

type Mode = 'login' | 'register';

const FIELDS = ['username', 'password'] as const;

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
  const errors = useFormErrors(FIELDS);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (isLoading || !errors.validate(validateCredentials({username, password}, mode))) {
      return;
    }

    try {
      await submit({username: username.trim(), password}).unwrap();
    } catch (error) {
      errors.showRequestError(error);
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
        {errors.formError && (
          <div className={styles.formError}>
            <Alert>{errors.formError}</Alert>
          </div>
        )}
        <TextField
          {...errors.field('username')}
          label={t('field.username')}
          required
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={32}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <PasswordField
          {...errors.field('password')}
          label={t('field.password')}
          required
          name="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          maxLength={128}
          value={password}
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
