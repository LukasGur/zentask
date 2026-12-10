import {Outlet} from 'react-router';
import {Card} from '../components/Card';
import {Logo} from '../components/Logo';
import styles from './AuthLayout.module.css';

/** Login and register: the logo above one narrow card. */
export function AuthLayout() {
  return (
    <main className={styles.layout}>
      <div className={styles.logo}>
        <Logo height={32} />
      </div>
      <Card>
        <Outlet />
      </Card>
    </main>
  );
}
