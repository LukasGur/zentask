import {render, screen} from '@testing-library/react';
import '../i18n/i18n';
import {PasswordField} from './PasswordField';
import {TextField} from './TextField';
import userEvent from '@testing-library/user-event';

describe('TextField', () => {
  it('connects the label with the input', () => {
    render(<TextField label="Task name" required defaultValue="Buy milk" />);

    const input = screen.getByRole('textbox', {name: 'Task name'});
    expect(input).toHaveValue('Buy milk');
    expect(input).toBeRequired();
    expect(input).toBeValid();
  });

  it('announces the error with the field', () => {
    render(<TextField label="Task name" error="The field is mandatory" />);

    const input = screen.getByRole('textbox', {name: 'Task name'});
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('The field is mandatory');
  });

  it('renders a textarea when multiline', () => {
    render(<TextField multiline label="Description" />);

    expect(screen.getByRole('textbox', {name: 'Description'}).tagName).toBe('TEXTAREA');
  });
});

describe('PasswordField', () => {
  it('hides the password until the user asks to see it', async () => {
    render(<PasswordField label="Password" defaultValue="secret" />);

    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', {name: 'Show password'}));
    expect(input).toHaveAttribute('type', 'text');

    await userEvent.click(screen.getByRole('button', {name: 'Hide password'}));
    expect(input).toHaveAttribute('type', 'password');
  });
});
