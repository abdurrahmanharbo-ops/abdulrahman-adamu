import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  RotateCcw,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  AcademicCalendarEvent,
  CourseRegistrationRecord,
  PaymentRecord,
  ResultRecord,
  SiteSettings,
  Student,
  StudentClass,
  Subject,
} from '../types/srms';

export type StudentDashboardNavTab =
  | 'home'
  | 'print-center'
  | 'id-card'
  | 'calendar'
  | 'payments'
  | 'results'
  | 'course-reg'
  | 'materials'
  | 'campus-gallery'
  | 'courses';

type AlertCategoryFilter = 'all' | 'exam' | 'deadline' | 'grades';
type AlertUrgency = 'urgent' | 'upcoming' | 'info' | 'cleared';

interface StudentAlertItem {
  id: string;
  category: Exclude<AlertCategoryFilter, 'all'>;
  typeLabel: string;
  urgency: AlertUrgency;
  urgencyLabel: string;
  title: string;
  message: string;
  dateLabel: string;
  countdownLabel: string;
  sortPriority: number;
  sortDateMs: number;
  actionLabel: string;
  targetTab: StudentDashboardNavTab;
}

interface StudentNotificationPanelProps {
  student: Student;
  studentClass?: StudentClass;
  calendarEvents: AcademicCalendarEvent[];
  results: ResultRecord[];
  subjects: Subject[];
  classes: StudentClass[];
  payments: PaymentRecord[];
  courseRegistrations: CourseRegistrationRecord[];
  siteSettings: SiteSettings;
  onNavigateTab: (tab: StudentDashboardNavTab) => void;
}

const MS_PER_DAY = 86_400_000;

