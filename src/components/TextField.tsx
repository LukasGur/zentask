import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes,
} from 'react';
import {cx} from './classNames';
import styles from './TextField.module.css';

type CommonProps = {
  label: string;
  /** Shows the red asterisk of the prototype. Validation itself is up to the form. */
  required?: boolean;
  /** Message under the field. The field gets a red border while it is set. */
  error?: string;
  /** A control inside the field, on the right, for example the show-password button. */
  adornment?: ReactNode;
};

type SingleLineProps = CommonProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'required'> & {
    multiline?: false;
    ref?: Ref<HTMLInputElement>;
  };

type MultilineProps = CommonProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'required'> & {
    multiline: true;
    ref?: Ref<HTMLTextAreaElement>;
  };

/** Labelled text input or textarea with an error message wired up for assistive technology. */
export function TextField(props: SingleLineProps | MultilineProps) {
  const generatedId = useId();
  const id = props.id ?? generatedId;
  const errorId = `${id}-error`;
  const {label, required, error, adornment} = props;

  const shared = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
    'aria-required': required || undefined,
  };

  return (
    <div className={cx(styles.field, error && styles.invalid)}>
      <div className={styles.labelRow}>
        {/* Outside the <label>, so the accessible name of the field is the plain label text. */}
        {required && (
          <span className={styles.asterisk} aria-hidden="true">
            *
          </span>
        )}
        <label htmlFor={id}>{label}</label>
      </div>
      <div className={styles.control}>
        {props.multiline ? (
          <textarea {...omitOwnProps(props)} {...shared} className={styles.input} />
        ) : (
          <input {...omitOwnProps(props)} {...shared} className={styles.input} />
        )}
        {adornment}
      </div>
      {error && (
        <p className={styles.error} id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

const OWN_PROPS = ['label', 'required', 'error', 'adornment', 'multiline'] as const;

/** The props that go to the native element: everything except the ones this component consumes. */
function omitOwnProps<Props extends object>(props: Props) {
  const rest = {...props} as Record<string, unknown>;

  for (const name of OWN_PROPS) {
    delete rest[name];
  }

  return rest as Omit<Props, (typeof OWN_PROPS)[number]>;
}
