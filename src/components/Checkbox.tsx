import type {InputHTMLAttributes, Ref} from 'react';
import styles from './Checkbox.module.css';
import {CheckMark} from './CheckMark';
import {cx} from './classNames';

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> & {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Accessible name. The checkbox has no visible text of its own. */
  label: string;
  ref?: Ref<HTMLInputElement>;
};

/**
 * Round checkbox. A real <input type="checkbox"> sits on top of the drawing,
 * so the keyboard, screen readers and forms work without extra code.
 */
export function Checkbox({checked, onChange, label, className, ...props}: CheckboxProps) {
  return (
    <span className={cx(styles.checkbox, className)}>
      <input
        {...props}
        type="checkbox"
        className={styles.input}
        checked={checked}
        aria-label={label}
        onChange={(event) => onChange(event.target.checked)}
      />
      <CheckMark checked={checked} />
    </span>
  );
}
