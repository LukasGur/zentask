import {useTranslation} from 'react-i18next';
import {useDeleteTodoMutation, type Todo} from '../../api/api';
import {getErrorMessageKey} from '../../api/errors';
import {ConfirmDialog} from '../../components/ConfirmDialog';
import {useErrorToast} from '../../components/Toast';

type DeleteTodoDialogProps = {
  todo: Todo;
  open: boolean;
  onClose: () => void;
  /** Called after the server confirmed the delete. */
  onDeleted?: () => void;
};

/**
 * Confirmation before a task is deleted. The prototype deletes at once, but a
 * delete cannot be undone (the key is never reused), so one extra click is
 * cheaper than a lost task.
 */
export function DeleteTodoDialog({todo, open, onClose, onDeleted}: DeleteTodoDialogProps) {
  const {t} = useTranslation();
  const [deleteTodo, {isLoading}] = useDeleteTodoMutation();
  const showError = useErrorToast();

  const onConfirm = async () => {
    try {
      await deleteTodo(todo.key).unwrap();
      onClose();
      onDeleted?.();
    } catch (error) {
      onClose();
      showError(t(getErrorMessageKey(error)));
    }
  };

  return (
    <ConfirmDialog
      open={open}
      title={t('todo.deleteDialog.title')}
      message={t('todo.deleteDialog.message', {title: todo.title})}
      confirmLabel={t('todo.deleteDialog.confirm')}
      cancelLabel={t('todo.deleteDialog.cancel')}
      loading={isLoading}
      onConfirm={onConfirm}
      onCancel={onClose}
    />
  );
}
