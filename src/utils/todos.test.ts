import type {Todo} from '../api/api';
import {splitByCompletion} from './todos';

const todo = (key: string, completed: boolean): Todo => ({
  key,
  title: key,
  description: null,
  completed,
  completedAt: completed ? '2026-12-10T10:00:00+00:00' : null,
  createdAt: '2026-12-10T09:00:00+00:00',
  updatedAt: '2026-12-10T09:00:00+00:00',
});

describe('splitByCompletion', () => {
  it('puts every todo into exactly one section and keeps the order', () => {
    const todos = [todo('ZEN00001', false), todo('ZEN00002', true), todo('ZEN00003', false)];

    const {open, completed} = splitByCompletion(todos);

    expect(open.map((item) => item.key)).toEqual(['ZEN00001', 'ZEN00003']);
    expect(completed.map((item) => item.key)).toEqual(['ZEN00002']);
  });

  it('handles an empty list', () => {
    expect(splitByCompletion([])).toEqual({open: [], completed: []});
  });
});
