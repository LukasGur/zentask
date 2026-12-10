import type {HTMLAttributes} from 'react';
import styles from './Card.module.css';
import {cx} from './classNames';

/** White rounded surface that holds one screen's content. */
export function Card({className, ...props}: HTMLAttributes<HTMLElement>) {
  return <section {...props} className={cx(styles.card, className)} />;
}
