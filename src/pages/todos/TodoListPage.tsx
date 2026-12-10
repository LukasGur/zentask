import {useEffect, useRef, useState} from 'react';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {useListTodosQuery, type Todo} from '../../api/api';
import emptyIllustration from '../../assets/empty.svg';
import {ButtonLink} from '../../components/Button';
import {Card} from '../../components/Card';
import {RetryAlert} from '../../components/RetryAlert';
import {Skeleton} from '../../components/Skeleton';
import {useCurrentUser} from '../../hooks/useCurrentUser';
import {formatLongDate} from '../../utils/date';
import {splitByCompletion} from '../../utils/todos';
import {DeleteTodoDialog} from './DeleteTodoDialog';
import {TodoItem} from './TodoItem';
import styles from './TodoListPage.module.css';

export function TodoListPage() {
  const {t} = useTranslation();
  const user = useCurrentUser();
  const {data: todos, isLoading, isError, error, refetch} = useListTodosQuery();

  // One dialog for the whole list. The todo stays set while the dialog closes,
  // so its text does not vanish a moment before the dialog does.
  const [deleting, setDeleting] = useState<{todo: Todo; open: boolean} | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusHeading = useRef(false);

  // The deleted row takes the focused menu button away with it. This runs after
  // the dialog closed and gave focus back to that button, and moves it to a safe place.
  useEffect(() => {
    if (focusHeading.current) {
      focusHeading.current = false;
      headingRef.current?.focus();
    }
  });

  return (
    <Card>
      <Helmet>
        <title>{t('todos.pageTitle')}</title>
      </Helmet>

      <div className={styles.head}>
        <div className={styles.greeting}>
          <h1 className={styles.title} ref={headingRef} tabIndex={-1}>
            {t('todos.greeting', {name: user.username})}
          </h1>
          <p className={styles.date}>{formatLongDate(new Date())}</p>
        </div>
        <ButtonLink to="/todos/new" icon="add">
          {t('todos.add')}
        </ButtonLink>
      </div>

      {isError && (
        <div className={styles.section}>
          <RetryAlert message={t('todos.loadError')} error={error} onRetry={refetch} />
        </div>
      )}

      {isLoading && <LoadingList label={t('todos.loading')} />}

      {/* After a failed refresh the last loaded list stays on screen under the error. */}
      {todos && <TodoSections todos={todos} onDelete={(todo) => setDeleting({todo, open: true})} />}

      {deleting && (
        <DeleteTodoDialog
          todo={deleting.todo}
          open={deleting.open}
          onClose={() => setDeleting({...deleting, open: false})}
          onDeleted={() => {
            focusHeading.current = true;
          }}
        />
      )}
    </Card>
  );
}

type RowHandlers = Pick<TodoSectionProps, 'takesFocus' | 'onToggle' | 'onDelete'>;

function TodoSections({todos, onDelete}: {todos: Todo[]; onDelete: RowHandlers['onDelete']}) {
  const {t} = useTranslation();
  const {open, completed} = splitByCompletion(todos);

  // Key of the todo the user just completed or reopened. See TodoItem.takesFocus.
  // It stays set while the request runs, because a failed request moves the row
  // back (a new row again). The next key press or click in the list forgets it,
  // so a later refresh of the list cannot pull focus away from where the user went.
  const toggledKey = useRef<string | null>(null);
  const forgetToggled = () => {
    toggledKey.current = null;
  };
  const sectionProps: RowHandlers = {
    onDelete,
    onToggle: (key) => {
      toggledKey.current = key;
    },
    takesFocus: (key) => toggledKey.current === key,
  };

  return (
    <div onKeyDownCapture={forgetToggled} onPointerDownCapture={forgetToggled}>
      {open.length > 0 ? (
        <TodoSection title={t('todos.open')} todos={open} {...sectionProps} />
      ) : (
        <div className={styles.empty}>
          <img src={emptyIllustration} alt="" width={150} height={130} />
          <strong>{t('todos.emptyTitle')}</strong>
          <span>{t('todos.emptyText')}</span>
        </div>
      )}
      {completed.length > 0 && (
        <TodoSection title={t('todos.completed')} todos={completed} {...sectionProps} />
      )}
    </div>
  );
}

type TodoSectionProps = {
  title: string;
  todos: Todo[];
  takesFocus: (key: string) => boolean;
  onToggle: (key: string) => void;
  onDelete: (todo: Todo) => void;
};

function TodoSection({title, todos, ...rowHandlers}: TodoSectionProps) {
  return (
    <section className={styles.section} aria-label={title}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      <ul>
        {todos.map((todo) => (
          <TodoItem key={todo.key} todo={todo} {...rowHandlers} />
        ))}
      </ul>
    </section>
  );
}

function LoadingList({label}: {label: string}) {
  return (
    <div className={styles.section} role="status">
      <span className="visually-hidden">{label}</span>
      {['70%', '45%', '60%'].map((width) => (
        <div className={styles.loadingRow} key={width}>
          <Skeleton width="20px" height={20} />
          <Skeleton width={width} />
        </div>
      ))}
    </div>
  );
}
