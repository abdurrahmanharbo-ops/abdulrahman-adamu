import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Info,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DEPARTMENTAL_LEVEL_REQUIREMENTS } from '../data/initialData';
import {
  calculateGrade,
  CourseRegistrationRecord,
  CourseRegistrationStatus,
  CourseRequirementCategory,
  PaymentRecord,
  ResultRecord,
  SiteSettings,
  Student,
  StudentClass,
  Subject,
} from '../types/srms';
import { downloadCourseRegistrationPdf } from '../utils/courseFormPdf';

interface CourseRegistrationPanelProps {
  student: Student;
  studentClass?: StudentClass;
  subjects: Subject[];
  results: ResultRecord[];
  payments: PaymentRecord[];
  courseRegistrations: CourseRegistrationRecord[];
  siteSettings: SiteSettings;
  onSaveCourseRegistration: (input: {
    studentId: string;
    targetLevel: string;
    session: string;
    semester: string;
    subjectIds: string[];
    status: CourseRegistrationStatus;
  }) => CourseRegistrationRecord | null;
}

type CourseFilterTab = 'all' | 'Core' | 'Required-GST' | 'Elective' | 'Carryover';

function inferLevel(subject: Subject): string {
  if (subject.level) return subject.level;
  const match = subject.subjectCode.match(/\b([1-4])\d{2}\b/);
  if (match) return `${match[1]}00 Level`;
  return '100 Level';
}

function inferSemester(subject: Subject): 'First Semester' | 'Second Semester' {
  if (subject.semester) return subject.semester;
  const match = subject.subjectCode.match(/\b\d{2}(\d)\b/);
  if (match) {
    const lastDigit = parseInt(match[1], 10);
    return lastDigit % 2 === 0 ? 'Second Semester' : 'First Semester';
  }
  return 'First Semester';
}

function inferCategory(subject: Subject): CourseRequirementCategory {
  if (subject.category) return subject.category;
  const code = subject.subjectCode.toUpperCase();
  if (code.startsWith('GST') || code.startsWith('ENT')) return 'GST';
  if (code.startsWith('CSC')) return 'Core';
  return 'Required';
}

function computeUpcomingDefaults(
  studentClass: StudentClass | undefined,
  siteSettings: SiteSettings
): { level: string; semester: 'First Semester' | 'Second Semester'; session: string } {
  const currentLevel = studentClass?.className ?? '100 Level';
  const currentSemester = studentClass?.classSemester ?? siteSettings.currentSemester;
  const currentSession = studentClass?.session ?? siteSettings.currentSession;

  if (currentSemester.toLowerCase().includes('first')) {
    return {
      level: currentLevel,
      semester: 'Second Semester',
      session: currentSession,
    };
  }

  // Student completed or is in Second Semester -> advance to next academic level First Semester
  const levelNum = parseInt(currentLevel, 10) || 100;
  const nextLevel = levelNum < 400 ? `${levelNum + 100} Level` : '400 Level';
  const nextSemester = levelNum < 400 ? 'First Semester' : 'Second Semester';
  const sessionParts = currentSession.split('/');
  const nextSession =
    levelNum < 400 && sessionParts.length === 2
      ? `${Number(sessionParts[0]) + 1}/${Number(sessionParts[1]) + 1}`
      : currentSession;

  return {
    level: nextLevel,
    semester: nextSemester,
    session: nextSession,
  };
}

