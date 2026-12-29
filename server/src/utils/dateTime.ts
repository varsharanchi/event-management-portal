/** Checks whether a string is a valid IANA timezone such as Asia/Kolkata. */
export function isValidTimezone(timezone: string): boolean {
  try {
    Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export function formatDateInTimezone(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: timezone,
  }).format(date);
}

export function getEventStatus(publishAt: Date, deletedAt: Date | null): string {
  if (deletedAt) return 'deleted';
  return publishAt.getTime() <= Date.now() ? 'published' : 'waiting';
}
