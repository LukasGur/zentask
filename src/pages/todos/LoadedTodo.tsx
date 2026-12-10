import type {ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import {useParams} from 'react-router';
import {useGetTodoQuery, type Todo} from '../../api/api';
import {getErrorMessageKey, isNotFound} from '../../api/errors';
import {Alert} from '../../components/Alert';
import {Button, ButtonLink} from '../../components/Button';
import {Card} from '../../components/Card';
import {Skeleton} from '../../components/Skeleton';
import styles from './todoPage.module.css';

/**
 * Loads the todo named by the `:key` route parameter and handles the states
 * every page of one todo shares: loading, not found and failed. The page
 * itself only describes what to show for a loaded todo.
 */
export function LoadedTodo({children}: {children: (todo: Todo) => ReactNode}) {
  const {t} = useTranslation();
  const {key = ''} = useParams();
  // currentData, not data: never show the previous todo while another one loads.
  const {currentData: todo, error, refetch} = useGetTodoQuery(key);

  if (todo) {
    return children(todo);
  }

  if (isNotFound(error)) {
    return (
      <Card>
        <h1 className={styles.title}>{t('todo.notFoundTitle')}</h1>
        <p className={styles.muted}>{t('todo.notFoundText')}</p>
        <div className={styles.actions}>
          <ButtonLink to="/" variant="secondary">
            {t('todo.backToTasks')}
          </ButtonLink>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <Alert
          action={
            <Button variant="secondary" onClick={() => refetch()}>
              {t('app.retry')}
            </Button>
          }
        >
          {t('todo.loadError')} {t(getErrorMessageKey(error))}
        </Alert>
        <div className={styles.actions}>
          <ButtonLink to="/" variant="secondary">
            {t('todo.backToTasks')}
          </ButtonLink>
        </div>
      </Card>
    );
  }

  return (
    <Card role="status">
      <span className="visually-hidden">{t('todo.loading')}</span>
      <div className={styles.loading}>
        <Skeleton width="50%" height={24} />
        <Skeleton />
        <Skeleton width="80%" />
      </div>
    </Card>
  );
}
