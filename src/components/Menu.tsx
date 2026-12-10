import {useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode} from 'react';
import {cx} from './classNames';
import styles from './Menu.module.css';

export type MenuItem = {
  label: string;
  onSelect: () => void;
  /** Destructive action: red text. */
  danger?: boolean;
};

type MenuProps = {
  items: MenuItem[];
  /** Content of the button that opens the menu. */
  trigger: ReactNode;
  /** Accessible name of the button when its content is only an icon. */
  label?: string;
  triggerClassName?: string;
  className?: string;
};

/**
 * A button that opens a small list of actions.
 *
 * Follows the WAI-ARIA "menu button" pattern: Enter, Space or Arrow Down opens
 * the menu and focuses the first item, the arrow keys, Home and End move
 * between items, Escape or a click outside closes it and focus returns to the
 * button.
 */
export function Menu({items, trigger, label, triggerClassName, className}: MenuProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!open) {
      return;
    }

    itemRefs.current[0]?.focus();

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', closeOnOutsidePointer);

    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [open]);

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  };

  const focusItem = (index: number) => {
    itemRefs.current[(index + items.length) % items.length]?.focus();
  };

  const onMenuKeyDown = (event: KeyboardEvent) => {
    const current = itemRefs.current.indexOf(document.activeElement as HTMLButtonElement);

    switch (event.key) {
      case 'ArrowDown':
        focusItem(current + 1);
        break;
      case 'ArrowUp':
        focusItem(current - 1);
        break;
      case 'Home':
        focusItem(0);
        break;
      case 'End':
        focusItem(items.length - 1);
        break;
      case 'Escape':
        close(true);
        break;
      case 'Tab':
        setOpen(false);
        return;
      default:
        return;
    }

    event.preventDefault();
  };

  return (
    <div className={cx(styles.root, className)} ref={rootRef}>
      <button
        type="button"
        ref={triggerRef}
        className={triggerClassName}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {trigger}
      </button>
      {open && (
        <div
          id={menuId}
          className={styles.menu}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKeyDown}
        >
          {items.map((item, index) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              ref={(element) => {
                itemRefs.current[index] = element;
              }}
              className={cx(styles.item, item.danger && styles.danger)}
              onClick={() => {
                close(true);
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
