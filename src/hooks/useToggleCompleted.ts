import {useTranslation} from 'react-i18next';
import {useUpdateTodoMutation, type Todo} from '../api/api';
import {getErrorMessageKey} from '../api/errors';
import {useErrorToast} from '../components/Toast';

/**
 * Returns a function that completes or reopens a todo. The UI updates at once
 * (see updateTodo in api.ts). If the request fails, the change is undone and a
 * toast says why.
 */
export function useToggleCompleted(todo: Todo) {
  const {t} = useTranslation();
  const [updateTodo] = useUpdateTodoMutation();
  const showError = useErrorToast();

  return async () => {
    try {
      await updateTodo({key: todo.key, completed: !todo.completed}).unwrap();
    } catch (error) {
      showError(t(getErrorMessageKey(error)));
    }
  };
}
