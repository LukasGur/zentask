import type {ReactNode} from 'react';
import styles from './Alert.module.css';
import {cx} from './classNames';

type AlertProps = {
  variant?: 'error' | 'info';
  children: ReactNode;
  /** For example a "Try again" button. */
  action?: ReactNode;
};

/** A message inside the page. An error is announced to screen readers at once. */
export function Alert({variant = 'error', children, action}: AlertProps) {
  return (
    <div
      className={cx(styles.alert, styles[variant])}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      <span>{children}</span>
      {action}
    </div>
  );
}
