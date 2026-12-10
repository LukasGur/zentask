import {createContext, useCallback, useContext, useEffect, useState, type ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import styles from './Toast.module.css';

type ShowError = (message: string) => void;

const ToastContext = createContext<ShowError>(() => {});

const VISIBLE_FOR_MS = 6000;

/**
 * Shows the error of a background action (complete, delete) that has no form
 * to attach the message to. One message at a time: a new one replaces the old.
 */
export function ToastProvider({children}: {children: ReactNode}) {
  const {t} = useTranslation();
  const [toast, setToast] = useState<{id: number; message: string} | null>(null);

  const showError = useCallback<ShowError>((message) => {
    setToast({id: Date.now(), message});
  }, []);

  useEffect(() => {
    if (toast === null) {
      return;
    }

    const timer = setTimeout(() => setToast(null), VISIBLE_FOR_MS);

    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={showError}>
      {children}
      {/* The live region is always in the DOM, so screen readers announce what appears in it. */}
      <div className={styles.region} role="alert">
        {toast && (
          <div className={styles.toast} key={toast.id}>
            <span>{toast.message}</span>
            <button type="button" className={styles.close} onClick={() => setToast(null)}>
              {t('toast.dismiss')}
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

/** Returns a function that shows an error message at the bottom of the screen. */
export function useErrorToast(): ShowError {
  return useContext(ToastContext);
}