export function CourseRegistrationPanel({
  student,
  studentClass,
  subjects,
  results,
  payments,
  courseRegistrations,
  siteSettings,
  onSaveCourseRegistration,
}: CourseRegistrationPanelProps) {
  const defaults = useMemo(
    () => computeUpcomingDefaults(studentClass, siteSettings),
    [studentClass, siteSettings]
  );

  const [targetLevel, setTargetLevel] = useState<string>(defaults.level);
  const [targetSemester, setTargetSemester] = useState<'First Semester' | 'Second Semester'>(
    defaults.semester
  );
  const [targetSession, setTargetSession] = useState<string>(defaults.session);
  const [filterTab, setFilterTab] = useState<CourseFilterTab>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  // Carryover detection: failed results ('F') that have not been passed in another attempt
  const carryoverSubjectIds = useMemo(() => {
    const studentResults = results.filter((r) => r.studentId === student.id);
    const passedSet = new Set<string>();
    const failedSet = new Set<string>();

    studentResults.forEach((r) => {
      const info = calculateGrade(r.caScore + r.examScore);
      if (info.passed) {
        passedSet.add(r.subjectId);
      } else {
        failedSet.add(r.subjectId);
      }
    });

    return new Set(Array.from(failedSet).filter((id) => !passedSet.has(id)));
  }, [results, student.id]);

  // Existing registration record for this student + selected target term
  const existingRecord = useMemo(
    () =>
      courseRegistrations.find(
        (r) =>
          r.studentId === student.id &&
          r.targetLevel === targetLevel &&
          r.semester === targetSemester &&
          r.session === targetSession
      ),
    [courseRegistrations, student.id, targetLevel, targetSemester, targetSession]
  );

  // Sync defaults when logged-in student switches
  useEffect(() => {
    setTargetLevel(defaults.level);
    setTargetSemester(defaults.semester);
    setTargetSession(defaults.session);
    setBannerMessage(null);
  }, [student.id, defaults.level, defaults.semester, defaults.session]);

  // Load saved registration or preselect compulsory Core/Required/GST/Carryover courses for the term
  useEffect(() => {
    if (existingRecord) {
      setSelectedIds(existingRecord.subjectIds);
      return;
    }

    const recommended = subjects
      .filter((sub) => {
        if (carryoverSubjectIds.has(sub.id)) return true;
        const lvl = inferLevel(sub);
        const sem = inferSemester(sub);
        const cat = inferCategory(sub);
        return lvl === targetLevel && sem === targetSemester && cat !== 'Elective';
      })
      .map((s) => s.id);

    setSelectedIds(recommended);
  }, [existingRecord, subjects, targetLevel, targetSemester, carryoverSubjectIds]);

  const levelRequirement =
    DEPARTMENTAL_LEVEL_REQUIREMENTS.find((r) => r.level === targetLevel) ??
    DEPARTMENTAL_LEVEL_REQUIREMENTS[0];

  // Eligible catalog for target level + semester + any carryover courses + cross-level electives
  const catalogEntries = useMemo(() => {
    return subjects
      .map((sub) => {
        const level = inferLevel(sub);
        const semester = inferSemester(sub);
        const category = inferCategory(sub);
        const isCarryover = carryoverSubjectIds.has(sub.id);
        const isCurrentTerm = level === targetLevel && semester === targetSemester;
        return {
          subject: sub,
          level,
          semester,
          category,
          isCarryover,
          isCurrentTerm,
        };
      })
      .filter((entry) => entry.isCurrentTerm || entry.isCarryover || selectedIds.includes(entry.subject.id))
      .sort((a, b) => {
        if (a.isCarryover !== b.isCarryover) return a.isCarryover ? -1 : 1;
        const order: Record<CourseRequirementCategory, number> = {
          Core: 0,
          Required: 1,
          GST: 2,
          Elective: 3,
        };
        if (order[a.category] !== order[b.category]) {
          return order[a.category] - order[b.category];
        }
        return a.subject.subjectCode.localeCompare(b.subject.subjectCode);
      });
  }, [subjects, targetLevel, targetSemester, carryoverSubjectIds, selectedIds]);

  const filteredCatalog = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return catalogEntries.filter((entry) => {
      if (filterTab === 'Core' && entry.category !== 'Core') return false;
      if (
        filterTab === 'Required-GST' &&
        entry.category !== 'Required' &&
        entry.category !== 'GST'
      ) {
        return false;
      }
      if (filterTab === 'Elective' && entry.category !== 'Elective') return false;
      if (filterTab === 'Carryover' && !entry.isCarryover) return false;
      if (q) {
        return (
          entry.subject.subjectCode.toLowerCase().includes(q) ||
          entry.subject.subjectName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [catalogEntries, filterTab, searchTerm]);

  const selectedSubjects = useMemo(
    () => subjects.filter((s) => selectedIds.includes(s.id)),
    [subjects, selectedIds]
  );

  const totalSelectedUnits = useMemo(
    () => selectedSubjects.reduce((sum, s) => sum + s.creditUnits, 0),
    [selectedSubjects]
  );

  const termCoreCourses = useMemo(
    () =>
      catalogEntries.filter(
        (e) => e.isCurrentTerm && e.category === 'Core'
      ),
    [catalogEntries]
  );

  const missingCoreCourses = useMemo(
    () => termCoreCourses.filter((e) => !selectedIds.includes(e.subject.id)),
    [termCoreCourses, selectedIds]
  );

  const selectedElectiveCount = useMemo(
    () =>
      selectedSubjects.filter((s) => inferCategory(s) === 'Elective').length,
    [selectedSubjects]
  );

  const missingCarryovers = useMemo(
    () =>
      catalogEntries.filter(
        (e) => e.isCarryover && !selectedIds.includes(e.subject.id)
      ),
    [catalogEntries, selectedIds]
  );

  const underMinUnits = totalSelectedUnits < levelRequirement.minUnits;
  const overMaxUnits = totalSelectedUnits > levelRequirement.maxUnits;
  const canSubmit =
    selectedIds.length > 0 &&
    missingCoreCourses.length === 0 &&
    !underMinUnits &&
    !overMaxUnits;

  const hasVerifiedTuition = payments.some(
    (p) =>
      p.studentId === student.id &&
      p.status === 'Verified' &&
      (p.feeId === 'fee-tuition' || p.feeTitle.toLowerCase().includes('tuition'))
  );

  const studentRegistrations = useMemo(
    () =>
      courseRegistrations.filter((r) => r.studentId === student.id),
    [courseRegistrations, student.id]
  );

  const toggleCourse = (subjectId: string) => {
    setBannerMessage(null);
    setSelectedIds((prev) =>
      prev.includes(subjectId)
        ? prev.filter((id) => id !== subjectId)
        : [...prev, subjectId]
    );
  };

  const handleSelectCompulsory = () => {
    const requiredIds = catalogEntries
      .filter((e) => e.isCarryover || e.category !== 'Elective')
      .map((e) => e.subject.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...requiredIds])));
    setBannerMessage({
      type: 'info',
      text: 'All compulsory Core, Departmental Required, GST, and Carryover courses for this semester have been selected.',
    });
  };

  const handleResetRecommended = () => {
    const recommended = catalogEntries
      .filter((e) => e.isCarryover || e.category !== 'Elective')
      .map((e) => e.subject.id);
    setSelectedIds(recommended);
    setBannerMessage({
      type: 'info',
      text: 'Selection reset to default compulsory courses for this level and semester.',
    });
  };

  const handleSave = (status: CourseRegistrationStatus) => {
    if (status === 'Submitted' && !canSubmit) {
      setBannerMessage({
        type: 'error',
        text: 'Please satisfy all departmental requirements (Core courses selected and credit units between 12 and 24) before submitting.',
      });
      return;
    }
    const saved = onSaveCourseRegistration({
      studentId: student.id,
      targetLevel,
      session: targetSession,
      semester: targetSemester,
      subjectIds: selectedIds,
      status,
    });
    if (saved) {
      setBannerMessage({
        type: 'success',
        text:
          status === 'Submitted'
            ? `Course registration submitted for ${saved.targetLevel} · ${saved.semester} (${saved.session}) with ${saved.totalCredits} credit units.`
            : `Draft saved for ${saved.targetLevel} · ${saved.semester} (${saved.totalCredits} credit units).`,
      });
    }
  };

  const handleDownloadCourseForm = (record?: CourseRegistrationRecord) => {
    const activeRecord: CourseRegistrationRecord = record ?? {
      id: existingRecord?.id ?? 'preview',
      studentId: student.id,
      matricNo: student.matricNo,
      studentName: student.fullName,
      targetLevel,
      session: targetSession,
      semester: targetSemester,
      subjectIds: selectedIds,
      totalCredits: totalSelectedUnits,
      status: existingRecord?.status ?? 'Draft',
      submittedAt: existingRecord?.submittedAt ?? new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    const formCourses = subjects.filter((s) => activeRecord.subjectIds.includes(s.id));
    const file = downloadCourseRegistrationPdf({
      student,
      registration: activeRecord,
      courses: formCourses,
      siteSettings,
    });
    setBannerMessage({
      type: 'success',
      text: `Downloaded course registration form: ${file}`,
    });
  };

  const unitPercent = Math.min(100, Math.round((totalSelectedUnits / levelRequirement.maxUnits) * 100));

  return (
    <div className="space-y-6">
      {/* Header & Term Selector */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="max-w-2xl">
            <div className="text-xs font-medium text-emerald-800">
              {siteSettings.departmentName} · Academic Course Registration
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-slate-950">
              Upcoming Semester Course Registration
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {levelRequirement.summary}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>
                Current Standing Level: <strong className="text-slate-800">{studentClass?.className ?? '100 Level'}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Recommended Upcoming Term:{' '}
                <strong className="text-emerald-800">
                  {defaults.level} ({defaults.semester})
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Credit Limit:{' '}
                <strong className="font-mono tabular-nums text-slate-800">
                  {levelRequirement.minUnits}–{levelRequirement.maxUnits} Units
                </strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="creg-level" className="block text-[11px] font-medium text-slate-600">
                Academic Level
              </label>
              <select
                id="creg-level"
                value={targetLevel}
                onChange={(e) => {
                  setTargetLevel(e.target.value);
                  setBannerMessage(null);
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                <option value="100 Level">100 Level</option>
                <option value="200 Level">200 Level</option>
                <option value="300 Level">300 Level</option>
                <option value="400 Level">400 Level</option>
              </select>
            </div>
            <div>
              <label htmlFor="creg-semester" className="block text-[11px] font-medium text-slate-600">
                Target Semester
              </label>
              <select
                id="creg-semester"
                value={targetSemester}
                onChange={(e) => {
                  setTargetSemester(e.target.value as 'First Semester' | 'Second Semester');
                  setBannerMessage(null);
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
              >
                <option value="First Semester">First Semester</option>
                <option value="Second Semester">Second Semester</option>
              </select>
            </div>
            <div>
              <label htmlFor="creg-session" className="block text-[11px] font-medium text-slate-600">
                Academic Session
              </label>
              <select
                id="creg-session"
                value={targetSession}
                onChange={(e) => {
                  setTargetSession(e.target.value);
                  setBannerMessage(null);
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-900"
              >
                <option value="2025/2026">2025/2026</option>
                <option value="2026/2027">2026/2027</option>
              </select>
            </div>
          </div>
        </div>

        {/* 4-Column Departmental Requirements & Credit Load KPI Strip */}
        <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="text-[11px] text-slate-500">Registered Credit Units</div>
            <div
              className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                overMaxUnits
                  ? 'text-red-700'
                  : underMinUnits
                  ? 'text-amber-700'
                  : 'text-emerald-800'
              }`}
            >
              {totalSelectedUnits}
              <span className="ml-1 text-xs font-normal text-slate-500">
                / {levelRequirement.maxUnits} Max
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full transition-all ${
                  overMaxUnits
                    ? 'bg-red-600'
                    : underMinUnits
                    ? 'bg-amber-500'
                    : 'bg-emerald-700'
                }`}
                style={{ width: `${unitPercent}%` }}
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="text-[11px] text-slate-500">Compulsory Core Courses</div>
            <div
              className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                missingCoreCourses.length === 0 ? 'text-emerald-800' : 'text-red-700'
              }`}
            >
              {termCoreCourses.length - missingCoreCourses.length}
              <span className="ml-1 text-xs font-normal text-slate-500">
                / {termCoreCourses.length} Selected
              </span>
            </div>
            <div className="mt-1 text-[11px] font-medium text-slate-600">
              {missingCoreCourses.length === 0
                ? 'All core modules met'
                : `${missingCoreCourses.length} core course missing`}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="text-[11px] text-slate-500">Electives & Carryover</div>
            <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
              {selectedElectiveCount}
              <span className="ml-1 text-xs font-normal text-slate-500">
                Elective{selectedElectiveCount === 1 ? '' : 's'}
              </span>
            </div>
            <div className="mt-1 text-[11px] font-medium text-slate-600">
              {carryoverSubjectIds.size === 0
                ? '0 carryover courses'
                : missingCarryovers.length === 0
                ? `${carryoverSubjectIds.size} carryover included`
                : `${missingCarryovers.length} carryover pending retake`}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="text-[11px] text-slate-500">Registration Status</div>
            <div
              className={`mt-1 text-sm font-bold ${
                existingRecord?.status === 'Submitted'
                  ? 'text-emerald-700'
                  : existingRecord?.status === 'Draft'
                  ? 'text-amber-700'
                  : 'text-slate-900'
              }`}
            >
              {existingRecord?.status === 'Submitted'
                ? 'Submitted & Cleared'
                : existingRecord?.status === 'Draft'
                ? 'Saved Draft'
                : 'Not Yet Submitted'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500 font-mono">
              {existingRecord ? `Updated ${existingRecord.submittedAt}` : `${selectedIds.length} courses staged`}
            </div>
          </div>
        </div>
      </div>

      {bannerMessage && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs ${
            bannerMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : bannerMessage.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : 'border-slate-200 bg-white text-slate-800'
          }`}
        >
          {bannerMessage.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          ) : bannerMessage.type === 'error' ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          )}
          <span>{bannerMessage.text}</span>
        </div>
      )}

      {/* Main 2-Column Course Selection & Basket Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Available Departmental Courses Catalog */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-950">
                Available Courses · {targetLevel} ({targetSemester})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Check or uncheck courses to build your semester schedule. Carryover courses appear first if applicable.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSelectCompulsory}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
                <span>Select Compulsory</span>
              </button>
              <button
                type="button"
                onClick={handleResetRecommended}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Search & Category Segmented Filter */}
          <div className="flex flex-col gap-3 border-y border-slate-200 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'all', label: 'All Courses' },
                  { id: 'Core', label: 'Core' },
                  { id: 'Required-GST', label: 'Required & GST' },
                  { id: 'Elective', label: 'Electives' },
                  ...(carryoverSubjectIds.size > 0
                    ? [{ id: 'Carryover' as const, label: `Carryover (${carryoverSubjectIds.size})` }]
                    : []),
                ] as Array<{ id: CourseFilterTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    filterTab === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search code or title..."
                className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900"
              />
            </div>
          </div>

          {/* Course Selection Table */}
          {filteredCatalog.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No courses match your current filter for {targetLevel} ({targetSemester}).
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-3 font-medium">Select</th>
                    <th className="py-2.5 font-medium">Course Code</th>
                    <th className="py-2.5 font-medium">Course Title & Prerequisites</th>
                    <th className="py-2.5 font-medium">Requirement</th>
                    <th className="py-2.5 text-right font-medium">Units</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCatalog.map((entry) => {
                    const checked = selectedIds.includes(entry.subject.id);
                    return (
                      <tr
                        key={entry.subject.id}
                        onClick={() => toggleCourse(entry.subject.id)}
                        className={`cursor-pointer transition-colors ${
                          checked ? 'bg-emerald-50/40 hover:bg-emerald-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 pr-3">
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCourse(entry.subject.id);
                            }}
                            className={`flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                              checked
                                ? 'border-emerald-800 bg-emerald-800 text-white'
                                : 'border-slate-300 bg-white text-transparent hover:border-slate-400'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </td>
                        <td className="py-3 font-mono font-semibold text-slate-950 whitespace-nowrap">
                          {entry.subject.subjectCode}
                        </td>
                        <td className="py-3 pr-3">
                          <div className="font-medium text-slate-900">
                            {entry.subject.subjectName}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            <span>{entry.level}</span>
                            <span aria-hidden="true">·</span>
                            <span>{entry.semester}</span>
                            {entry.subject.prerequisiteCode && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono text-slate-600">
                                  Prereq: {entry.subject.prerequisiteCode}
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3 whitespace-nowrap">
                          {entry.isCarryover ? (
                            <span className="font-semibold text-red-700">Carryover Retake</span>
                          ) : entry.category === 'Core' ? (
                            <span className="font-semibold text-emerald-800">Core (Compulsory)</span>
                          ) : entry.category === 'GST' ? (
                            <span className="font-semibold text-slate-700">GST Compulsory</span>
                          ) : entry.category === 'Required' ? (
                            <span className="font-semibold text-slate-800">Dept Required</span>
                          ) : (
                            <span className="font-medium text-slate-500">Elective</span>
                          )}
                        </td>
                        <td className="py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {entry.subject.creditUnits}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Registration Basket, Validation Rules & Submit Actions */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-950">
                  Selected Course Basket
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {targetLevel} · {targetSemester} ({targetSession})
                </p>
              </div>
              <span className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
                {totalSelectedUnits} Units
              </span>
            </div>

            {/* Selected list */}
            {selectedSubjects.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                Select courses from the catalog on the left to build your semester schedule.
              </div>
            ) : (
              <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto pr-1 text-xs">
                {selectedSubjects.map((sub) => (
                  <div key={sub.id} className="flex items-center justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-slate-900">
                          {sub.subjectCode}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {carryoverSubjectIds.has(sub.id) ? 'Carryover' : inferCategory(sub)}
                        </span>
                      </div>
                      <div className="truncate text-[11px] text-slate-600">{sub.subjectName}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">
                        {sub.creditUnits}u
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCourse(sub.id)}
                        title={`Remove ${sub.subjectCode}`}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Departmental Validation Rules Checklist */}
            <div className="space-y-2 border-t border-slate-200 pt-4 text-xs">
              <div className="font-semibold text-slate-900">Departmental Checks</div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">
                  Credit Load ({levelRequirement.minUnits}–{levelRequirement.maxUnits} units)
                </span>
                <span
                  className={`font-semibold ${
                    underMinUnits || overMaxUnits ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  {overMaxUnits
                    ? 'Exceeds Max'
                    : underMinUnits
                    ? 'Below Min'
                    : 'Valid Load'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Core Courses Included</span>
                <span
                  className={`font-semibold ${
                    missingCoreCourses.length === 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {missingCoreCourses.length === 0
                    ? 'Complete'
                    : `Missing ${missingCoreCourses.map((m) => m.subject.subjectCode).join(', ')}`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Tuition Clearance</span>
                <span
                  className={`font-semibold ${
                    hasVerifiedTuition ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {hasVerifiedTuition ? 'Verified' : 'Advisory Notice'}
                </span>
              </div>
            </div>

            {/* Submit & Export Buttons */}
            <div className="space-y-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => handleSave('Submitted')}
                disabled={!canSubmit}
                className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors ${
                  canSubmit
                    ? 'bg-emerald-800 text-white hover:bg-emerald-900'
                    : 'cursor-not-allowed bg-slate-200 text-slate-500'
                }`}
              >
                <ClipboardCheck className="h-4 w-4" />
                <span>
                  {existingRecord?.status === 'Submitted'
                    ? 'Update Submitted Registration'
                    : 'Submit Course Registration'}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSave('Draft')}
                  disabled={selectedIds.length === 0}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Save Draft</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadCourseForm()}
                  disabled={selectedIds.length === 0}
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Course Form PDF</span>
                </button>
              </div>
            </div>
          </div>

          {/* Registered Slips History */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
            <h3 className="text-sm font-semibold text-slate-950">
              Your Registered Terms ({studentRegistrations.length})
            </h3>
            {studentRegistrations.length === 0 ? (
              <p className="text-xs text-slate-500">
                No course registrations saved yet for {student.fullName}. Select your courses and click Submit Course Registration.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {studentRegistrations.map((reg) => (
                  <div key={reg.id} className="py-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {reg.targetLevel} · {reg.semester}
                      </span>
                      <span
                        className={`font-semibold ${
                          reg.status === 'Submitted' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {reg.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-mono">
                        {reg.session} · {reg.subjectIds.length} courses · {reg.totalCredits} units
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setTargetLevel(reg.targetLevel);
                            setTargetSemester(
                              reg.semester as 'First Semester' | 'Second Semester'
                            );
                            setTargetSession(reg.session);
                          }}
                          className="font-semibold text-emerald-800 hover:underline"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadCourseForm(reg)}
                          className="font-semibold text-slate-700 hover:underline"
                        >
                          PDF
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
