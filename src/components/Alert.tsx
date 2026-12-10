import type {ReactNode} from 'react';
import styles from './Alert.module.css';

type AlertProps = {
  children: ReactNode;
  /** For example a "Try again" button. */
  action?: ReactNode;
};

/** An error message inside the page. Screen readers announce it at once. */
export function Alert({children, action}: AlertProps) {
  return (
    <div className={styles.alert} role="alert">
      <span>{children}</span>
      {action}
    </div>
  );
}
