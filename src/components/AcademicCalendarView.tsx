import {
  CalendarCheck2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  GraduationCap,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AcademicCalendarEvent, CalendarCategory } from '../types/srms';

interface AcademicCalendarViewProps {
  events: AcademicCalendarEvent[];
  universityName: string;
  session: string;
  semester: string;
}

type CalendarQuickFilter =
  | 'All'
  | 'Deadlines'
  | 'Examination'
  | 'Holiday'
  | 'Lectures'
  | 'Registration'
  | 'Payment'
  | 'ID Card';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MS_PER_DAY = 86_400_000;

const CATEGORY_TEXT_COLORS: Record<CalendarCategory, string> = {
  Registration: 'text-emerald-700',
  Payment: 'text-amber-700',
  'ID Card': 'text-blue-700',
  Lectures: 'text-sky-700',
  Examination: 'text-rose-700',
  Holiday: 'text-slate-700',
};

const CATEGORY_BOX_STYLES: Record<CalendarCategory, string> = {
  Registration: 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
  Payment: 'border-amber-200 bg-amber-50/70 text-amber-950',
  'ID Card': 'border-blue-200 bg-blue-50/70 text-blue-950',
  Lectures: 'border-sky-200 bg-sky-50/70 text-sky-950',
  Examination: 'border-rose-200 bg-rose-50/70 text-rose-950',
  Holiday: 'border-slate-200 bg-slate-50 text-slate-900',
};

function getTodayIsoAndParts(): { iso: string; year: number; month: number; dateObj: Date } {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  const dateObj = new Date(year, month, day);
  return {
    iso: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    year,
    month,
    dateObj,
  };
}

