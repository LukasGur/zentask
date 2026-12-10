import {useRef, useState} from 'react';
import {flushSync} from 'react-dom';
import {useTranslation} from 'react-i18next';
import {getErrorMessageKey, getFieldErrors} from '../api/errors';
import type {ValidationErrors} from '../utils/validation';

type Focusable = {focus: () => void};

/**
 * Error state of a form, shared by the auth form and the task form.
 *
 * The rules it implements: nothing is red before the first submit, each error
 * sits under its field, and focus moves to the first field with a problem. An
 * error that belongs to no field (wrong password, server down) is shown once
 * for the whole form.
 *
 * @param fields the form's fields in the order they appear on screen
 */
export function useFormErrors<Field extends string>(fields: readonly Field[]) {
  const {t} = useTranslation();
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const inputs = useRef<Partial<Record<Field, Focusable | null>>>({});

  const show = (errors: Partial<Record<Field, string>>, messageForForm: string | null) => {
    // Render the errors first: a screen reader reads the field at the moment it
    // gets focus, and the error must already be attached to it.
    flushSync(() => {
      setFieldErrors(errors);
      setFormError(messageForForm);
    });

    const firstInvalid = fields.find((field) => errors[field]);
    if (firstInvalid) {
      inputs.current[firstInvalid]?.focus();
    }
  };

  return {
    formError,

    /** Props for the field's input component: its error and the ref used to focus it. */
    field: (name: Field) => ({
      error: fieldErrors[name],
      ref: (element: Focusable | null) => {
        inputs.current[name] = element;
      },
    }),

    /**
     * Shows the result of client-side validation (translation keys by field).
     * Returns true when the form may be sent.
     */
    validate(errors: ValidationErrors<Field>): boolean {
      const messages: Partial<Record<Field, string>> = {};
      for (const field of fields) {
        const key = errors[field];
        if (key) {
          messages[field] = t(key);
        }
      }
      show(messages, null);

      return Object.keys(messages).length === 0;
    },

    /** Shows a failed request: under the fields the server named, otherwise for the whole form. */
    showRequestError(error: unknown) {
      const fromServer = getFieldErrors(error);
      const messages: Partial<Record<Field, string>> = {};
      for (const field of fields) {
        if (fromServer[field]) {
          messages[field] = fromServer[field];
        }
      }

      const hasFieldError = Object.keys(messages).length > 0;
      show(messages, hasFieldError ? null : t(getErrorMessageKey(error)));
    },
  };
}
