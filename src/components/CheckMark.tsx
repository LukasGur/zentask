import styles from './CheckMark.module.css';
import {cx} from './classNames';

/** The round tick of the prototype. Decoration only: use Checkbox for the control. */
export function CheckMark({checked}: {checked: boolean}) {
  return <span aria-hidden="true" className={cx(styles.mark, checked && styles.checked)} />;
}
