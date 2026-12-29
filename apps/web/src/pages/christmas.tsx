import { Button, cn } from '@akknerds/ui';
import { CalendarDays, Clock, MapPin, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DocumentMeta } from '../components/common/document-meta';
import { StoreClosureNotice } from '../components/common/store-closure-notice';
import {
  HOLIDAY_HOURS,
  formatHolidayDayMonth,
  formatHolidayWeekday,
  stockholmIsoDate,
  type HolidayHoursEntry,
} from '../config/christmas-hours';
import { SITE } from '../config/site';
import { STORE_CLOSURE, isStoreClosedUntilFurtherNotice } from '../config/store-closure';

function isToday(entry: HolidayHoursEntry, today = stockholmIsoDate()): boolean {
  return entry.date === today;
}

function HoursRow({ entry, today }: { entry: HolidayHoursEntry; today: string }) {
  const closed = entry.open == null;
  const current = isToday(entry, today);
  const hasBadges = Boolean(entry.occasion || current);

  return (
    <li
      className={cn(
        'rounded-xl px-3 py-3 sm:px-4',
        current && 'bg-red-500/10 ring-1 ring-red-400/30',
        !current && closed && 'opacity-70',
      )}
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-foreground text-sm font-semibold leading-snug sm:text-base">
              {formatHolidayWeekday(entry.date)}
            </p>
            <p className="text-muted-foreground mt-0.5 text-xs tabular-nums sm:text-sm">
              {formatHolidayDayMonth(entry.date)}
            </p>
          </div>
          <p
            className={cn(
              'shrink-0 pt-0.5 text-right text-sm font-semibold tabular-nums sm:text-base',
              closed ? 'text-muted-foreground' : 'text-foreground',
            )}
          >
            {closed ? 'Closed' : entry.open}
          </p>
        </div>

        {hasBadges ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {entry.occasion ? (
              <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-200">
                {entry.occasion}
              </span>
            ) : null}
            {current ? (
              <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
                Today
              </span>
            ) : null}
          </div>
        ) : null}

        {entry.note ? (
          <p className="text-muted-foreground text-xs leading-relaxed sm:text-sm">{entry.note}</p>
        ) : null}
      </div>
    </li>
  );
}

