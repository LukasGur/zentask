import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {MemoryRouter} from 'react-router';
import {Button, ButtonLink} from './Button';

describe('Button', () => {
  it('is a plain button by default, so it never submits a form by accident', () => {
    render(<Button>Save</Button>);

    expect(screen.getByRole('button', {name: 'Save'})).toHaveAttribute('type', 'button');
  });

  it('calls onClick', async () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Save</Button>);

    await userEvent.click(screen.getByRole('button', {name: 'Save'}));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('ignores clicks and reports busy while loading', async () => {
    const onClick = jest.fn();
    render(
      <Button loading onClick={onClick}>
        Save
      </Button>
    );

    const button = screen.getByRole('button', {name: 'Save'});
    await userEvent.click(button);

    expect(onClick).not.toHaveBeenCalled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('applies the variant and block styles', () => {
    render(
      <Button variant="danger" block>
        Delete
      </Button>
    );

    expect(screen.getByRole('button', {name: 'Delete'})).toHaveClass('button', 'danger', 'block');
  });
});

describe('ButtonLink', () => {
  it('renders a link with the button look', () => {
    render(
      <MemoryRouter>
        <ButtonLink to="/todos/new" variant="secondary">
          Add task
        </ButtonLink>
      </MemoryRouter>
    );

    const link = screen.getByRole('link', {name: 'Add task'});
    expect(link).toHaveAttribute('href', '/todos/new');
    expect(link).toHaveClass('button', 'secondary');
  });
});
