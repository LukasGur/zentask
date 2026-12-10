import {getInitials} from '../utils/initials';
import styles from './Avatar.module.css';

/** Round badge with the user's initials. Decoration: the name is printed next to it. */
export function Avatar({name}: {name: string}) {
  return (
    <span className={styles.avatar} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}
