import type {CSSProperties} from 'react';
import add from '../assets/icons/icon-add.svg';
import backwards from '../assets/icons/icon-backwards.svg';
import check from '../assets/icons/icon-check.svg';
import remove from '../assets/icons/icon-delete.svg';
import edit from '../assets/icons/icon-edit.svg';
import forward from '../assets/icons/icon-forward.svg';
import hide from '../assets/icons/icon-hide.svg';
import more from '../assets/icons/icon-more.svg';
import show from '../assets/icons/icon-show.svg';
import styles from './Icon.module.css';

const sources = {add, backwards, check, delete: remove, edit, forward, hide, more, show};

export type IconName = keyof typeof sources;

/**
 * An icon from src/assets/icons. The SVG file is used as a CSS mask, so the
 * icon takes the text colour of its parent (white on a primary button, red on
 * a delete action). Icons are decoration: the control next to them has a label.
 */
export function Icon({name}: {name: IconName}) {
  return (
    <span
      aria-hidden="true"
      className={styles.icon}
      style={{'--icon': `url("${sources[name]}")`} as CSSProperties}
    />
  );
}
