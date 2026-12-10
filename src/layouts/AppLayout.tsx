import {useTranslation} from 'react-i18next';
import {Link, Outlet} from 'react-router';
import {useLogoutMutation} from '../api/api';
import {getErrorMessageKey} from '../api/errors';
import {Avatar} from '../components/Avatar';
import {Logo} from '../components/Logo';
import {Menu} from '../components/Menu';
import {useErrorToast} from '../components/Toast';
import {useCurrentUser} from '../hooks/useCurrentUser';
import {useFocusOnNavigation} from '../hooks/useFocusOnNavigation';
import styles from './AppLayout.module.css';

/** Pages of a logged-in user: top bar with the logo and the account menu. */
export function AppLayout() {
  const {t} = useTranslation();
  const user = useCurrentUser();
  const [logout] = useLogoutMutation();
  const showError = useErrorToast();
  const mainRef = useFocusOnNavigation<HTMLElement>();

  const onLogout = async () => {
    try {
      // On success the session query becomes null and <RequireAuth> shows the login page.
      await logout().unwrap();
    } catch (error) {
      showError(t(getErrorMessageKey(error)));
    }
  };

  return (
    <div className={styles.layout}>
      <header className={styles.topBar}>
        <Link to="/" aria-label={t('nav.home')}>
          <Logo />
        </Link>
        <Menu
          label={t('nav.userMenu', {name: user.username})}
          triggerClassName={styles.user}
          trigger={
            <>
              <Avatar name={user.username} />
              <span className={styles.username}>{user.username}</span>
            </>
          }
          items={[{label: t('nav.logout'), onSelect: onLogout}]}
        />
      </header>
      <main ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
