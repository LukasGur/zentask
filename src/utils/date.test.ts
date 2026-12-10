import {formatLongDate} from './date';

describe('formatLongDate', () => {
  it('formats day, month and year in the British order', () => {
    expect(formatLongDate(new Date(2026, 11, 10))).toBe('10 December 2026');
  });
});
