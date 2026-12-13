const startFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })

/** Shows an ISO date-time in the visitor's own timezone, e.g. "20 Dec 2026, 11:30 pm". */
export function formatStart(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : startFormat.format(date)
}