import type {ButtonHTMLAttributes} from 'react';
import {Link, type LinkProps} from 'react-router';
import {cx} from './classNames';
import {Icon, type IconName} from './Icon';
import styles from './IconButton.module.css';

type Appearance = {
  icon: IconName;
  /** Accessible name. An icon alone says nothing to a screen reader. */
  label: string;
  /** `filled` is the round grey button of the prototype's back arrow. */
  variant?: 'plain' | 'filled';
};

export function IconButton({
  icon,
  label,
  variant = 'plain',
  ...props
}: Appearance & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={cx(styles.iconButton, styles[variant], props.className)}
    >
      <Icon name={icon} />
    </button>
  );
}

export function IconLink({icon, label, variant = 'plain', ...props}: Appearance & LinkProps) {
  return (
    <Link
      aria-label={label}
      title={label}
      {...props}
      className={cx(styles.iconButton, styles[variant], props.className)}
    >
      <Icon name={icon} />
    </Link>
  );
}
