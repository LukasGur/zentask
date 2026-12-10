/** "10 December 2026". The prototype uses the British order: day, month, year. */
export function formatLongDate(date: Date, locale = 'en-GB'): string {
  return new Intl.DateTimeFormat(locale, {day: 'numeric', month: 'long', year: 'numeric'}).format(
    date
  );
}
