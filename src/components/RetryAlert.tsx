import {useTranslation} from 'react-i18next';
import {getErrorMessageKey} from '../api/errors';
import {Alert} from './Alert';
import {Button} from './Button';

type RetryAlertProps = {
  /** What could not be loaded, for example "Your tasks could not be loaded." */
  message?: string;
  /** The failed request. Decides the explanation shown after the message. */
  error: unknown;
  onRetry: () => void;
};

/** A failed load: says what happened and offers to try again. */
export function RetryAlert({message, error, onRetry}: RetryAlertProps) {
  const {t} = useTranslation();

  return (
    <Alert
      action={
        <Button variant="secondary" onClick={onRetry}>
          {t('app.retry')}
        </Button>
      }
    >
      {message} {t(getErrorMessageKey(error))}
    </Alert>
  );
}
