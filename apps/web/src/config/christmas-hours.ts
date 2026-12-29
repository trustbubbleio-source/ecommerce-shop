/**
 * Seasonal in-store opening hours (Christmas through New Year).
 * Edit times here — the `/christmas` page and Holiday Hours nav read from this.
 * Dates are Europe/Stockholm calendar days.
 */
export type HolidayHoursEntry = {
  /** ISO date YYYY-MM-DD */
  date: string;
  /** Optional holiday name shown beside the weekday */
  occasion?: string;
  /** Opening window, or null when closed */
  open: string | null;
  note?: string;
};

export const HOLIDAY_HOURS = {
  path: '/christmas',
  navLabel: 'Holiday Hours',
  title: 'Christmas & New Year hours',
  eyebrow: 'In store · Båstad',
  description:
    'The Båstad store is closed until further notice after a break-in. Remaining holiday days are closed. We are aiming to reopen Monday 4 January 2027. Online orders ship as usual on business days.',
  periodLabel: '29 December 2026 – 4 January 2027',
  footnote:
    'Please wait for an update before visiting. We will post the confirmed reopening day here, on Google Maps, and on social media.',
  entries: [
    {
      date: '2026-12-29',
      occasion: 'Break-in',
      open: null,
      note: 'Store closed after the break-in.',
    },
    { date: '2026-12-30', open: null, note: 'Closed until further notice.' },
    {
      date: '2026-12-31',
      occasion: "New Year's Eve",
      open: null,
      note: 'Closed until further notice.',
    },
    { date: '2027-01-01', occasion: "New Year's Day", open: null },
    { date: '2027-01-02', open: null, note: 'Closed until further notice.' },
    { date: '2027-01-03', open: null },
    {
      date: '2027-01-04',
      occasion: 'Aiming to reopen',
      open: null,
      note: 'Target reopening day. Still closed until we confirm.',
    },
  ] satisfies HolidayHoursEntry[],
} as const;

export type HolidayHoursConfig = typeof HOLIDAY_HOURS;

const weekdayFormatter = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  timeZone: 'Europe/Stockholm',
});

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Europe/Stockholm',
});

/** Format helpers for the holiday schedule UI. */
export function formatHolidayWeekday(isoDate: string): string {
  return weekdayFormatter.format(new Date(`${isoDate}T12:00:00+01:00`));
}

export function formatHolidayDayMonth(isoDate: string): string {
  return dateFormatter.format(new Date(`${isoDate}T12:00:00+01:00`));
}

/** Stockholm calendar date as YYYY-MM-DD. */
export function stockholmIsoDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Stockholm',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function findHolidayEntry(
  isoDate: string = stockholmIsoDate(),
): HolidayHoursEntry | undefined {
  return HOLIDAY_HOURS.entries.find((entry) => entry.date === isoDate);
}

/** True while we are inside the published holiday schedule window. */
export function isHolidayHoursSeason(now: Date = new Date()): boolean {
  const today = stockholmIsoDate(now);
  const first = HOLIDAY_HOURS.entries[0]?.date;
  const last = HOLIDAY_HOURS.entries[HOLIDAY_HOURS.entries.length - 1]?.date;
  if (!first || !last) return false;
  return today >= first && today <= last;
}
