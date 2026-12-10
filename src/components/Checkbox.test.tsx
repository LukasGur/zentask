import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {Checkbox} from './Checkbox';

describe('Checkbox', () => {
  it('exposes its label and state to assistive technology', () => {
    render(<Checkbox checked label="Mark Lunch as completed" onChange={() => {}} />);

    expect(screen.getByRole('checkbox', {name: 'Mark Lunch as completed'})).toBeChecked();
  });

  it('reports the new state on click', async () => {
    const onChange = jest.fn();
    render(<Checkbox checked={false} label="Done" onChange={onChange} />);

    await userEvent.click(screen.getByRole('checkbox', {name: 'Done'}));

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('toggles with the space key', async () => {
    const onChange = jest.fn();
    render(<Checkbox checked label="Done" onChange={onChange} />);

    await userEvent.tab();
    await userEvent.keyboard(' ');

    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('does nothing while disabled', async () => {
    const onChange = jest.fn();
    render(<Checkbox checked={false} label="Done" disabled onChange={onChange} />);

    await userEvent.click(screen.getByRole('checkbox', {name: 'Done'}));

    expect(onChange).not.toHaveBeenCalled();
  });
});
