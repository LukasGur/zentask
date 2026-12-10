import type {ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import {Navigate, Outlet} from 'react-router';
import {useGetCurrentUserQuery, type User} from '../api/api';
import {RetryAlert} from '../components/RetryAlert';
import {Spinner} from '../components/Spinner';
import styles from './guards.module.css';

/**
 * Asks the API once who is logged in (the session cookie is HttpOnly, so
 * JavaScript cannot look itself) and renders its children with the answer.
 * While the answer is on its way the app shows a spinner, so a logged-in user
 * never sees the login page flash.
 */
function SessionGate({children}: {children: (user: User | null) => ReactNode}) {
  const {t} = useTranslation();
  const {data: user, isLoading, isError, error, refetch} = useGetCurrentUserQuery();

  if (isLoading) {
    return (
      <div className={styles.status}>
        <Spinner label={t('app.loading')} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className={styles.status}>
        <RetryAlert error={error} onRetry={refetch} />
      </div>
    );
  }

  return children(user ?? null);
}

/** Routes for logged-in users. Everybody else goes to the login page. */
export function RequireAuth() {
  return (
    <SessionGate>{(user) => (user ? <Outlet /> : <Navigate to="/login" replace />)}</SessionGate>
  );
}

/** Login and register. A logged-in user goes straight to the tasks. */
export function GuestOnly() {
  return <SessionGate>{(user) => (user ? <Navigate to="/" replace /> : <Outlet />)}</SessionGate>;
}
