import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {Menu} from './Menu';

function setup() {
  const onEdit = jest.fn();
  const onDelete = jest.fn();

  render(
    <>
      <Menu
        label="Actions"
        trigger="…"
        items={[
          {label: 'Edit', onSelect: onEdit},
          {label: 'Delete', onSelect: onDelete, danger: true},
        ]}
      />
      <button>Outside</button>
    </>
  );

  return {onEdit, onDelete, trigger: screen.getByRole('button', {name: 'Actions'})};
}

describe('Menu', () => {
  it('is closed at first', () => {
    const {trigger} = setup();

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens on click and focuses the first item', async () => {
    const {trigger} = setup();

    await userEvent.click(trigger);

    expect(screen.getByRole('menu', {name: 'Actions'})).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', {name: 'Edit'})).toHaveFocus();
  });

  it('runs the selected action, closes and returns focus to the button', async () => {
    const {onDelete, onEdit, trigger} = setup();

    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('menuitem', {name: 'Delete'}));

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onEdit).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('works with the keyboard alone', async () => {
    const {onDelete, trigger} = setup();

    await userEvent.tab();
    expect(trigger).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', {name: 'Edit'})).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', {name: 'Delete'})).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', {name: 'Edit'})).toHaveFocus();

    await userEvent.keyboard('{End}{Enter}');
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape and returns focus to the button', async () => {
    const {trigger} = setup();

    await userEvent.click(trigger);
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes on a click outside', async () => {
    const {trigger} = setup();

    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('button', {name: 'Outside'}));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
