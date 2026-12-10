import styles from './Spinner.module.css';

/** A spinning ring. Give `label` when nothing else on screen says what is loading. */
export function Spinner({label}: {label?: string}) {
  return (
    <span className={styles.spinner} role={label ? 'status' : undefined} aria-hidden={!label}>
      {label && <span className="visually-hidden">{label}</span>}
    </span>
  );
}
