import type {ButtonHTMLAttributes, ReactNode} from 'react';
import {Link, type LinkProps} from 'react-router';
import styles from './Button.module.css';
import {cx} from './classNames';
import {Icon, type IconName} from './Icon';
import {Spinner} from './Spinner';

type Variant = 'primary' | 'secondary' | 'danger' | 'text';

type Appearance = {
  variant?: Variant;
  /** Icon after the label. */
  icon?: IconName;
  /** Full width of the parent. */
  block?: boolean;
  children: ReactNode;
};

function className(variant: Variant = 'primary', block?: boolean, extra?: string) {
  return cx(styles.button, styles[variant], block && styles.block, extra);
}

type ButtonProps = Appearance &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    /** A request is in flight: shows a spinner and ignores clicks. */
    loading?: boolean;
  };

export function Button({variant, icon, block, loading, children, ...props}: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={className(variant, block, props.className)}
      // Not `disabled`: a disabled button drops the keyboard focus, and the user
      // would be thrown to the top of the page after every submit.
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={(event) => {
        if (loading) {
          event.preventDefault(); // also stops a submit button from submitting again
          return;
        }
        props.onClick?.(event);
      }}
    >
      {children}
      {loading ? <Spinner /> : icon && <Icon name={icon} />}
    </button>
  );
}

/** A link that looks like a button, for actions that only navigate. */
export function ButtonLink({variant, icon, block, children, ...props}: Appearance & LinkProps) {
  return (
    <Link {...props} className={className(variant, block, props.className)}>
      {children}
      {icon && <Icon name={icon} />}
    </Link>
  );
}
