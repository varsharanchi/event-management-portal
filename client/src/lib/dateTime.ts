/** Displays a UTC timestamp in the timezone configured by the user's browser. */
export function formatLocalDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

/** Converts a browser-local datetime input into an ISO timestamp with its UTC offset. */
export function toIsoWithLocalOffset(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error('Please select a valid publish date and time.');
  }

  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const pad = (number: number) => String(Math.floor(Math.abs(number))).padStart(2, '0');

  return `${value}:00${sign}${pad(offsetMinutes / 60)}:${pad(offsetMinutes % 60)}`;
}
