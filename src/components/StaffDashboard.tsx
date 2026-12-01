import {
  BookOpen,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  FileSpreadsheet,
  Pencil,
  Check,
  CheckCircle2,
  Mail,
  QrCode,
  X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { INITIAL_STAFF_ACCOUNTS } from '../data/initialData';
import {
  calculateGrade,
  EmailAlertSettings,
  formatClassLabel,
  ParentDispatchLog,
  PaymentRecord,
  ResultEmailAlertLog,
  ResultRecord,
  SiteSettings,
  StaffUser,
  Student,
  StudentClass,
  Subject,
  SubjectCombination,
} from '../types/srms';
import { dispatchResultUploadEmailAlert, summarizeAlertOutcomes } from '../utils/resultEmailAlerts';
import { CampusSpotlightCarousel } from './CampusSpotlightCarousel';
import { StaffIdQrScanner } from './StaffIdQrScanner';
import { StaffPerformanceAnalytics } from './StaffPerformanceAnalytics';
import { StaffResultAlertsPanel } from './StaffResultAlertsPanel';
import { StudentDocumentsModal } from './StudentDocumentsModal';

type StaffTab =
  | 'dashboard'
  | 'classes'
  | 'subjects'
  | 'students'
  | 'results'
  | 'email-alerts'
  | 'id-verify';

interface StaffDashboardProps {
  currentStaff: StaffUser | null;
  onSignIn: (staff: StaffUser) => void;
  onSignOut: () => void;
  classes: StudentClass[];
  subjects: Subject[];
  combinations: SubjectCombination[];
  students: Student[];
  results: ResultRecord[];
  dispatchLogs: ParentDispatchLog[];
  resultEmailAlerts: ResultEmailAlertLog[];
  emailAlertSettings: EmailAlertSettings;
  payments: PaymentRecord[];
  siteSettings: SiteSettings;
  onAddClass: (input: Omit<StudentClass, 'id' | 'createdAt'>) => void;
  onDeleteClass: (id: string) => void;
  onAddSubject: (input: Omit<Subject, 'id' | 'creationDate' | 'updateDate'>) => void;
  onUpdateSubject: (id: string, patch: Partial<Omit<Subject, 'id' | 'creationDate'>>) => void;
  onDeleteSubject: (id: string) => void;
  onAddCombination: (classId: string, subjectId: string) => boolean;
  onDeleteCombination: (id: string) => void;
  onAddStudent: (input: Omit<Student, 'id' | 'regDate'>) => void;
  onDeleteStudent: (id: string) => void;
  onUpsertStudentResults: (
    studentId: string,
    classId: string,
    entries: Array<{ subjectId: string; caScore: number; examScore: number }>,
    updatedBy: string
  ) => void;
  onUpdateSingleResult: (id: string, caScore: number, examScore: number, updatedBy: string) => void;
  onDeleteResult: (id: string) => void;
  onLogResultEmailAlert: (record: ResultEmailAlertLog) => void;
  onUpdateEmailAlertSettings: (patch: Partial<EmailAlertSettings>) => void;
  onInspectStudentResult: (matricNo: string) => void;
  onResetDemoData: () => void;
}

export function StaffDashboard({
  currentStaff,
  onSignIn,
  onSignOut,
  classes,
  subjects,
  combinations,
  students,
  results,
  dispatchLogs,
  resultEmailAlerts,
  emailAlertSettings,
  payments,
  siteSettings,
  onAddClass,
  onDeleteClass,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
  onAddCombination,
  onDeleteCombination,
  onAddStudent,
  onDeleteStudent,
  onUpsertStudentResults,
  onUpdateSingleResult,
  onDeleteResult,
  onLogResultEmailAlert,
  onUpdateEmailAlertSettings,
  onInspectStudentResult,
  onResetDemoData,
}: StaffDashboardProps) {
  const [activeTab, setActiveTab] = useState<StaffTab>('dashboard');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [staffForgotMode, setStaffForgotMode] = useState(false);
  const [staffResetNotice, setStaffResetNotice] = useState<string | null>(null);

  // Class Form State
  const [className, setClassName] = useState('100 Level');
  const [classSemester, setClassSemester] = useState('First Semester');
  const [section, setSection] = useState('B');
  const [session, setSession] = useState('2025/2026');

  // Subject Form State
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [creditUnits, setCreditUnits] = useState(3);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editSubjectName, setEditSubjectName] = useState('');
  const [editSubjectCode, setEditSubjectCode] = useState('');

  // Combination Form State
  const [combClassId, setCombClassId] = useState(classes[0]?.id ?? '');
  const [combSubjectId, setCombSubjectId] = useState(subjects[0]?.id ?? '');
  const [combMessage, setCombMessage] = useState<string | null>(null);

  // Student Form State
  const [stuName, setStuName] = useState('');
  const [stuMatric, setStuMatric] = useState('');
  const [stuEmail, setStuEmail] = useState('');
  const [stuParentName, setStuParentName] = useState('');
  const [stuParentEmail, setStuParentEmail] = useState('');
  const [stuGender, setStuGender] = useState<'Male' | 'Female'>('Male');
  const [stuDob, setStuDob] = useState('2005-01-15');
  const [stuClassId, setStuClassId] = useState(classes[0]?.id ?? '');
  const [studentSearch, setStudentSearch] = useState('');
  const [inspectedStudent, setInspectedStudent] = useState<Student | null>(null);

  // Result Entry Form State
  const [resultStudentId, setResultStudentId] = useState(students[0]?.id ?? '');
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, { ca: number; exam: number }>>({});
  const [resultSavedBanner, setResultSavedBanner] = useState<string | null>(null);
  const [alertDispatchStatus, setAlertDispatchStatus] = useState<{
    state: 'idle' | 'sending' | 'sent' | 'error';
    message: string;
  }>({ state: 'idle', message: '' });
  const [resultFilterQuery, setResultFilterQuery] = useState('');
  const [editingResultId, setEditingResultId] = useState<string | null>(null);
  const [editCa, setEditCa] = useState(0);
  const [editExam, setEditExam] = useState(0);

  const selectedResultStudent = students.find((s) => s.id === resultStudentId);
  const assignedSubjectsForStudent = useMemo(() => {
    if (!selectedResultStudent) return [];
    const combIds = combinations
      .filter((c) => c.classId === selectedResultStudent.classId)
      .map((c) => c.subjectId);
    return subjects.filter((s) => combIds.includes(s.id));
  }, [selectedResultStudent, combinations, subjects]);

  const loadStudentDrafts = (studentId: string) => {
    setResultStudentId(studentId);
    setResultSavedBanner(null);
    const stu = students.find((s) => s.id === studentId);
    if (!stu) return;
    const combSubjectIds = combinations
      .filter((c) => c.classId === stu.classId)
      .map((c) => c.subjectId);
    const nextDrafts: Record<string, { ca: number; exam: number }> = {};
    combSubjectIds.forEach((subId) => {
      const existing = results.find(
        (r) => r.studentId === studentId && r.classId === stu.classId && r.subjectId === subId
      );
      nextDrafts[subId] = {
        ca: existing?.caScore ?? 20,
        exam: existing?.examScore ?? 45,
      };
    });
    setScoreDrafts(nextDrafts);
  };

  // Dashboard Statistics
  const passCount = results.filter((r) => r.caScore + r.examScore >= 40).length;
  const passRate = results.length > 0 ? Math.round((passCount / results.length) * 100) : 0;

  // Auth Gate (Figure 4.4)
  if (!currentStaff) {
    const handleAuthSubmit = (e: FormEvent) => {
      e.preventDefault();
      const matched = INITIAL_STAFF_ACCOUNTS.find(
        (acc) => acc.email.toLowerCase() === loginEmail.trim().toLowerCase()
      );
      if (!matched || loginPassword !== 'jsumahsm2026') {
        setLoginError('Invalid staff email or password. Please verify your departmental credentials.');
        return;
      }
      onSignIn(matched);
      setLoginError(null);
    };

    return (
      <div className="mx-auto flex max-w-[1440px] items-center justify-center px-6 py-16 lg:px-10">
        <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white md:grid-cols-12">
          <div className="flex flex-col justify-between bg-slate-950 p-8 text-white md:col-span-5">
            <div>
              <div className="text-xs font-semibold text-blue-400">
                Jigawa State University of Medical and Allied Health Science Majia
              </div>
              <h1 className="mt-3 font-display text-2xl font-semibold">
                HOD & Lecturer Administration
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Authorized departmental staff must sign in with verified credentials to access classes, courses, student records, and examination results.
              </p>
            </div>
            <div className="mt-8 border-t border-slate-800 pt-4 text-xs text-emerald-400">
              Protected Departmental Access
            </div>
          </div>

          <div className="p-8 md:col-span-7">
            <h2 className="font-sans text-lg font-semibold text-slate-900">
              Sign In to Staff Workspace
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Enter your registered departmental email and password.
            </p>

              {!staffForgotMode ? (
                <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4 border-t border-slate-200 pt-6">
                  <div>
                    <label htmlFor="staff-email" className="block text-xs font-medium text-slate-700">
                      Staff Email
                    </label>
                    <input
                      id="staff-email"
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="staff-password" className="block text-xs font-medium text-slate-700">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setStaffForgotMode(true);
                          setStaffResetNotice(null);
                        }}
                        className="text-xs font-medium text-blue-700 hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <input
                      id="staff-password"
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                      required
                    />
                  </div>
                  {loginError && <p className="text-xs font-medium text-red-700">{loginError}</p>}
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
                  >
                    Sign In as Staff
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setStaffResetNotice(
                      `Password reset instructions sent to ${loginEmail}. Use demo password "jsumahsm2026" or click a staff card above.`
                    );
                  }}
                  className="mt-6 space-y-4 border-t border-slate-200 pt-6"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Reset Staff Password</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Enter your departmental staff email to receive a reset link.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Staff Email</label>
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  {staffResetNotice && (
                    <p className="text-xs font-medium text-emerald-800">{staffResetNotice}</p>
                  )}
                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                    >
                      Send Reset Link
                    </button>
                    <button
                      type="button"
                      onClick={() => setStaffForgotMode(false)}
                      className="text-xs font-medium text-slate-600 hover:underline"
                    >
                      Back to Sign In
                    </button>
                  </div>
                </form>
              )}
          </div>
        </div>
      </div>
    );
  }

  const sidebarNav: Array<{ id: StaffTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'classes', label: 'Student Classes', icon: Layers },
    { id: 'subjects', label: 'Subjects & Combos', icon: BookOpen },
    { id: 'students', label: 'Students Registry', icon: GraduationCap },
    { id: 'results', label: 'Results Manager', icon: FileSpreadsheet },
    { id: 'email-alerts', label: 'Email Alerts', icon: Mail },
    { id: 'id-verify', label: 'ID Card QR Scanner', icon: QrCode },
  ];

  const filteredStudents = students.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.matricNo.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  });

  const filteredResults = results.filter((r) => {
    const q = resultFilterQuery.trim().toLowerCase();
    if (!q) return true;
    const stu = students.find((s) => s.id === r.studentId);
    const sub = subjects.find((s) => s.id === r.subjectId);
    return (
      (stu?.fullName.toLowerCase().includes(q) ?? false) ||
      (stu?.matricNo.toLowerCase().includes(q) ?? false) ||
      (sub?.subjectCode.toLowerCase().includes(q) ?? false) ||
      (sub?.subjectName.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <div className="mx-auto flex min-h-[calc(100vh-65px)] max-w-[1440px] flex-col lg:flex-row">
      {/* Sidebar (260px desktop) — Black, Blue & Green */}
      <aside className="w-full shrink-0 border-b border-slate-800 bg-slate-950 text-white lg:w-[260px] lg:border-b-0 lg:border-r">
        <div className="p-5 border-b border-slate-800">
          <div className="text-xs font-semibold text-blue-400">{currentStaff.role} Console</div>
          <div className="mt-0.5 text-sm font-semibold text-white truncate">
            {currentStaff.name}
          </div>
          <div className="text-xs text-emerald-400 truncate">{currentStaff.department}</div>
        </div>

        <nav className="flex flex-row gap-1 overflow-x-auto p-3 lg:flex-col">
          {sidebarNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'results' && resultStudentId) {
                    loadStudentDrafts(resultStudentId);
                  }
                }}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block border-t border-slate-800 p-4 space-y-2">
          <button
            type="button"
            onClick={onResetDemoData}
            className="flex w-full items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Demo Data</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 bg-slate-50 p-6 lg:p-8">
        {/* Top Breadcrumb Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="text-xs text-slate-500">
            <span>Staff Workspace</span>
            <span className="mx-2">/</span>
            <span className="font-semibold text-slate-900 capitalize">
              {sidebarNav.find((n) => n.id === activeTab)?.label}
            </span>
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={onResetDemoData}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              Reset Data
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* TAB 1: DASHBOARD (Figure 4.5) */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-xs text-slate-500">Registered Students</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-slate-950 tabular-nums">
                  {students.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-xs text-slate-500">Active Classes</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-slate-950 tabular-nums">
                  {classes.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-xs text-slate-500">Department Subjects</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-slate-950 tabular-nums">
                  {subjects.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-xs text-slate-500">Exam Pass Rate</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-emerald-800 tabular-nums">
                  {passRate}%
                </div>
              </div>
            </div>

            <CampusSpotlightCarousel
              universityName="Jigawa State University of Medical and Allied Health Science Majia"
              departmentName={currentStaff.department}
            />

            <StaffPerformanceAnalytics
              classes={classes}
              subjects={subjects}
              students={students}
              results={results}
              onInspectStudentResult={onInspectStudentResult}
            />

            {/* Recent Parent PDF Dispatches */}
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <h2 className="font-sans text-base font-semibold text-slate-900">
                  Recent Parent PDF Dispatches
                </h2>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {dispatchLogs.length} logged
                </span>
              </div>
              {dispatchLogs.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">No dispatches logged yet.</p>
              ) : (
                <div className="mt-3 divide-y divide-slate-100 text-xs">
                  {dispatchLogs.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <div>
                        <span className="font-mono font-semibold text-slate-900">
                          {log.matricNo}
                        </span>
                        <span className="mx-2 text-slate-300">·</span>
                        <span className="text-slate-600">{log.parentEmail}</span>
                      </div>
                      <div className="flex items-center gap-3 font-mono tabular-nums">
                        <span className="text-slate-500">{log.dispatchedAt}</span>
                        <span className="font-semibold text-emerald-800">GPA {log.gpa}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: STUDENT CLASSES (Figure 4.6) */}
        {activeTab === 'classes' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onAddClass({ className, classSemester, section, session });
              }}
              className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4 h-fit"
            >
              <h2 className="font-sans text-base font-semibold text-slate-900">
                Add Student Class
              </h2>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Class / Level</label>
                  <select
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option>100 Level</option>
                    <option>200 Level</option>
                    <option>300 Level</option>
                    <option>400 Level</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Semester</label>
                  <select
                    value={classSemester}
                    onChange={(e) => setClassSemester(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option>First Semester</option>
                    <option>Second Semester</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Section</label>
                    <input
                      type="text"
                      value={section}
                      onChange={(e) => setSection(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Session</label>
                    <input
                      type="text"
                      value={session}
                      onChange={(e) => setSession(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Class</span>
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
              <h2 className="font-sans text-base font-semibold text-slate-900">
                Manage Classes ({classes.length})
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 font-medium">Level</th>
                      <th className="py-2.5 font-medium">Semester</th>
                      <th className="py-2.5 font-medium">Section</th>
                      <th className="py-2.5 font-medium">Session</th>
                      <th className="py-2.5 text-right font-medium">Students</th>
                      <th className="py-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {classes.map((c) => {
                      const count = students.filter((s) => s.classId === c.id).length;
                      return (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="py-3 font-semibold text-slate-900">{c.className}</td>
                          <td className="py-3 text-slate-700">{c.classSemester}</td>
                          <td className="py-3 font-mono text-slate-700">{c.section}</td>
                          <td className="py-3 font-mono tabular-nums text-slate-600">{c.session}</td>
                          <td className="py-3 text-right font-mono tabular-nums text-slate-700">{count}</td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteClass(c.id)}
                              aria-label={`Delete ${c.className}`}
                              className="inline-flex items-center gap-1 rounded px-2 py-1 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SUBJECTS & SUBJECT COMBINATIONS (Figure 4.7 & Django models.py) */}
        {activeTab === 'subjects' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!subjectName.trim() || !subjectCode.trim()) return;
                  onAddSubject({
                    subjectName: subjectName.trim(),
                    subjectCode: subjectCode.trim().toUpperCase(),
                    creditUnits,
                  });
                  setSubjectName('');
                  setSubjectCode('');
                }}
                className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4 h-fit"
              >
                <h2 className="font-sans text-base font-semibold text-slate-900">Add Subject</h2>
                <div className="mt-4 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Subject Name</label>
                    <input
                      type="text"
                      value={subjectName}
                      onChange={(e) => setSubjectName(e.target.value)}
                      placeholder="e.g. Compiler Construction"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Subject Code</label>
                      <input
                        type="text"
                        value={subjectCode}
                        onChange={(e) => setSubjectCode(e.target.value)}
                        placeholder="CSC 407"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">Credit Units</label>
                      <input
                        type="number"
                        min={1}
                        max={6}
                        value={creditUnits}
                        onChange={(e) => setCreditUnits(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                        required
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Subject</span>
                  </button>
                </div>
              </form>

              <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
                <h2 className="font-sans text-base font-semibold text-slate-900">
                  Manage Subjects ({subjects.length})
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2.5 font-medium">Code</th>
                        <th className="py-2.5 font-medium">Subject Name</th>
                        <th className="py-2.5 text-right font-medium">Units</th>
                        <th className="py-2.5 text-right font-medium">Last Updated</th>
                        <th className="py-2.5 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {subjects.map((sub) => {
                        const isEditing = editingSubjectId === sub.id;
                        return (
                          <tr key={sub.id} className="hover:bg-slate-50">
                            <td className="py-2.5 font-mono font-semibold text-slate-900">
                              {isEditing ? (
                                <input
                                  value={editSubjectCode}
                                  onChange={(e) => setEditSubjectCode(e.target.value)}
                                  className="w-24 rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                                />
                              ) : (
                                sub.subjectCode
                              )}
                            </td>
                            <td className="py-2.5 text-slate-800">
                              {isEditing ? (
                                <input
                                  value={editSubjectName}
                                  onChange={(e) => setEditSubjectName(e.target.value)}
                                  className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                                />
                              ) : (
                                sub.subjectName
                              )}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-slate-600">
                              {sub.creditUnits}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                              {sub.updateDate}
                            </td>
                            <td className="py-2.5 text-right whitespace-nowrap">
                              {isEditing ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onUpdateSubject(sub.id, {
                                        subjectName: editSubjectName,
                                        subjectCode: editSubjectCode,
                                      });
                                      setEditingSubjectId(null);
                                    }}
                                    className="rounded p-1 text-emerald-700 hover:bg-emerald-50"
                                    aria-label="Save subject"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingSubjectId(null)}
                                    className="rounded p-1 text-slate-500 hover:bg-slate-100"
                                    aria-label="Cancel edit"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSubjectId(sub.id);
                                      setEditSubjectName(sub.subjectName);
                                      setEditSubjectCode(sub.subjectCode);
                                    }}
                                    className="text-slate-600 hover:text-slate-900"
                                    aria-label={`Edit ${sub.subjectCode}`}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteSubject(sub.id)}
                                    className="text-red-700 hover:text-red-900"
                                    aria-label={`Delete ${sub.subjectCode}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Subject Combinations */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const ok = onAddCombination(combClassId, combSubjectId);
                  setCombMessage(
                    ok
                      ? 'Subject assigned to class combination.'
                      : 'This subject is already assigned to the selected class.'
                  );
                }}
                className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4 h-fit"
              >
                <h2 className="font-sans text-base font-semibold text-slate-900">
                  Assign Subject Combination
                </h2>
                <div className="mt-4 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Select Class</label>
                    <select
                      value={combClassId}
                      onChange={(e) => setCombClassId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {formatClassLabel(c)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Select Subject</label>
                    <select
                      value={combSubjectId}
                      onChange={(e) => setCombSubjectId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.subjectCode} — {s.subjectName}
                        </option>
                      ))}
                    </select>
                  </div>
                  {combMessage && <p className="text-xs text-emerald-800">{combMessage}</p>}
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Assign Combination</span>
                  </button>
                </div>
              </form>

              <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
                <h2 className="font-sans text-base font-semibold text-slate-900">
                  Active Subject Combinations ({combinations.length})
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2.5 font-medium">Class & Section</th>
                        <th className="py-2.5 font-medium">Assigned Subject</th>
                        <th className="py-2.5 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {combinations.map((comb) => {
                        const cls = classes.find((c) => c.id === comb.classId);
                        const sub = subjects.find((s) => s.id === comb.subjectId);
                        return (
                          <tr key={comb.id} className="hover:bg-slate-50">
                            <td className="py-2.5 font-medium text-slate-900">
                              {cls ? formatClassLabel(cls) : 'Unknown Class'}
                            </td>
                            <td className="py-2.5 text-slate-700">
                              <span className="font-mono font-semibold">{sub?.subjectCode}</span> · {sub?.subjectName}
                            </td>
                            <td className="py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => onDeleteCombination(comb.id)}
                                className="inline-flex items-center gap-1 text-red-700 hover:underline"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Remove</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: STUDENTS REGISTRY (Figure 4.8) */}
        {activeTab === 'students' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!stuName.trim() || !stuMatric.trim()) return;
                onAddStudent({
                  fullName: stuName.trim(),
                  matricNo: stuMatric.trim().toUpperCase(),
                  email: stuEmail.trim() || `${stuMatric.trim().toLowerCase()}@jsumahsm.edu.ng`,
                  parentName: stuParentName.trim() || 'Parent / Guardian',
                  parentEmail: stuParentEmail.trim() || 'parent@familymail.ng',
                  gender: stuGender,
                  dob: stuDob,
                  classId: stuClassId,
                });
                setStuName('');
                setStuMatric('');
                setStuEmail('');
                setStuParentName('');
                setStuParentEmail('');
              }}
              className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4 h-fit"
            >
              <h2 className="font-sans text-base font-semibold text-slate-900">
                Add New Student
              </h2>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Full Name</label>
                  <input
                    type="text"
                    value={stuName}
                    onChange={(e) => setStuName(e.target.value)}
                    placeholder="e.g. Aminu Yusuf"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Matric No</label>
                    <input
                      type="text"
                      value={stuMatric}
                      onChange={(e) => setStuMatric(e.target.value)}
                      placeholder="25/SCC/COM/0055"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Gender</label>
                    <select
                      value={stuGender}
                      onChange={(e) => setStuGender(e.target.value as 'Male' | 'Female')}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Assigned Class</label>
                  <select
                    value={stuClassId}
                    onChange={(e) => setStuClassId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {formatClassLabel(c)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Student Email</label>
                  <input
                    type="email"
                    value={stuEmail}
                    onChange={(e) => setStuEmail(e.target.value)}
                    placeholder="student@jsumahsm.edu.ng"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Parent Name</label>
                    <input
                      type="text"
                      value={stuParentName}
                      onChange={(e) => setStuParentName(e.target.value)}
                      placeholder="Guardian name"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Parent Email</label>
                    <input
                      type="email"
                      value={stuParentEmail}
                      onChange={(e) => setStuParentEmail(e.target.value)}
                      placeholder="parent@mail.ng"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Date of Birth</label>
                  <input
                    type="date"
                    value={stuDob}
                    onChange={(e) => setStuDob(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
                >
                  <UserCheck className="h-4 w-4" />
                  <span>Enroll Student</span>
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-sans text-base font-semibold text-slate-900">
                  Registered Students ({filteredStudents.length})
                </h2>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Filter name or matric..."
                    className="w-full rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs"
                  />
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 font-medium">Matric No</th>
                      <th className="py-2.5 font-medium">Full Name</th>
                      <th className="py-2.5 font-medium">Class</th>
                      <th className="py-2.5 font-medium">Parent Email</th>
                      <th className="py-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.map((s) => {
                      const cls = classes.find((c) => c.id === s.classId);
                      const docCount = s.documents
                        ? Object.values(s.documents).filter(Boolean).length
                        : s.passportPhoto
                        ? 1
                        : 0;
                      return (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-3 font-mono font-semibold text-slate-900 tabular-nums">
                            {s.matricNo}
                          </td>
                          <td className="py-3 font-medium text-slate-900">{s.fullName}</td>
                          <td className="py-3 text-slate-600">{cls?.className ?? '—'}</td>
                          <td className="py-3 font-mono text-slate-500">{s.parentEmail}</td>
                          <td className="py-3 text-right whitespace-nowrap space-x-3">
                            <button
                              type="button"
                              onClick={() => setInspectedStudent(s)}
                              className="font-mono font-semibold text-blue-700 hover:underline tabular-nums"
                            >
                              Docs ({docCount}/4)
                            </button>
                            <button
                              type="button"
                              onClick={() => onInspectStudentResult(s.matricNo)}
                              className="font-semibold text-emerald-800 hover:underline"
                            >
                              Result Sheet
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteStudent(s.id)}
                              className="text-red-700 hover:underline"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: DECLARE & MANAGE RESULTS (Figures 4.9 & 4.10) */}
        {activeTab === 'results' && (
          <div className="space-y-6">
            {/* Declare Student Result Form */}
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="font-sans text-base font-semibold text-slate-900">
                    Declare / Update Student Exam Scores
                  </h2>
                  <p className="text-xs text-slate-500">
                    Select a student to load their assigned class subjects and record CA (0–30) and Exam (0–70) marks.
                  </p>
                </div>
                <select
                  value={resultStudentId}
                  onChange={(e) => loadStudentDrafts(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.matricNo} — {s.fullName}
                    </option>
                  ))}
                </select>
              </div>

              {selectedResultStudent && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const entries = assignedSubjectsForStudent.map((sub) => {
                      const d = scoreDrafts[sub.id] ?? { ca: 20, exam: 45 };
                      return { subjectId: sub.id, caScore: d.ca, examScore: d.exam };
                    });
                    onUpsertStudentResults(
                      selectedResultStudent.id,
                      selectedResultStudent.classId,
                      entries,
                      currentStaff.name
                    );
                    setResultSavedBanner(
                      `Saved ${entries.length} subject scores for ${selectedResultStudent.fullName} (${selectedResultStudent.matricNo}).`
                    );

                    if (
                      emailAlertSettings.autoNotifyOnUpload &&
                      (emailAlertSettings.notifyStudent || emailAlertSettings.notifyParent)
                    ) {
                      setAlertDispatchStatus({
                        state: 'sending',
                        message: `Dispatching automated email alerts to ${selectedResultStudent.email} and ${selectedResultStudent.parentEmail}...`,
                      });
                      const stuClass = classes.find(
                        (c) => c.id === selectedResultStudent.classId
                      );
                      const studentResults = results.filter(
                        (r) => r.studentId === selectedResultStudent.id
                      );
                      const alertRes = await dispatchResultUploadEmailAlert({
                        student: selectedResultStudent,
                        studentClass: stuClass,
                        entries,
                        allStudentResults: studentResults,
                        subjects,
                        siteSettings,
                        uploadedBy: currentStaff.name,
                        triggerType: 'bulk-upload',
                        sendToStudent: emailAlertSettings.notifyStudent,
                        sendToParent: emailAlertSettings.notifyParent,
                      });
                      if (alertRes.ok) {
                        onLogResultEmailAlert(alertRes.record);
                        setAlertDispatchStatus({
                          state: 'sent',
                          message: `Email alerts dispatched — ${summarizeAlertOutcomes(alertRes.record)}`,
                        });
                      } else {
                        setAlertDispatchStatus({
                          state: 'error',
                          message: alertRes.error,
                        });
                      }
                    }
                  }}
                  className="mt-5"
                >
                  {assignedSubjectsForStudent.length === 0 ? (
                    <p className="text-sm text-amber-700">
                      No subject combinations are assigned to this student's class yet. Assign them in Subjects & Combos first.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 font-medium">Subject</th>
                            <th className="py-2 text-right font-medium">CA Score (Max 30)</th>
                            <th className="py-2 text-right font-medium">Exam Score (Max 70)</th>
                            <th className="py-2 text-right font-medium">Total</th>
                            <th className="py-2 text-right font-medium">Grade</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {assignedSubjectsForStudent.map((sub) => {
                            const draft = scoreDrafts[sub.id] ?? { ca: 20, exam: 45 };
                            const total = draft.ca + draft.exam;
                            const grade = calculateGrade(total);
                            return (
                              <tr key={sub.id}>
                                <td className="py-3 font-medium text-slate-900">
                                  <span className="font-mono font-semibold">{sub.subjectCode}</span> · {sub.subjectName}
                                </td>
                                <td className="py-3 text-right">
                                  <input
                                    type="number"
                                    min={0}
                                    max={30}
                                    value={draft.ca}
                                    onChange={(e) =>
                                      setScoreDrafts((prev) => ({
                                        ...prev,
                                        [sub.id]: {
                                          ca: Math.max(0, Math.min(30, Number(e.target.value))),
                                          exam: draft.exam,
                                        },
                                      }))
                                    }
                                    className="w-20 rounded border border-slate-300 px-2 py-1 text-right font-mono tabular-nums"
                                  />
                                </td>
                                <td className="py-3 text-right">
                                  <input
                                    type="number"
                                    min={0}
                                    max={70}
                                    value={draft.exam}
                                    onChange={(e) =>
                                      setScoreDrafts((prev) => ({
                                        ...prev,
                                        [sub.id]: {
                                          ca: draft.ca,
                                          exam: Math.max(0, Math.min(70, Number(e.target.value))),
                                        },
                                      }))
                                    }
                                    className="w-20 rounded border border-slate-300 px-2 py-1 text-right font-mono tabular-nums"
                                  />
                                </td>
                                <td className="py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                                  {total}
                                </td>
                                <td
                                  className={`py-3 text-right font-mono font-semibold ${
                                    grade.passed ? 'text-emerald-700' : 'text-red-700'
                                  }`}
                                >
                                  {grade.grade} ({grade.passed ? 'Pass' : 'Carryover'})
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Automated Email Notification Control Bar */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 font-semibold text-slate-900">
                        <Mail className="h-3.5 w-3.5 text-blue-700" />
                        <span>Automated Student & Parent Email Alert</span>
                      </div>
                      <div className="text-slate-600">
                        Student: <span className="font-mono text-slate-900">{selectedResultStudent.email}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        Parent: <span className="font-mono text-slate-900">{selectedResultStudent.parentEmail}</span>
                      </div>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-800 whitespace-nowrap shrink-0">
                      <input
                        type="checkbox"
                        checked={emailAlertSettings.autoNotifyOnUpload}
                        onChange={(e) =>
                          onUpdateEmailAlertSettings({ autoNotifyOnUpload: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                      />
                      <span>Send alerts automatically on save</span>
                    </label>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                    {resultSavedBanner ? (
                      <span className="text-xs font-medium text-emerald-800">{resultSavedBanner}</span>
                    ) : (
                      <span className="text-xs text-slate-500">
                        Scores save immediately and update the Student Result Portal.
                      </span>
                    )}
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onInspectStudentResult(selectedResultStudent.matricNo)}
                        className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        Preview Result Sheet
                      </button>
                      <button
                        type="submit"
                        disabled={assignedSubjectsForStudent.length === 0 || alertDispatchStatus.state === 'sending'}
                        className="rounded-lg bg-emerald-800 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        {alertDispatchStatus.state === 'sending'
                          ? 'Saving & Sending Alerts...'
                          : 'Save Exam Results'}
                      </button>
                    </div>
                  </div>

                  {alertDispatchStatus.state !== 'idle' && (
                    <div
                      className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-xs ${
                        alertDispatchStatus.state === 'error'
                          ? 'border-red-200 bg-red-50 text-red-900'
                          : alertDispatchStatus.state === 'sent'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                            : 'border-blue-200 bg-blue-50 text-blue-950'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>{alertDispatchStatus.message}</span>
                      </div>
                      {alertDispatchStatus.state === 'sent' && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('email-alerts')}
                          className="font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
                        >
                          Open Email Alerts Log
                        </button>
                      )}
                    </div>
                  )}
                </form>
              )}
            </div>

            {/* Manage All Result Records Table (Figure 4.10) */}
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-sans text-base font-semibold text-slate-900">
                  Manage Published Results ({filteredResults.length})
                </h2>
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={resultFilterQuery}
                    onChange={(e) => setResultFilterQuery(e.target.value)}
                    placeholder="Filter student, matric, or subject..."
                    className="w-full rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs"
                  />
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 font-medium">Student</th>
                      <th className="py-2.5 font-medium">Subject</th>
                      <th className="py-2.5 text-right font-medium">CA</th>
                      <th className="py-2.5 text-right font-medium">Exam</th>
                      <th className="py-2.5 text-right font-medium">Total</th>
                      <th className="py-2.5 text-right font-medium">Grade</th>
                      <th className="py-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredResults.map((r) => {
                      const stu = students.find((s) => s.id === r.studentId);
                      const sub = subjects.find((s) => s.id === r.subjectId);
                      const isEditing = editingResultId === r.id;
                      const total = (isEditing ? editCa + editExam : r.caScore + r.examScore);
                      const g = calculateGrade(total);
                      return (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="py-2.5">
                            <div className="font-medium text-slate-900">{stu?.fullName ?? 'Unknown'}</div>
                            <div className="font-mono text-[11px] text-slate-500">{stu?.matricNo}</div>
                          </td>
                          <td className="py-2.5 text-slate-700">
                            <span className="font-mono font-semibold">{sub?.subjectCode}</span> · {sub?.subjectName}
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums">
                            {isEditing ? (
                              <input
                                type="number"
                                min={0}
                                max={30}
                                value={editCa}
                                onChange={(e) => setEditCa(Number(e.target.value))}
                                className="w-14 rounded border border-slate-300 px-1.5 py-0.5 text-right"
                              />
                            ) : (
                              r.caScore
                            )}
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums">
                            {isEditing ? (
                              <input
                                type="number"
                                min={0}
                                max={70}
                                value={editExam}
                                onChange={(e) => setEditExam(Number(e.target.value))}
                                className="w-14 rounded border border-slate-300 px-1.5 py-0.5 text-right"
                              />
                            ) : (
                              r.examScore
                            )}
                          </td>
                          <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                            {total}
                          </td>
                          <td className={`py-2.5 text-right font-mono font-semibold ${g.passed ? 'text-emerald-700' : 'text-red-700'}`}>
                            {g.grade}
                          </td>
                          <td className="py-2.5 text-right whitespace-nowrap">
                            {isEditing ? (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    onUpdateSingleResult(r.id, editCa, editExam, currentStaff.name);
                                    setEditingResultId(null);
                                    if (
                                      stu &&
                                      emailAlertSettings.autoNotifyOnUpload &&
                                      (emailAlertSettings.notifyStudent || emailAlertSettings.notifyParent)
                                    ) {
                                      const stuClass = classes.find((c) => c.id === r.classId);
                                      const alertRes = await dispatchResultUploadEmailAlert({
                                        student: stu,
                                        studentClass: stuClass,
                                        entries: [
                                          {
                                            subjectId: r.subjectId,
                                            caScore: editCa,
                                            examScore: editExam,
                                          },
                                        ],
                                        allStudentResults: results.filter(
                                          (item) => item.studentId === stu.id
                                        ),
                                        subjects,
                                        siteSettings,
                                        uploadedBy: currentStaff.name,
                                        triggerType: 'single-update',
                                        sendToStudent: emailAlertSettings.notifyStudent,
                                        sendToParent: emailAlertSettings.notifyParent,
                                      });
                                      if (alertRes.ok) {
                                        onLogResultEmailAlert(alertRes.record);
                                        setAlertDispatchStatus({
                                          state: 'sent',
                                          message: `Updated ${sub?.subjectCode ?? 'course'} alert sent — ${summarizeAlertOutcomes(alertRes.record)}`,
                                        });
                                      }
                                    }
                                  }}
                                  className="font-semibold text-emerald-700"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingResultId(null)}
                                  className="text-slate-500"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingResultId(r.id);
                                    setEditCa(r.caScore);
                                    setEditExam(r.examScore);
                                  }}
                                  className="text-slate-600 hover:text-slate-900"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteResult(r.id)}
                                  className="text-red-700 hover:underline"
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
        {/* TAB 6: AUTOMATED EMAIL ALERTS & OUTBOX */}
        {activeTab === 'email-alerts' && (
          <StaffResultAlertsPanel
            students={students}
            classes={classes}
            subjects={subjects}
            results={results}
            siteSettings={siteSettings}
            staffName={currentStaff.name}
            alerts={resultEmailAlerts}
            settings={emailAlertSettings}
            onUpdateSettings={onUpdateEmailAlertSettings}
            onLogAlert={onLogResultEmailAlert}
          />
        )}

        {/* TAB 7: STUDENT ID CARD QR SCANNER */}
        {activeTab === 'id-verify' && (
          <StaffIdQrScanner
            students={students}
            classes={classes}
            payments={payments}
            siteSettings={siteSettings}
            onInspectStudentInResults={(studentId) => {
              setResultStudentId(studentId);
              loadStudentDrafts(studentId);
              setActiveTab('results');
            }}
          />
        )}
      </main>

      <StudentDocumentsModal
        student={inspectedStudent}
        onClose={() => setInspectedStudent(null)}
      />
    </div>
  );
}
