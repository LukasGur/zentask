import {useEffect, useRef} from 'react';
import {useTranslation} from 'react-i18next';
import {Link, useNavigate} from 'react-router';
import type {Todo} from '../../api/api';
import {Checkbox} from '../../components/Checkbox';
import {cx} from '../../components/classNames';
import {Icon} from '../../components/Icon';
import iconButtonStyles from '../../components/IconButton.module.css';
import {Menu} from '../../components/Menu';
import {useToggleCompleted} from '../../hooks/useToggleCompleted';
import styles from './TodoItem.module.css';

type TodoItemProps = {
  todo: Todo;
  /**
   * A toggled todo moves to the other section, so React builds a new row and
   * the keyboard focus would be lost. The new row asks the list once, when it
   * appears, whether it is the one that should take the focus.
   */
  takesFocus: (key: string) => boolean;
  onToggle: (key: string) => void;
  onDelete: (todo: Todo) => void;
};

/**
 * One row of the list. The title is a real link to the detail and its click
 * area is stretched over the whole row (see .title::after), so the row is
 * clickable without nesting buttons inside a link. The checkbox and the menu
 * sit above that area.
 */
export function TodoItem({todo, takesFocus, onToggle, onDelete}: TodoItemProps) {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const toggle = useToggleCompleted(todo);
  const checkboxRef = useRef<HTMLInputElement>(null);
  const isNewRow = useRef(true);

  useEffect(() => {
    // Only the row that just appeared may ask, not the old one on its last render.
    if (isNewRow.current && takesFocus(todo.key)) {
      checkboxRef.current?.focus();
    }
    isNewRow.current = false;
  }, [takesFocus, todo.key]);

  const toggleCompleted = () => {
    onToggle(todo.key);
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
        className={cx(styles.raised, styles.menu)}
        label={t('todo.actions', {title: todo.title})}
        triggerClassName={cx(iconButtonStyles.iconButton, iconButtonStyles.plain)}
        trigger={<Icon name="more" />}
        items={[
          {
            label: t(todo.completed ? 'todo.markIncomplete' : 'todo.complete'),
            onSelect: toggleCompleted,
          },
          {label: t('todo.edit'), onSelect: () => navigate(`/todos/${todo.key}/edit`)},
          {label: t('todo.delete'), onSelect: () => onDelete(todo), danger: true},
        ]}
      />
    </li>
  );
}