function parseIsoDateLocal(isoDate: string): Date | null {
  const parts = isoDate.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function eventCoversDate(ev: AcademicCalendarEvent, isoDate: string): boolean {
  if (ev.endDate) {
    return isoDate >= ev.date && isoDate <= ev.endDate;
  }
  return ev.date === isoDate;
}

function formatShortReadableDate(isoDate: string): string {
  const d = parseIsoDateLocal(isoDate);
  if (!d) return isoDate;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getEventTimingStatus(
  ev: AcademicCalendarEvent,
  todayMs: number
): {
  status: 'ongoing' | 'upcoming' | 'past';
  label: string;
  daysUntilStart: number;
} {
  const start = parseIsoDateLocal(ev.date);
  if (!start) {
    return { status: 'upcoming', label: ev.date, daysUntilStart: 0 };
  }
  const end = ev.endDate ? parseIsoDateLocal(ev.endDate) ?? start : start;
  const startDiff = Math.round((start.getTime() - todayMs) / MS_PER_DAY);
  const endDiff = Math.round((end.getTime() - todayMs) / MS_PER_DAY);

  if (startDiff <= 0 && endDiff >= 0) {
    return {
      status: 'ongoing',
      label: endDiff === 0 ? 'Ends today' : `Ongoing · ${endDiff}d left`,
      daysUntilStart: 0,
    };
  }
  if (startDiff > 0) {
    return {
      status: 'upcoming',
      label: startDiff === 1 ? 'Starts tomorrow' : `In ${startDiff} days`,
      daysUntilStart: startDiff,
    };
  }
  const passedDays = Math.abs(endDiff);
  return {
    status: 'past',
    label: passedDays === 1 ? 'Ended 1 day ago' : `Ended ${passedDays}d ago`,
    daysUntilStart: startDiff,
  };
}

function downloadEventIcs(ev: AcademicCalendarEvent, universityName: string) {
  const startCompact = ev.date.replace(/-/g, '');
  const endRef = ev.endDate ?? ev.date;
  const endDateObj = parseIsoDateLocal(endRef);
  let endCompact = startCompact;
  if (endDateObj) {
    const nextDay = new Date(endDateObj.getTime() + MS_PER_DAY);
    endCompact = `${nextDay.getFullYear()}${String(nextDay.getMonth() + 1).padStart(2, '0')}${String(nextDay.getDate()).padStart(2, '0')}`;
  }

  const cleanDesc = ev.description.replace(/\n/g, '\\n');
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${universityName}//SRMS Academic Calendar//EN`,
    'BEGIN:VEVENT',
    `UID:${ev.id}@jsumahsm.edu.ng`,
    `DTSTART;VALUE=DATE:${startCompact}`,
    `DTEND;VALUE=DATE:${endCompact}`,
    `SUMMARY:${ev.title}`,
    `DESCRIPTION:${cleanDesc} (${ev.session} - ${ev.semester})`,
    `CATEGORIES:${ev.category}`,
    `LOCATION:${universityName}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${ev.id}-${ev.date}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Dynamically fetches and sorts the academic calendar events from the current calendarEvents store.
 */
async function fetchAcademicCalendarEvents(
  sourceEvents: AcademicCalendarEvent[],
  signal?: AbortSignal
): Promise<AcademicCalendarEvent[]> {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, 220);
    if (signal) {
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new DOMException('Calendar fetch aborted', 'AbortError'));
        },
        { once: true }
      );
    }
  });

  return [...sourceEvents].sort((a, b) => a.date.localeCompare(b.date));
}

export function AcademicCalendarView({
  events,
  universityName,
  session,
  semester,
}: AcademicCalendarViewProps) {
  const initialToday = useMemo(() => getTodayIsoAndParts(), []);

  const [fetchedEvents, setFetchedEvents] = useState<AcademicCalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');

  const [year, setYear] = useState(initialToday.year);
  const [month, setMonth] = useState(initialToday.month);
  const [selectedDay, setSelectedDay] = useState<string>(initialToday.iso);
  const [selectedFilter, setSelectedFilter] = useState<CalendarQuickFilter>('All');
  const [timeScope, setTimeScope] = useState<'upcoming' | 'all'>('upcoming');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const loadCalendar = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      setFetchError(null);
      try {
        const list = await fetchAcademicCalendarEvents(events, signal);
        setFetchedEvents(list);
        setLastSyncedAt(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        );
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setFetchError('Unable to fetch academic calendar events. Please refresh.');
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [events]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadCalendar(controller.signal);
    return () => controller.abort();
  }, [loadCalendar]);

  const todayMs = initialToday.dateObj.getTime();

  const summaryCounts = useMemo(() => {
    let upcomingExams = 0;
    let upcomingDeadlines = 0;
    let upcomingHolidays = 0;

    fetchedEvents.forEach((ev) => {
      const timing = getEventTimingStatus(ev, todayMs);
      if (timing.status === 'past') return;
      if (ev.category === 'Examination') upcomingExams += 1;
      if (
        ev.category === 'Registration' ||
        ev.category === 'Payment' ||
        ev.category === 'ID Card'
      ) {
        upcomingDeadlines += 1;
      }
      if (ev.category === 'Holiday') upcomingHolidays += 1;
    });

    return { upcomingExams, upcomingDeadlines, upcomingHolidays };
  }, [fetchedEvents, todayMs]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fetchedEvents.filter((ev) => {
      if (timeScope === 'upcoming') {
        const timing = getEventTimingStatus(ev, todayMs);
        if (timing.status === 'past') return false;
      }

      if (selectedFilter === 'Deadlines') {
        if (
          ev.category !== 'Registration' &&
          ev.category !== 'Payment' &&
          ev.category !== 'ID Card'
        ) {
          return false;
        }
      } else if (selectedFilter !== 'All' && ev.category !== selectedFilter) {
        return false;
      }

      if (q) {
        const match =
          ev.title.toLowerCase().includes(q) ||
          ev.description.toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q) ||
          ev.date.includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [fetchedEvents, searchQuery, selectedFilter, timeScope, todayMs]);

  const calendarGridEvents = useMemo(() => {
    if (selectedFilter === 'All') return fetchedEvents;
    if (selectedFilter === 'Deadlines') {
      return fetchedEvents.filter(
        (ev) =>
          ev.category === 'Registration' ||
          ev.category === 'Payment' ||
          ev.category === 'ID Card'
      );
    }
    return fetchedEvents.filter((ev) => ev.category === selectedFilter);
  }, [fetchedEvents, selectedFilter]);

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const handlePrevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const selectedDayEvents = useMemo(
    () => calendarGridEvents.filter((ev) => eventCoversDate(ev, selectedDay)),
    [calendarGridEvents, selectedDay]
  );

  const jumpToEventDate = (ev: AcademicCalendarEvent) => {
    const parts = ev.date.split('-');
    const evYear = Number(parts[0]);
    const evMonth = Number(parts[1]) - 1;
    if (!Number.isNaN(evYear) && !Number.isNaN(evMonth)) {
      setYear(evYear);
      setMonth(evMonth);
      setSelectedDay(ev.date);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner — Black, Emerald & Royal Blue */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-6 text-white">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-400">
              <CalendarDays className="h-4 w-4 shrink-0" />
              <span>
                {session} · {semester}
              </span>
              {lastSyncedAt && (
                <>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-slate-400">Synced {lastSyncedAt}</span>
                </>
              )}
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-white sm:text-2xl">
              Academic Calendar &amp; Upcoming Events
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-300">
              Live university schedule for upcoming examination dates, registration &amp; fee deadlines, and public holidays at {universityName}.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadCalendar()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 self-start rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-600 disabled:opacity-60 md:self-center whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${isLoading ? 'animate-spin' : ''}`}
            />
            <span>{isLoading ? 'Fetching Events...' : 'Refresh Calendar'}</span>
          </button>
        </div>

        {/* 3-Column Upcoming Snapshot Strip */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-800 pt-5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => {
              setTimeScope('upcoming');
              setSelectedFilter('Examination');
            }}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-4 py-3 text-left transition-colors hover:border-emerald-500/60"
          >
            <div>
              <div className="text-[11px] font-medium text-slate-400">Upcoming Exam Dates</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
                {isLoading ? '—' : summaryCounts.upcomingExams}
              </div>
            </div>
            <GraduationCap className="h-5 w-5 text-emerald-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              setTimeScope('upcoming');
              setSelectedFilter('Deadlines');
            }}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-4 py-3 text-left transition-colors hover:border-blue-500/60"
          >
            <div>
              <div className="text-[11px] font-medium text-slate-400">Active &amp; Upcoming Deadlines</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
                {isLoading ? '—' : summaryCounts.upcomingDeadlines}
              </div>
            </div>
            <Clock className="h-5 w-5 text-blue-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              setTimeScope('upcoming');
              setSelectedFilter('Holiday');
            }}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-4 py-3 text-left transition-colors hover:border-slate-600"
          >
            <div>
              <div className="text-[11px] font-medium text-slate-400">Scheduled Holidays &amp; Breaks</div>
              <div className="mt-0.5 font-mono text-lg font-bold text-white tabular-nums">
                {isLoading ? '—' : summaryCounts.upcomingHolidays}
              </div>
            </div>
            <Sparkles className="h-5 w-5 text-amber-400 shrink-0" />
          </button>
        </div>
      </div>

      {/* Filter, Scope & Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="mr-2 flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTimeScope('upcoming')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                timeScope === 'upcoming'
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Upcoming Only
            </button>
            <button
              type="button"
              onClick={() => setTimeScope('all')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                timeScope === 'all'
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              All Session Dates
            </button>
          </div>

          {(
            [
              'All',
              'Examination',
              'Deadlines',
              'Holiday',
              'Lectures',
              'Registration',
              'Payment',
              'ID Card',
            ] as const
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedFilter(cat)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedFilter === cat
                  ? 'bg-emerald-800 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search exams, holidays..."
            aria-label="Search academic calendar events"
            className="w-full rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Error State */}
      {fetchError && !isLoading && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-800">{fetchError}</p>
          <button
            type="button"
            onClick={() => void loadCalendar()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton State */}
      {isLoading ? (
        <div
          aria-label="Loading academic calendar events"
          className="grid grid-cols-1 gap-6 xl:grid-cols-12"
        >
          <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-6 space-y-4">
            <div className="h-5 w-48 rounded bg-slate-200" />
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="space-y-2 border-t border-slate-100 pt-4">
                <div className="h-3 w-32 rounded bg-slate-200" />
                <div className="h-4 w-3/4 rounded bg-slate-200" />
                <div className="h-3 w-full rounded bg-slate-100" />
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-6 space-y-4">
            <div className="h-6 w-40 rounded bg-slate-200" />
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 28 }).map((_, idx) => (
                <div key={idx} className="h-14 rounded-lg bg-slate-100" />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left Column: Upcoming Events & Milestones Feed */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
              <div>
                <h3 className="font-sans text-base font-semibold text-slate-900">
                  {timeScope === 'upcoming'
                    ? `Upcoming Events & Deadlines (${filteredEvents.length})`
                    : `All Session Milestones (${filteredEvents.length})`}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Select an event to inspect it on the calendar grid or export an .ics reminder.
                </p>
              </div>
            </div>

            {filteredEvents.length === 0 ? (
              <div className="py-10 text-center">
                <CalendarCheck2 className="mx-auto h-8 w-8 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  No matching academic events found
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Try switching to &ldquo;All Session Dates&rdquo; or resetting your category filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFilter('All');
                    setTimeScope('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {filteredEvents.map((ev) => {
                  const timing = getEventTimingStatus(ev, todayMs);
                  const isFocused = selectedDay === ev.date;

                  return (
                    <li
                      key={ev.id}
                      className={`py-4 transition-colors ${
                        isFocused ? 'bg-emerald-50/40 -mx-3 px-3 rounded-lg' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`font-semibold ${CATEGORY_TEXT_COLORS[ev.category]}`}
                          >
                            {ev.category}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono text-slate-700 tabular-nums">
                            {formatShortReadableDate(ev.date)}
                            {ev.endDate && ev.endDate !== ev.date
                              ? ` – ${formatShortReadableDate(ev.endDate)}`
                              : ''}
                          </span>
                        </div>

                        <span
                          className={`font-mono text-[11px] font-semibold tabular-nums ${
                            timing.status === 'ongoing'
                              ? 'text-emerald-700'
                              : timing.status === 'upcoming'
                              ? 'text-blue-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {timing.label}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => jumpToEventDate(ev)}
                        className="mt-1 block text-left text-sm font-semibold text-slate-950 hover:text-emerald-800"
                      >
                        {ev.title}
                      </button>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {ev.description}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => jumpToEventDate(ev)}
                          className="text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
                        >
                          Show on Calendar
                        </button>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => downloadEventIcs(ev, universityName)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
                        >
                          <Download className="h-3 w-3" />
                          <span>Save Reminder (.ics)</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Right Column: Interactive Monthly Grid */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-6 h-fit">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h3 className="font-display text-lg font-semibold text-slate-950">
                {MONTH_NAMES[month]} {year}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="rounded-lg border border-slate-300 p-1.5 text-slate-700 hover:bg-slate-50"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const freshToday = getTodayIsoAndParts();
                    setYear(freshToday.year);
                    setMonth(freshToday.month);
                    setSelectedDay(freshToday.iso);
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="rounded-lg border border-slate-300 p-1.5 text-slate-700 hover:bg-slate-50"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-500">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-1.5">
                  {d}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                <div key={`empty-${idx}`} className="h-16 rounded-lg bg-slate-50/50" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const iso = toIsoDate(year, month, dayNum);
                const dayEvents = calendarGridEvents.filter((ev) => eventCoversDate(ev, iso));
                const isSelected = selectedDay === iso;
                const isToday = iso === initialToday.iso;

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDay(iso)}
                    className={`flex h-16 flex-col justify-between rounded-lg border p-1.5 text-left transition-colors ${
                      isSelected
                        ? 'border-emerald-800 bg-emerald-50'
                        : dayEvents.length > 0
                        ? 'border-slate-300 bg-white hover:border-emerald-600'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          isToday ? 'text-blue-700 underline' : 'text-slate-900'
                        }`}
                      >
                        {dayNum}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="font-mono text-[10px] font-semibold text-emerald-800 tabular-nums">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>
                    {dayEvents.length > 0 && (
                      <div className="truncate text-[10px] font-medium text-slate-700">
                        {dayEvents[0].category}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Date Details */}
            <div className="mt-5 border-t border-slate-200 pt-4">
              <div className="text-xs font-semibold text-slate-900">
                Schedule for{' '}
                <span className="font-mono text-emerald-800 tabular-nums">
                  {formatShortReadableDate(selectedDay)}
                </span>
              </div>
              {selectedDayEvents.length === 0 ? (
                <p className="mt-1.5 text-xs text-slate-500">
                  No scheduled academic milestones on this specific date. Regular lectures and portal services remain open.
                </p>
              ) : (
                <div className="mt-2.5 space-y-2">
                  {selectedDayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className={`rounded-lg border p-3 text-xs ${CATEGORY_BOX_STYLES[ev.category]}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                        <span>{ev.title}</span>
                        <span className="font-mono text-[11px]">{ev.category}</span>
                      </div>
                      <p className="mt-1 opacity-90">{ev.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