function weekStartIso(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00+01:00`);
  const day = (date.getDay() + 6) % 7; // Mon=0 … Sun=6
  date.setDate(date.getDate() - day);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function groupByWeek(entries: readonly HolidayHoursEntry[]) {
  const weeks: { key: string; label: string; entries: HolidayHoursEntry[] }[] = [];
  for (const entry of entries) {
    const key = weekStartIso(entry.date);
    const last = weeks[weeks.length - 1];
    if (last?.key === key) {
      last.entries.push(entry);
      continue;
    }
    weeks.push({ key, label: '', entries: [entry] });
  }
  for (const week of weeks) {
    const first = week.entries[0]!;
    const last = week.entries[week.entries.length - 1]!;
    week.label = `${formatHolidayDayMonth(first.date)} – ${formatHolidayDayMonth(last.date)}`;
  }
  return weeks;
}

export function ChristmasPage() {
  const today = stockholmIsoDate();
  const upcomingEntries = HOLIDAY_HOURS.entries.filter((entry) => entry.date >= today);
  const weeks = groupByWeek(upcomingEntries);
  const todayEntry = upcomingEntries.find((entry) => entry.date === today);

  return (
    <div className="pb-16">
      <DocumentMeta title={HOLIDAY_HOURS.title} description={HOLIDAY_HOURS.description} />

      <section className="border-border relative overflow-hidden border-b">
        <div
          className="pointer-events-none absolute inset-0 opacity-80"
          aria-hidden
          style={{
            background:
              'radial-gradient(50% 60% at 15% 20%, hsl(0 70% 45% / 0.22), transparent 70%), radial-gradient(45% 50% at 85% 10%, hsl(40 90% 50% / 0.14), transparent 65%), radial-gradient(40% 40% at 60% 90%, hsl(150 40% 30% / 0.12), transparent 70%)',
          }}
        />
        <div className="bg-grid-faint pointer-events-none absolute inset-0 opacity-[0.08]" aria-hidden />

        <div className="container relative py-12 sm:py-16">
          <p className="mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-amber-200/90">
            <Sparkles className="size-3.5" aria-hidden />
            {HOLIDAY_HOURS.eyebrow}
          </p>
          <h1 className="text-foreground max-w-2xl text-4xl font-black tracking-tight sm:text-5xl">
            {HOLIDAY_HOURS.title}
          </h1>
          <p className="text-muted-foreground mt-4 max-w-xl text-base leading-relaxed sm:text-lg">
            {HOLIDAY_HOURS.description}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <div className="border-border/70 bg-background/50 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm backdrop-blur-sm">
              <CalendarDays className="size-4 text-amber-200" aria-hidden />
              <span className="text-foreground font-medium">{HOLIDAY_HOURS.periodLabel}</span>
            </div>
            {todayEntry ? (
              <div className="border-border/70 bg-background/50 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm backdrop-blur-sm">
                <Clock className="size-4 text-emerald-300" aria-hidden />
                <span className="text-foreground font-medium">
                  Today:{' '}
                  {todayEntry.open ? (
                    <span className="tabular-nums">{todayEntry.open}</span>
                  ) : (
                    'Closed'
                  )}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <div className="container mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)] lg:items-start">
        <div className="flex flex-col gap-8">
          {isStoreClosedUntilFurtherNotice() ? <StoreClosureNotice /> : null}
          {weeks.map((week, index) => (
            <section key={week.key} aria-labelledby={`holiday-week-${week.key}`}>
              <div className="mb-3 flex items-end justify-between gap-3">
                <h2
                  id={`holiday-week-${week.key}`}
                  className="text-foreground text-lg font-bold tracking-tight sm:text-xl"
                >
                  {index === 0 ? 'This period' : `Week of ${week.label.split('–')[0]?.trim()}`}
                </h2>
                <p className="text-muted-foreground hidden text-xs sm:block">{week.label}</p>
              </div>
              <ul className="border-border/80 bg-card/40 divide-border/60 divide-y rounded-2xl border">
                {week.entries.map((entry) => (
                  <HoursRow key={entry.date} entry={entry} today={today} />
                ))}
              </ul>
            </section>
          ))}

          <p className="text-muted-foreground text-sm leading-relaxed sm:text-base">
            {HOLIDAY_HOURS.footnote}
          </p>
        </div>

        <aside className="border-border/80 from-card/80 to-card/40 flex flex-col gap-5 rounded-2xl border bg-gradient-to-b p-5 sm:p-6 lg:sticky lg:top-24">
          <div>
            <p className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
              Visit us
            </p>
            <p className="text-foreground mt-2 text-base font-semibold">{SITE.name}</p>
            <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
              {SITE.store.street}
              <br />
              {SITE.store.postalCode} {SITE.store.city}
            </p>
          </div>

          <Button asChild size="lg" className="w-full">
            <a href={SITE.store.mapsUrl} target="_blank" rel="noopener noreferrer">
              <MapPin className="mr-2 size-4" aria-hidden />
              Open in Maps
            </a>
          </Button>

          <Button asChild variant="outline" size="lg" className="w-full">
            <Link to="/contact">Contact the store</Link>
          </Button>

          <p className="text-muted-foreground text-xs leading-relaxed">
            {isStoreClosedUntilFurtherNotice()
              ? `The store stays closed until further notice. We are aiming to reopen ${STORE_CLOSURE.targetReopenLabel}. See `
              : 'Regular weekly hours resume after 3 January. See '}
            <Link to="/contact#opening-hours" className="text-foreground font-medium hover:underline">
              Contact
            </Link>{' '}
            for the standard schedule.
          </p>
        </aside>
      </div>
    </div>
  );
}
