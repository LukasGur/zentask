import {useState, type InputHTMLAttributes, type Ref} from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from './IconButton';
import {TextField} from './TextField';

type PasswordFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'required'> & {
  label: string;
  required?: boolean;
  error?: string;
  ref?: Ref<HTMLInputElement>;
};

/** Password input with a button that shows or hides what was typed. */
export function PasswordField(props: PasswordFieldProps) {
  const {t} = useTranslation();
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      adornment={
        <IconButton
          icon={visible ? 'hide' : 'show'}
          label={t(visible ? 'field.hidePassword' : 'field.showPassword')}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
          style={{marginRight: 6}}
        />
      }
    />
  );
}
