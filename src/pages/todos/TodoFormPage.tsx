import {useRef, useState, type FormEvent} from 'react';
import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {useNavigate} from 'react-router';
import {useCreateTodoMutation, useUpdateTodoMutation, type Todo} from '../../api/api';
import {getErrorMessageKey, getFieldErrors} from '../../api/errors';
import {Alert} from '../../components/Alert';
import {Button, ButtonLink} from '../../components/Button';
import {Card} from '../../components/Card';
import {IconLink} from '../../components/IconButton';
import {TextField} from '../../components/TextField';
import {validateTodo} from '../../utils/validation';
import {LoadedTodo} from './LoadedTodo';
import styles from './todoPage.module.css';

// The same limits as backend/src/Dto/CreateTodoRequest.php.
const TITLE_MAX_LENGTH = 255;
const DESCRIPTION_MAX_LENGTH = 5000;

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

  const [title, setTitle] = useState(todo?.title ?? '');
  const [description, setDescription] = useState(todo?.description ?? '');
  const [fieldErrors, setFieldErrors] = useState<{title?: string; description?: string}>({});
  const [formError, setFormError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const showFieldErrors = (errors: {title?: string; description?: string}) => {
    setFieldErrors(errors);
    if (errors.title) {
      titleRef.current?.focus();
    } else if (errors.description) {
      descriptionRef.current?.focus();
    }
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const invalid = validateTodo({title});
    if (invalid.title) {
      showFieldErrors({title: t(invalid.title)});
      return;
    }

    try {
      if (todo) {
        await updateTodo({key: todo.key, title, description}).unwrap();
      } else {
        await createTodo({title, description}).unwrap();
      }
      navigate('/');
    } catch (error) {
      const serverFieldErrors = getFieldErrors(error);

      if (serverFieldErrors.title || serverFieldErrors.description) {
        showFieldErrors(serverFieldErrors);
      } else {
        setFieldErrors({});
        setFormError(t(getErrorMessageKey(error)));
      }
    }
  };

  return (
    <Card>
      <Helmet>
        <title>{todo ? t('todo.edit.pageTitle', {title: todo.title}) : t('todo.new.title')}</title>
      </Helmet>

      <div className={styles.head}>
        <IconLink to="/" icon="backwards" label={t('nav.back')} variant="filled" />
        <h1 className={styles.title}>{todo ? todo.title : t('todo.new.title')}</h1>
        {todo && <span className={styles.key}>{todo.key}</span>}
      </div>

      <form onSubmit={onSubmit} noValidate>
        {formError && (
          <div className={styles.formError}>
            <Alert>{formError}</Alert>
          </div>
        )}
        <TextField
          ref={titleRef}
          label={t('field.taskName')}
          required
          name="title"
          maxLength={TITLE_MAX_LENGTH}
          autoFocus={!todo}
          value={title}
          error={fieldErrors.title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <TextField
          ref={descriptionRef}
          multiline
          label={t('field.description')}
          name="description"
          maxLength={DESCRIPTION_MAX_LENGTH}
          value={description}
          error={fieldErrors.description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <div className={styles.formActions}>
          <ButtonLink to="/" variant="secondary">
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
