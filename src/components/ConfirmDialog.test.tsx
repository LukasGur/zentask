import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {ConfirmDialog} from './ConfirmDialog';

function setup(open = true) {
  const onConfirm = jest.fn();
  const onCancel = jest.fn();

  render(
    <ConfirmDialog
      open={open}
      title="Delete this task?"
      message="You cannot undo this."
      confirmLabel="Delete task"
      cancelLabel="Keep task"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );

  return {onConfirm, onCancel};
}

describe('ConfirmDialog', () => {
  it('stays hidden while closed', () => {
    setup(false);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the question with a title and a description', () => {
    setup();

    const dialog = screen.getByRole('dialog', {name: 'Delete this task?'});
    expect(dialog).toHaveAccessibleDescription('You cannot undo this.');
  });

  it('confirms only through the confirm button', async () => {
    const {onConfirm, onCancel} = setup();

    await userEvent.click(screen.getByRole('button', {name: 'Delete task'}));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('cancels through the cancel button', async () => {
    const {onConfirm, onCancel} = setup();

    await userEvent.click(screen.getByRole('button', {name: 'Keep task'}));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
