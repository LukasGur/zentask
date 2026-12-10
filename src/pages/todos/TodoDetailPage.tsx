import {useState} from 'react';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {useNavigate} from 'react-router';
import type {Todo} from '../../api/api';
import {Button, ButtonLink} from '../../components/Button';
import {Card} from '../../components/Card';
import {CheckMark} from '../../components/CheckMark';
import {cx} from '../../components/classNames';
import {IconLink} from '../../components/IconButton';
import {useToggleCompleted} from '../../hooks/useToggleCompleted';
import {DeleteTodoDialog} from './DeleteTodoDialog';
import {LoadedTodo} from './LoadedTodo';
import styles from './todoPage.module.css';

export function TodoDetailPage() {
  return <LoadedTodo>{(todo) => <TodoDetail todo={todo} />}</LoadedTodo>;
}

function TodoDetail({todo}: {todo: Todo}) {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const toggleCompleted = useToggleCompleted(todo);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <Card>
      <Helmet>
        <title>{todo.title}</title>
      </Helmet>

      <div className={styles.head}>
        <IconLink to="/" icon="backwards" label={t('nav.back')} variant="filled" />
        <h1 className={styles.title}>{todo.title}</h1>
        <span className={styles.key}>{todo.key}</span>
      </div>

      {todo.description ? (
        <p className={styles.description}>{todo.description}</p>
      ) : (
        <p className={cx(styles.description, styles.muted)}>{t('todo.noDescription')}</p>
      )}

      <div className={styles.actions}>
        <ButtonLink to="edit" icon="forward">
          {t('todo.edit')}
        </ButtonLink>
        <Button variant="text" aria-pressed={todo.completed} onClick={toggleCompleted}>
          <CheckMark checked={todo.completed} />
          {t(todo.completed ? 'todo.markIncomplete' : 'todo.markCompleted')}
        </Button>
        <Button variant="danger" onClick={() => setConfirmingDelete(true)}>
          {t('todo.delete')}
        </Button>
      </div>

      <DeleteTodoDialog
        todo={todo}
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        onDeleted={() => navigate('/')}
      />
    </Card>
  );
}
