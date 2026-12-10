import type {Todo} from '../api/api';

/** Splits todos into the two sections of the list. The order inside a section stays. */
export function splitByCompletion(todos: readonly Todo[]) {
  return {
    open: todos.filter((todo) => !todo.completed),
    completed: todos.filter((todo) => todo.completed),
  };
}
