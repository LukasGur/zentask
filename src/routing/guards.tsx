import {useTranslation} from 'react-i18next';
import {Navigate, Outlet} from 'react-router';
import {useGetCurrentUserQuery} from '../api/api';
import {getErrorMessageKey} from '../api/errors';
import {Alert} from '../components/Alert';
import {Button} from '../components/Button';
import {Spinner} from '../components/Spinner';
import styles from './guards.module.css';

/**
 * Asks the API once who is logged in (the session cookie is HttpOnly, so
 * JavaScript cannot look itself). While the answer is on its way the app shows
 * a spinner, so a logged-in user never sees the login page flash.
 */
function useSession() {
  const {t} = useTranslation();
  const {data: user, isLoading, isError, error, refetch} = useGetCurrentUserQuery();

  if (isLoading) {
    return {
      pending: (
        <div className={styles.status}>
          <Spinner label={t('app.loading')} />
        </div>
      ),
    };
  }

  if (isError) {
    return {
      pending: (
        <div className={styles.status}>
          <Alert
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                {t('app.retry')}
              </Button>
            }
          >
            {t(getErrorMessageKey(error))}
          </Alert>
        </div>
      ),
    };
  }

  return {user: user ?? null};
}

/** Routes for logged-in users. Everybody else goes to the login page. */
export function RequireAuth() {
  const session = useSession();

  if (session.pending) {
    return session.pending;
  }

  return session.user ? <Outlet /> : <Navigate to="/login" replace />;
}

/** Login and register. A logged-in user goes straight to the tasks. */
export function GuestOnly() {
  const session = useSession();

  if (session.pending) {
    return session.pending;
  }

  return session.user ? <Navigate to="/" replace /> : <Outlet />;
}
