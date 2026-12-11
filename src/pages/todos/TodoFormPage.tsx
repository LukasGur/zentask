import {useState, type FormEvent} from 'react';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {useNavigate} from 'react-router';
import {useCreateTodoMutation, useUpdateTodoMutation, type Todo} from '../../api/api';
import {Alert} from '../../components/Alert';
import {Button, ButtonLink} from '../../components/Button';
import {Card} from '../../components/Card';
import {IconLink} from '../../components/IconButton';
import {TextField} from '../../components/TextField';
import {useFormErrors} from '../../hooks/useFormErrors';
import {validateTodo} from '../../utils/validation';
import {LoadedTodo} from './LoadedTodo';
import styles from './todoPage.module.css';

// The same limits as backend/src/Dto/CreateTodoRequest.php.
const TITLE_MAX_LENGTH = 255;
const DESCRIPTION_MAX_LENGTH = 5000;

const FIELDS = ['title', 'description'] as const;

export function NewTodoPage() {
  return <TodoForm />;
}

export function EditTodoPage() {
  // The key makes React build a fresh form (fresh field state) for every todo.
  return <LoadedTodo>{(todo) => <TodoForm key={todo.key} todo={todo} />}</LoadedTodo>;
}

/** Create form when there is no `todo`, edit form when there is one. */
function TodoForm({todo}: {todo?: Todo}) {
  const {t} = useTranslation();
  const navigate = useNavigate();
  const [createTodo, createState] = useCreateTodoMutation();
  const [updateTodo, updateState] = useUpdateTodoMutation();
  const isSaving = createState.isLoading || updateState.isLoading;
  const mode = todo ? 'edit' : 'new';
  // An edit starts from one task and ends on it: saved, discarded or left by the back arrow.
  const exitTo = todo ? `/todos/${todo.key}` : '/';

  const [title, setTitle] = useState(todo?.title ?? '');
  const [description, setDescription] = useState(todo?.description ?? '');
  const errors = useFormErrors(FIELDS);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (isSaving || !errors.validate(validateTodo({title}))) {
      return;
    }

    try {
      if (todo) {
        await updateTodo({key: todo.key, title, description}).unwrap();
      } else {
        await createTodo({title, description}).unwrap();
      }
      navigate(exitTo);
    } catch (error) {
      errors.showRequestError(error);
    }
  };

  return (
    <Card>
      <Helmet>
        <title>{todo ? t('todo.edit.pageTitle', {title: todo.title}) : t('todo.new.title')}</title>
      </Helmet>

      <div className={styles.head}>
        <IconLink
          to={exitTo}
          icon="backwards"
          label={t(todo ? 'nav.backToTask' : 'nav.back')}
          variant="filled"
        />
        <h1 className={styles.title}>{todo ? todo.title : t('todo.new.title')}</h1>
        {todo && <span className={styles.key}>{todo.key}</span>}
      </div>

      <form onSubmit={onSubmit} noValidate>
        {errors.formError && (
          <div className={styles.formError}>
            <Alert>{errors.formError}</Alert>
          </div>
        )}
        <TextField
          {...errors.field('title')}
          label={t('field.taskName')}
          required
          name="title"
          maxLength={TITLE_MAX_LENGTH}
          autoFocus={!todo}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <TextField
          {...errors.field('description')}
          multiline
          label={t('field.description')}
          name="description"
          maxLength={DESCRIPTION_MAX_LENGTH}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <div className={styles.formActions}>
          <ButtonLink to={exitTo} variant="secondary">
            {t(`todo.${mode}.cancel`)}
          </ButtonLink>
          <Button type="submit" icon="forward" loading={isSaving}>
            {t(`todo.${mode}.submit`)}
          </Button>
        </div>
      </form>
    </Card>
  );
}
