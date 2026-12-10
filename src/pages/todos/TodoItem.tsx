import {useEffect, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Link, useNavigate} from 'react-router';
import type {Todo} from '../../api/api';
import {Checkbox} from '../../components/Checkbox';
import {cx} from '../../components/classNames';
import {Icon} from '../../components/Icon';
import iconButtonStyles from '../../components/IconButton.module.css';
import {Menu} from '../../components/Menu';
import {useToggleCompleted} from '../../hooks/useToggleCompleted';
import {DeleteTodoDialog} from './DeleteTodoDialog';
import styles from './TodoItem.module.css';

type TodoItemProps = {
  todo: Todo;
  /**
   * A toggled todo moves to the other section, so React builds a new row and
   * the keyboard focus would be lost. The list tells the new row to take it.
   */
  focusOnMount: boolean;
  onToggle: () => void;
};

/**
 * One row of the list. The title is a real link to the detail and its click
 * area is stretched over the whole row (see .title::after), so the row is
 * clickable without nesting buttons inside a link. The checkbox and the menu
 * sit above that area.
 */
export function TodoItem({todo, focusOnMount, onToggle}: TodoItemProps) {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const toggle = useToggleCompleted(todo);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const checkboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusOnMount) {
      checkboxRef.current?.focus();
    }
  }, [focusOnMount]);

  const toggleCompleted = () => {
    onToggle();
    return toggle();
  };

  return (
    <li className={cx(styles.item, todo.completed && styles.done)}>
      <Checkbox
        ref={checkboxRef}
        className={styles.raised}
        checked={todo.completed}
        label={t(todo.completed ? 'todo.markIncompleteNamed' : 'todo.markCompletedNamed', {
          title: todo.title,
        })}
        onChange={toggleCompleted}
      />

      <div className={styles.body}>
        <div>
          <Link to={`/todos/${todo.key}`} className={styles.title}>
            {todo.title}
          </Link>
          <span className={styles.key}>{todo.key}</span>
        </div>
        {todo.description && <p className={styles.description}>{todo.description}</p>}
      </div>

      <Menu
        className={styles.raised}
        label={t('todo.actions', {title: todo.title})}
        triggerClassName={cx(iconButtonStyles.iconButton, iconButtonStyles.plain)}
        trigger={<Icon name="more" />}
        items={[
          {
            label: t(todo.completed ? 'todo.markIncomplete' : 'todo.complete'),
            onSelect: toggleCompleted,
          },
          {label: t('todo.edit'), onSelect: () => navigate(`/todos/${todo.key}/edit`)},
          {label: t('todo.delete'), onSelect: () => setConfirmingDelete(true), danger: true},
        ]}
      />

      <DeleteTodoDialog
        todo={todo}
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
      />
    </li>
  );
}
