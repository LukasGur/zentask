import {useState} from 'react';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {useListTodosQuery, type Todo} from '../../api/api';
import {getErrorMessageKey} from '../../api/errors';
import emptyIllustration from '../../assets/empty.svg';
import {Alert} from '../../components/Alert';
import {Button, ButtonLink} from '../../components/Button';
import {Card} from '../../components/Card';
import {Skeleton} from '../../components/Skeleton';
import {useCurrentUser} from '../../hooks/useCurrentUser';
import {formatLongDate} from '../../utils/date';
import {splitByCompletion} from '../../utils/todos';
import {TodoItem} from './TodoItem';
import styles from './TodoListPage.module.css';

export function TodoListPage() {
  const {t} = useTranslation();
  const user = useCurrentUser();
  const {data: todos, isLoading, isError, error, refetch} = useListTodosQuery();

  return (
    <Card>
      <Helmet>
        <title>{t('todos.pageTitle')}</title>
      </Helmet>

      <div className={styles.head}>
        <div className={styles.greeting}>
          <h1 className={styles.title}>{t('todos.greeting', {name: user.username})}</h1>
          <p className={styles.date}>{formatLongDate(new Date())}</p>
        </div>
        <ButtonLink to="/todos/new" icon="add">
          {t('todos.add')}
        </ButtonLink>
      </div>

      {isError && (
        <div className={styles.section}>
          <Alert
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                {t('app.retry')}
              </Button>
            }
          >
            {t('todos.loadError')} {t(getErrorMessageKey(error))}
          </Alert>
        </div>
      )}

      {isLoading && <LoadingList label={t('todos.loading')} />}

      {/* After a failed refresh the last loaded list stays on screen under the error. */}
      {todos && <TodoSections todos={todos} />}
    </Card>
  );
}

function TodoSections({todos}: {todos: Todo[]}) {
  const {t} = useTranslation();
  const {open, completed} = splitByCompletion(todos);
  // Key of the todo the user just completed or reopened. See TodoItem.focusOnMount.
  const [toggledKey, setToggledKey] = useState<string | null>(null);
  const sectionProps = {toggledKey, onToggle: setToggledKey};

  return (
    <>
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
    </>
  );
}

type TodoSectionProps = {
  title: string;
  todos: Todo[];
  toggledKey: string | null;
  onToggle: (key: string) => void;
};

function TodoSection({title, todos, toggledKey, onToggle}: TodoSectionProps) {
  return (
    <section className={styles.section} aria-label={title}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      <ul>
        {todos.map((todo) => (
          <TodoItem
            key={todo.key}
            todo={todo}
            focusOnMount={todo.key === toggledKey}
            onToggle={() => onToggle(todo.key)}
          />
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
