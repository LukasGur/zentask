import styles from './Skeleton.module.css';

/** Grey placeholder bar shown while content loads. */
export function Skeleton({width = '100%', height = 14}: {width?: string; height?: number}) {
  return <span className={styles.skeleton} style={{width, height}} aria-hidden="true" />;
}
