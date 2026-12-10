import {Outlet} from 'react-router';
import {Card} from '../components/Card';
import {Logo} from '../components/Logo';
import {useFocusOnNavigation} from '../hooks/useFocusOnNavigation';
import styles from './AuthLayout.module.css';

/** Login and register: the logo above one narrow card. */
export function AuthLayout() {
  const mainRef = useFocusOnNavigation<HTMLElement>();

  return (
    <main className={styles.layout} ref={mainRef} tabIndex={-1}>
      <div className={styles.logo}>
        <Logo height={32} />
      </div>
      <Card>
        <Outlet />
      </Card>
    </main>
  );
}
