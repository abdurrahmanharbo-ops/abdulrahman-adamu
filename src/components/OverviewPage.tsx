import { ArrowRight, BookOpen, CalendarDays, FileSpreadsheet, ShieldCheck, Users } from 'lucide-react';
import { PROJECT_METADATA } from '../data/initialData';
import {
  AcademicCalendarEvent,
  AppView,
  calculateGrade,
  ResultRecord,
  Student,
  StudentClass,
  Subject,
} from '../types/srms';
import { CampusGalleryGrid } from './CampusGalleryGrid';

interface OverviewPageProps {
  onNavigate: (view: AppView) => void;
  onQuickLookup: (matricNo: string) => void;
  students: Student[];
  classes: StudentClass[];
  subjects: Subject[];
  results: ResultRecord[];
  calendarEvents: AcademicCalendarEvent[];
}

export function OverviewPage({
  onNavigate,
  onQuickLookup,
  students,
  classes,
  subjects,
  results,
  calendarEvents,
}: OverviewPageProps) {
  // Featured student preview (Abdurrahman Adamu - 23/SCC/COM/0020)
  const sampleStudent = students[0];
  const sampleClass = classes.find((c) => c.id === sampleStudent?.classId);
  const sampleResults = results.filter((r) => r.studentId === sampleStudent?.id);

  let totalPoints = 0;
  let totalUnits = 0;
  sampleResults.forEach((r) => {
    const subj = subjects.find((s) => s.id === r.subjectId);
    const units = subj?.creditUnits ?? 3;
    const g = calculateGrade(r.caScore + r.examScore);
    totalPoints += g.point * units;
    totalUnits += units;
  });
  const sampleGpa = totalUnits > 0 ? (totalPoints / totalUnits).toFixed(2) : '0.00';

  return (
    <div className="bg-slate-50">
      {/* Hero Split — Black, Green & Blue Architectural Showcase */}
      <section className="border-b border-slate-800 bg-slate-950 text-white">
        <div className="mx-auto max-w-[1440px] px-6 py-14 lg:px-10 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
            {/* Left Column: Thesis Context & Primary Actions */}
            <div className="flex flex-col justify-center lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-emerald-400">
                <span>Department of Computer Science</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-blue-400">Jigawa State University of Medical and Allied Health Science Majia</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-slate-400">November 2026</span>
              </div>

              <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl [text-wrap:balance] leading-[1.12]">
                Automated Student Result Management System
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300">
                An interactive web platform replacing manual paper grading and standalone Excel spreadsheets with centralized academic records, instant Matriculation Number result retrieval, course registration, and parent-ready PDF transcripts.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
                >
                  <span>Login / Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('student-portal')}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
                >
                  <span>Student Portal & Registration</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('owner-portal')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <span>Owner Portal</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('staff-dashboard')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-transparent px-5 py-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-900 whitespace-nowrap shrink-0"
                >
                  <span>HOD & Staff</span>
                </button>
              </div>

              <div className="mt-10 border-t border-slate-800 pt-6 text-xs text-slate-400">
                <span className="font-medium text-white">{PROJECT_METADATA.author}</span>
                <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
                <span className="font-mono text-emerald-400 tabular-nums">{PROJECT_METADATA.matricNo}</span>
                <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
                <span>Supervised by {PROJECT_METADATA.supervisor}</span>
                <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
                <span>{PROJECT_METADATA.institution}</span>
              </div>
            </div>

            {/* Right Column: Live Transcript Preview */}
            <div className="flex flex-col lg:col-span-5">
              <div className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-white p-6 text-slate-900">
                <div>
                  <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                    <div>
                      <div className="text-xs font-semibold text-blue-700">
                        Live Result Sheet Preview
                      </div>
                      <h2 className="mt-1 font-sans text-base font-semibold text-slate-950">
                        {sampleStudent ? sampleStudent.fullName : 'Abdurrahman Adamu'}
                      </h2>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono tabular-nums">
                          {sampleStudent?.matricNo ?? '23/SCC/COM/0020'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{sampleClass?.className ?? '400 Level'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{sampleClass?.classSemester ?? 'First Semester'}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-500">Semester GPA</div>
                      <div className="font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
                        {sampleGpa}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 font-medium">Course</th>
                          <th className="py-2 text-right font-medium">CA</th>
                          <th className="py-2 text-right font-medium">Exam</th>
                          <th className="py-2 text-right font-medium">Total</th>
                          <th className="py-2 text-right font-medium">Grade</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/80">
                        {sampleResults.slice(0, 4).map((r) => {
                          const subj = subjects.find((s) => s.id === r.subjectId);
                          const total = r.caScore + r.examScore;
                          const g = calculateGrade(total);
                          return (
                            <tr key={r.id}>
                              <td className="py-2.5 pr-2 font-medium text-slate-900">
                                <span className="font-mono text-blue-800">{subj?.subjectCode}</span>{' '}
                                <span className="hidden sm:inline text-slate-700">{subj?.subjectName}</span>
                              </td>
                              <td className="py-2.5 text-right font-mono tabular-nums text-slate-600">
                                {r.caScore}
                              </td>
                              <td className="py-2.5 text-right font-mono tabular-nums text-slate-600">
                                {r.examScore}
                              </td>
                              <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-slate-950">
                                {total}
                              </td>
                              <td className="py-2.5 text-right font-mono font-semibold text-emerald-700">
                                {g.grade}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">
                  <span className="text-xs text-slate-500">
                    Click to inspect full transcript & PDF slip
                  </span>
                  <button
                    type="button"
                    onClick={() => onQuickLookup(sampleStudent?.matricNo ?? '23/SCC/COM/0020')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0"
                  >
                    <span>View Full Sheet</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Architectural Summary Strip */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-y divide-slate-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0 px-6 lg:px-10">
          <div className="py-6 sm:pr-6">
            <div className="font-mono text-2xl font-semibold text-slate-950 tabular-nums">
              {students.length}
            </div>
            <div className="mt-1 text-xs font-medium text-slate-600">
              Registered Students · {classes.length} Active Classes
            </div>
          </div>
          <div className="py-6 sm:px-6">
            <div className="font-mono text-2xl font-semibold text-slate-950 tabular-nums">
              {subjects.length}
            </div>
            <div className="mt-1 text-xs font-medium text-slate-600">
              Departmental Courses · 5 Core Modules
            </div>
          </div>
          <div className="py-6 sm:px-6">
            <div className="font-mono text-2xl font-semibold text-slate-950 tabular-nums">
              {results.length}
            </div>
            <div className="mt-1 text-xs font-medium text-slate-600">
              Published Exam Records · 6 Relational Tables
            </div>
          </div>
          <div className="py-6 sm:pl-6">
            <div className="font-mono text-2xl font-semibold text-slate-950 tabular-nums">
              PDF
            </div>
            <div className="mt-1 text-xs font-medium text-slate-600">
              Instant Student & Parent Result Export
            </div>
          </div>
        </div>
      </section>

      {/* JSUMAHS Campus Photography */}
      <section className="mx-auto max-w-[1440px] px-6 pt-12 lg:px-10">
        <CampusGalleryGrid />
      </section>

      {/* 3 Role Workspaces */}
      <section className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-semibold text-slate-950 sm:text-3xl">
            Dedicated Portals for Students, Staff, and Website Owner
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Designed around Jigawa State University of Medical and Allied Health Science Majia’s Department of Computer Science workflow—supporting direct student registration, fee payment registration, HOD/Lecturer grading, and full Owner administration.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Students & Payments */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-700">01 · Register & Direct Dashboard</span>
                <Users className="h-4 w-4 text-emerald-700" />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-slate-950">
                Student Account & Payments
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Students can sign in or register directly to register semester courses, pay university fees, print ID cards, and download PDF results.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('student-portal')}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-900"
            >
              <span>Open Student Portal</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Website Owner */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950 p-6 text-white">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-400">02 · Super Admin Control</span>
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-white">
                Website Owner Portal
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Full platform ownership for Abdurrahman Adamu to approve or reject payment registrations, manage bank accounts, and update institutional settings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('owner-portal')}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300"
            >
              <span>Open Owner Portal</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* HOD, Staff & Thesis */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-emerald-800">03 · Grading & Thesis</span>
                <BookOpen className="h-4 w-4 text-slate-400" />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-slate-900">
                HOD Console & Research Paper
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                HODs and lecturers manage classes, subjects, and exam scores, while the Research section documents the full thesis, UML/Schema diagrams, and Django source code.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('staff-dashboard')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:text-emerald-950"
              >
                <span>Staff Console</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('research-paper')}
                className="text-sm font-medium text-slate-600 underline underline-offset-4 hover:text-slate-950"
              >
                Thesis Paper
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Why Automated SRMS Matters (Chapter 1 & 3 Summary) */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <FileSpreadsheet className="h-4 w-4 text-emerald-800" />
                <span>Existing System vs Proposed SRMS</span>
              </div>
              <h2 className="mt-3 font-display text-2xl font-semibold text-slate-950">
                Solving Manual Record Bottlenecks
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Before computerization, lecturers relied on standalone Microsoft Excel sheets and paper ledgers—creating risks of misplaced records, delayed student access, and zero parent visibility.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-8">
              {[
                {
                  num: '01.',
                  title: 'Centralized Relational Integrity',
                  body: 'All student records, subject combinations, and scores reside in a normalized 6-table relational schema enforcing foreign-key consistency.',
                },
                {
                  num: '02.',
                  title: 'Remote Access on Desktop & Mobile',
                  body: 'Students no longer need to call lecturers or course representatives; results are searchable anytime from a computer or mobile phone.',
                },
                {
                  num: '03.',
                  title: 'Direct Parent PDF Dispatch',
                  body: 'Bridges the communication gap between lecturers, HODs, and parents through downloadable and emailable PDF result spreadsheets.',
                },
                {
                  num: '04.',
                  title: 'Early Performance Diagnostics',
                  body: 'Centralized grading highlights slow-learning or carryover courses immediately so lecturers can intervene before graduation.',
                },
              ].map((item) => (
                <div key={item.num} className="border-t border-slate-200 pt-4">
                  <div className="text-sm font-semibold text-slate-900">
                    <span className="mr-2 font-mono text-emerald-800">{item.num}</span>
                    {item.title}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      {/* Academic Calendar Highlights */}
      <section className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-[1440px] px-6 py-14 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                <CalendarDays className="h-4 w-4" />
                <span>2025/2026 Academic Calendar</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-semibold text-slate-950">
                Key University Dates & Payment Deadlines
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('student-portal')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:text-emerald-950"
            >
              <span>Open Student Portal Calendar</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {calendarEvents.slice(0, 4).map((ev) => (
              <div key={ev.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="font-mono text-xs font-semibold text-emerald-800 tabular-nums">
                  {ev.date}
                  {ev.endDate ? ` → ${ev.endDate}` : ''}
                </div>
                <div className="mt-1.5 text-sm font-semibold text-slate-900">{ev.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{ev.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