function parseLocalDateOnly(isoDate: string): Date | null {
  const parts = isoDate.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) return null;
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function getTodayLocalDate(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function formatReadableDate(isoDate: string): string {
  const d = parseLocalDateOnly(isoDate);
  if (!d) return isoDate;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatCountdownText(diffDays: number, prefixFuture = 'In', suffixPast = 'ago'): string {
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return `${prefixFuture} 1 day`;
  if (diffDays > 1) return `${prefixFuture} ${diffDays} days`;
  const absDays = Math.abs(diffDays);
  if (absDays === 1) return `1 day ${suffixPast}`;
  return `${absDays} days ${suffixPast}`;
}

export function StudentNotificationPanel({
  student,
  studentClass,
  calendarEvents,
  results,
  subjects,
  classes,
  payments,
  courseRegistrations,
  siteSettings,
  onNavigateTab,
}: StudentNotificationPanelProps) {
  const storageKeyRead = `jsumahs_alerts_read_${student.id}`;
  const storageKeyDismissed = `jsumahs_alerts_dismissed_${student.id}`;

  const [filter, setFilter] = useState<AlertCategoryFilter>('all');
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKeyRead);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKeyDismissed);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const rawRead = localStorage.getItem(storageKeyRead);
      setReadIds(rawRead ? (JSON.parse(rawRead) as string[]) : []);
      const rawDismissed = localStorage.getItem(storageKeyDismissed);
      setDismissedIds(rawDismissed ? (JSON.parse(rawDismissed) as string[]) : []);
    } catch {
      setReadIds([]);
      setDismissedIds([]);
    }
  }, [storageKeyDismissed, storageKeyRead]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKeyRead, JSON.stringify(readIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [readIds, storageKeyRead]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKeyDismissed, JSON.stringify(dismissedIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [dismissedIds, storageKeyDismissed]);

  const allAlerts = useMemo<StudentAlertItem[]>(() => {
    const today = getTodayLocalDate();
    const todayMs = today.getTime();
    const alerts: StudentAlertItem[] = [];

    const studentPayments = payments.filter((p) => p.studentId === student.id);
    const hasVerifiedIdCard = studentPayments.some(
      (p) =>
        p.status === 'Verified' &&
        (p.feeId === 'fee-id-card' || p.feeTitle.toLowerCase().includes('id card'))
    );
    const hasVerifiedTuition = studentPayments.some(
      (p) =>
        p.status === 'Verified' &&
        (p.feeId === 'fee-tuition' || p.feeTitle.toLowerCase().includes('tuition'))
    );
    const hasVerifiedExamFee = studentPayments.some(
      (p) =>
        p.status === 'Verified' &&
        (p.feeId === 'fee-exam' || p.feeTitle.toLowerCase().includes('exam'))
    );
    const hasSubmittedCourseReg = courseRegistrations.some(
      (r) => r.studentId === student.id && r.status === 'Submitted'
    );

    // 1. Calendar-driven Examination & Assessment Period Alerts
    calendarEvents.forEach((ev) => {
      const start = parseLocalDateOnly(ev.date);
      if (!start) return;
      const end = ev.endDate ? parseLocalDateOnly(ev.endDate) ?? start : start;
      const startDiff = Math.round((start.getTime() - todayMs) / MS_PER_DAY);
      const endDiff = Math.round((end.getTime() - todayMs) / MS_PER_DAY);

      const lowerTitle = `${ev.title} ${ev.description}`.toLowerCase();
      const isExamOrAssessment =
        ev.category === 'Examination' ||
        (ev.category === 'Lectures' &&
          (lowerTitle.includes('ca') ||
            lowerTitle.includes('assessment') ||
            lowerTitle.includes('practical') ||
            lowerTitle.includes('exam')));

      if (isExamOrAssessment) {
        if (endDiff < -14) return; // Skip old completed exam events (> 2 weeks old)

        const isOngoing = startDiff <= 0 && endDiff >= 0;
        const isResultRelease = lowerTitle.includes('result publication');
        const dateRange =
          ev.endDate && ev.endDate !== ev.date
            ? `${formatReadableDate(ev.date)} – ${formatReadableDate(ev.endDate)}`
            : formatReadableDate(ev.date);

        let urgency: AlertUrgency = 'upcoming';
        let urgencyLabel = 'Upcoming Exam';
        let sortPriority = 2;

        if (isOngoing) {
          urgency = 'urgent';
          urgencyLabel = 'Exam Period Active';
          sortPriority = 0;
        } else if (startDiff >= 0 && startDiff <= 14) {
          urgency = 'urgent';
          urgencyLabel = isResultRelease ? 'Upcoming Release' : 'Approaching Soon';
          sortPriority = 1;
        } else if (startDiff < 0) {
          urgency = 'info';
          urgencyLabel = 'Recently Concluded';
          sortPriority = 4;
        }

        const clearanceNote =
          !isResultRelease && !hasVerifiedIdCard
            ? ' Verified Student ID Card clearance is required before entering exam halls.'
            : '';

        alerts.push({
          id: `cal-exam-${ev.id}`,
          category: 'exam',
          typeLabel: isResultRelease ? 'Result Schedule' : 'Exam Period',
          urgency,
          urgencyLabel,
          title: ev.title,
          message: `${ev.description}${clearanceNote}`,
          dateLabel: dateRange,
          countdownLabel: isOngoing
            ? formatCountdownText(endDiff, 'Ends in', 'ended')
            : formatCountdownText(startDiff, 'Starts in', 'ago'),
          sortPriority,
          sortDateMs: start.getTime(),
          actionLabel: isResultRelease
            ? 'Check Results'
            : !hasVerifiedIdCard
            ? 'ID Card Clearance'
            : 'View Calendar',
          targetTab: isResultRelease
            ? 'results'
            : !hasVerifiedIdCard
            ? 'id-card'
            : 'calendar',
        });
        return;
      }

      // 2. Calendar-driven Registration, ID Card & Fee Deadlines
      if (
        ev.category === 'Registration' ||
        ev.category === 'ID Card' ||
        ev.category === 'Payment'
      ) {
        const deadline = end;
        const deadlineDiff = Math.round((deadline.getTime() - todayMs) / MS_PER_DAY);
        if (deadlineDiff < -21) return; // Ignore deadlines older than 3 weeks

        const isCompleted =
          (ev.category === 'ID Card' && hasVerifiedIdCard) ||
          (ev.category === 'Payment' && hasVerifiedTuition && hasVerifiedExamFee) ||
          (ev.category === 'Registration' &&
            hasSubmittedCourseReg &&
            Boolean(student.passportPhoto));

        const dateRange =
          ev.endDate && ev.endDate !== ev.date
            ? `${formatReadableDate(ev.date)} – ${formatReadableDate(ev.endDate)}`
            : formatReadableDate(ev.date);

        let urgency: AlertUrgency = 'upcoming';
        let urgencyLabel = 'Deadline Ahead';
        let sortPriority = 2;

        if (isCompleted) {
          urgency = 'cleared';
          urgencyLabel = 'Completed';
          sortPriority = 5;
        } else if (deadlineDiff < 0) {
          urgency = 'urgent';
          urgencyLabel = 'Deadline Passed';
          sortPriority = 0;
        } else if (deadlineDiff <= 7) {
          urgency = 'urgent';
          urgencyLabel = 'Closing Soon';
          sortPriority = 0;
        }

        let targetTab: StudentDashboardNavTab = 'calendar';
        let actionLabel = 'View Calendar';
        let tailoredNote = ev.description;

        if (ev.category === 'Registration') {
          targetTab = hasSubmittedCourseReg ? 'id-card' : 'course-reg';
          actionLabel = hasSubmittedCourseReg ? 'Review Registration' : 'Register Courses';
          if (!hasSubmittedCourseReg) {
            tailoredNote = `${ev.description} Your course registration is still pending submission.`;
          } else if (!student.passportPhoto) {
            tailoredNote = `${ev.description} Upload your passport photograph to complete registration.`;
            targetTab = 'id-card';
            actionLabel = 'Upload Passport';
          }
        } else if (ev.category === 'ID Card') {
          targetTab = hasVerifiedIdCard ? 'print-center' : 'id-card';
          actionLabel = hasVerifiedIdCard ? 'Print ID Card' : 'Pay & Unlock ID';
          if (!hasVerifiedIdCard) {
            tailoredNote = `${ev.description} Your ID Card fee is not yet verified.`;
          }
        } else if (ev.category === 'Payment') {
          targetTab = 'payments';
          actionLabel = isCompleted ? 'View Receipts' : 'Pay Fees Now';
          if (!isCompleted) {
            tailoredNote = `${ev.description} Complete Tuition & Exam fee verification on the Payments tab.`;
          }
        }

        alerts.push({
          id: `cal-deadline-${ev.id}`,
          category: 'deadline',
          typeLabel: `${ev.category} Deadline`,
          urgency,
          urgencyLabel,
          title: ev.title,
          message: tailoredNote,
          dateLabel: dateRange,
          countdownLabel: isCompleted
            ? 'Requirement cleared'
            : deadlineDiff === 0
            ? 'Due today'
            : deadlineDiff > 0
            ? `Closes in ${deadlineDiff} day${deadlineDiff === 1 ? '' : 's'}`
            : `Passed ${Math.abs(deadlineDiff)} day${Math.abs(deadlineDiff) === 1 ? '' : 's'} ago`,
          sortPriority,
          sortDateMs: deadline.getTime(),
          actionLabel,
          targetTab,
        });
      }
    });

    // 3. New Grade Uploads (grouped by class + postedDate for clarity, anchored to calendar schedule)
    const studentResults = results.filter((r) => r.studentId === student.id);
    if (studentResults.length > 0) {
      const grouped = new Map<
        string,
        {
          classId: string;
          postedDate: string;
          records: ResultRecord[];
        }
      >();

      studentResults.forEach((rec) => {
        const key = `${rec.classId}__${rec.postedDate}`;
        const existing = grouped.get(key);
        if (existing) {
          existing.records.push(rec);
        } else {
          grouped.set(key, {
            classId: rec.classId,
            postedDate: rec.postedDate,
            records: [rec],
          });
        }
      });

      const sortedBatches = Array.from(grouped.values()).sort((a, b) =>
        b.postedDate.localeCompare(a.postedDate)
      );

      // Show up to the 3 most recent grade upload batches so the panel stays crisp
      sortedBatches.slice(0, 3).forEach((batch, index) => {
        const cls = classes.find((c) => c.id === batch.classId);
        const courseCodes = batch.records
          .map((r) => subjects.find((s) => s.id === r.subjectId)?.subjectCode)
          .filter((code): code is string => Boolean(code));
        const postedDateObj = parseLocalDateOnly(batch.postedDate);
        const ageDays = postedDateObj
          ? Math.round((todayMs - postedDateObj.getTime()) / MS_PER_DAY)
          : 99;
        const isCurrentClass = studentClass?.id === batch.classId || index === 0;
        const updaters = Array.from(new Set(batch.records.map((r) => r.updatedBy)));

        alerts.push({
          id: `grade-upload-${batch.classId}-${batch.postedDate}-${batch.records.length}`,
          category: 'grades',
          typeLabel: 'Grade Upload',
          urgency: ageDays <= 45 || isCurrentClass ? 'info' : 'cleared',
          urgencyLabel: ageDays <= 14 ? 'Just Uploaded' : 'Grades Available',
          title: `${cls ? `${cls.className} · ${cls.classSemester}` : 'Semester'} Grades Uploaded (${batch.records.length} Course${batch.records.length === 1 ? '' : 's'})`,
          message: `Uploaded for ${courseCodes.length > 0 ? courseCodes.join(', ') : `${batch.records.length} courses`} by ${updaters.join(' & ')}. Open your result sheet or generate a formal transcript PDF.`,
          dateLabel: formatReadableDate(batch.postedDate),
          countdownLabel:
            ageDays === 0
              ? 'Uploaded today'
              : ageDays > 0
              ? `Posted ${ageDays} day${ageDays === 1 ? '' : 's'} ago`
              : 'Scheduled upload',
          sortPriority: ageDays <= 14 ? 1 : 3,
          sortDateMs: postedDateObj ? postedDateObj.getTime() : 0,
          actionLabel: 'Inspect Grades',
          targetTab: 'results',
        });
      });
    } else {
      const nextPubEvent = calendarEvents.find(
        (ev) =>
          ev.category === 'Examination' &&
          ev.title.toLowerCase().includes('result publication')
      );
      alerts.push({
        id: `grade-awaiting-${student.id}`,
        category: 'grades',
        typeLabel: 'Grade Status',
        urgency: 'info',
        urgencyLabel: 'Awaiting Upload',
        title: `No ${siteSettings.currentSemester} grades uploaded yet`,
        message: nextPubEvent
          ? `Lecturers have not posted new scores to your profile yet. Official result publication is scheduled on ${formatReadableDate(nextPubEvent.date)}.`
          : 'Lecturers have not posted examination scores to your profile yet. New grade uploads will appear here automatically.',
        dateLabel: nextPubEvent ? formatReadableDate(nextPubEvent.date) : siteSettings.currentSession,
        countdownLabel: 'Pending lecturer upload',
        sortPriority: 4,
        sortDateMs: todayMs,
        actionLabel: 'View Results Tab',
        targetTab: 'results',
      });
    }

    return alerts.sort((a, b) => {
      if (a.sortPriority !== b.sortPriority) return a.sortPriority - b.sortPriority;
      if (a.category === 'grades' && b.category === 'grades') {
        return b.sortDateMs - a.sortDateMs;
      }
      return a.sortDateMs - b.sortDateMs;
    });
  }, [
    calendarEvents,
    classes,
    courseRegistrations,
    payments,
    results,
    siteSettings.currentSemester,
    siteSettings.currentSession,
    student.id,
    student.passportPhoto,
    studentClass?.id,
    subjects,
  ]);

  const activeAlerts = useMemo(
    () => allAlerts.filter((a) => !dismissedIds.includes(a.id)),
    [allAlerts, dismissedIds]
  );

  const visibleAlerts = useMemo(() => {
    if (filter === 'all') return activeAlerts;
    return activeAlerts.filter((a) => a.category === filter);
  }, [activeAlerts, filter]);

  const unreadCount = useMemo(
    () => activeAlerts.filter((a) => !readIds.includes(a.id)).length,
    [activeAlerts, readIds]
  );

  const counts = useMemo(() => {
    return {
      all: activeAlerts.length,
      exam: activeAlerts.filter((a) => a.category === 'exam').length,
      deadline: activeAlerts.filter((a) => a.category === 'deadline').length,
      grades: activeAlerts.filter((a) => a.category === 'grades').length,
    };
  }, [activeAlerts]);

  const handleMarkRead = (id: string) => {
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleMarkAllRead = () => {
    setReadIds((prev) => Array.from(new Set([...prev, ...activeAlerts.map((a) => a.id)])));
  };

  const handleDismiss = (id: string) => {
    setDismissedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleRestoreDismissed = () => {
    setDismissedIds([]);
  };

  const handleOpenAlertTarget = (alert: StudentAlertItem) => {
    handleMarkRead(alert.id);
    onNavigateTab(alert.targetTab);
  };

  const renderUrgencyMarker = (alert: StudentAlertItem) => {
    if (alert.urgency === 'urgent') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{alert.urgencyLabel}</span>
        </span>
      );
    }
    if (alert.urgency === 'cleared') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{alert.urgencyLabel}</span>
        </span>
      );
    }
    if (alert.category === 'grades') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
          <FileCheck2 className="h-3.5 w-3.5 shrink-0" />
          <span>{alert.urgencyLabel}</span>
        </span>
      );
    }
    if (alert.category === 'deadline') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <ClipboardCheck className="h-3.5 w-3.5 shrink-0 text-blue-700" />
          <span>{alert.urgencyLabel}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
        <CalendarClock className="h-3.5 w-3.5 shrink-0" />
        <span>{alert.urgencyLabel}</span>
      </span>
    );
  };

  return (
    <section
      aria-label="Academic Notifications and Deadlines"
      className="no-print overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      {/* Header Bar */}
      <div className="flex flex-col gap-4 border-b border-slate-200 bg-slate-950 px-6 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-emerald-400">
            <Bell className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-sans text-sm font-semibold text-white sm:text-base">
                Academic Alerts &amp; Notifications
              </h3>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                · {unreadCount} unread of {activeAlerts.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-300">
              Live calendar reminders for upcoming examination periods, registration deadlines, and lecturer grade uploads.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
            >
              <CheckCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Mark All Read</span>
            </button>
          )}
          {dismissedIds.length > 0 && (
            <button
              type="button"
              onClick={handleRestoreDismissed}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5 text-blue-400" />
              <span>Restore ({dismissedIds.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-6 py-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {(
            [
              { id: 'all', label: `All Alerts (${counts.all})` },
              { id: 'exam', label: `Exam Periods (${counts.exam})` },
              { id: 'deadline', label: `Deadlines (${counts.deadline})` },
              { id: 'grades', label: `Grade Uploads (${counts.grades})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('calendar')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
        >
          <span>Full Academic Calendar</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Alert List or Empty State */}
      {visibleAlerts.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-700" />
          <p className="mt-2 text-sm font-semibold text-slate-900">
            {activeAlerts.length === 0
              ? 'All academic notifications acknowledged'
              : 'No alerts in this category'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {activeAlerts.length === 0
              ? 'You have dismissed all current reminders. Restore dismissed alerts anytime or inspect the full academic calendar.'
              : 'Switch back to All Alerts to review other upcoming deadlines, exam periods, and grade uploads.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {filter !== 'all' && (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Show All Alerts
              </button>
            )}
            {dismissedIds.length > 0 && (
              <button
                type="button"
                onClick={handleRestoreDismissed}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Restore Dismissed Alerts
              </button>
            )}
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {visibleAlerts.map((alert) => {
            const isRead = readIds.includes(alert.id);
            return (
              <li
                key={alert.id}
                className={`flex flex-col gap-3 px-6 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  isRead ? 'bg-white' : 'bg-slate-50/70'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    {renderUrgencyMarker(alert)}
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-medium text-slate-600">{alert.typeLabel}</span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {alert.dateLabel}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      {alert.countdownLabel}
                    </span>
                    {!isRead && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-semibold text-blue-700">Unread</span>
                      </>
                    )}
                  </div>

                  <div className="text-sm font-semibold text-slate-950">
                    {alert.title}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {alert.message}
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenAlertTarget(alert)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-900 whitespace-nowrap shrink-0"
                  >
                    <span>{alert.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  {!isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(alert.id)}
                      title="Mark as read"
                      aria-label={`Mark ${alert.title} as read`}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950 whitespace-nowrap shrink-0"
                    >
                      Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDismiss(alert.id)}
                    title="Dismiss notification"
                    aria-label={`Dismiss ${alert.title}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
