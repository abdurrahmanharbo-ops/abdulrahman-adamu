import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Building2,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  FolderDown,
  IdCard,
  Images,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Printer,
  Receipt,
  Search,
  Upload,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  AcademicCalendarEvent,
  BankAccount,
  calculateGrade,
  CourseRegistrationRecord,
  CourseRegistrationStatus,
  FeeSchedule,
  formatClassLabel,
  getAcademicStanding,
  ParentDispatchLog,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  ResultEmailAlertLog,
  ResultRecord,
  SiteSettings,
  Student,
  StudentClass,
  StudentDocumentRecord,
  StudentDocumentsMap,
  StudentDocumentType,
  Subject,
  SubjectCombination,
} from '../types/srms';
import { downloadCourseRegistrationPdf } from '../utils/courseFormPdf';
import {
  isSafeDocumentUrl,
  STUDENT_DOCUMENT_SPECS,
} from '../utils/firebaseStorageUpload';
import { processPassportUpload } from '../utils/imageUpload';
import {
  downloadBiodataClearancePdf,
  downloadExamClearanceCardPdf,
  downloadPaymentReceiptPdf,
  downloadStudentIdCardPdf,
} from '../utils/officialFormsPdf';
import { generateStudentQrDataUrl } from '../utils/qrCode';
import { dispatchResultUploadEmailAlert } from '../utils/resultEmailAlerts';
import {
  downloadStudentResultsPdf,
  generateStudentTranscriptPreview,
  PdfResultExportPayload,
} from '../utils/resultPdf';
import { AcademicCalendarView } from './AcademicCalendarView';
import { CampusGalleryPanel } from './CampusGalleryPanel';
import { CampusSpotlightCarousel } from './CampusSpotlightCarousel';
import { CourseRegistrationPanel } from './CourseRegistrationPanel';
import { GpaTrendChart, SemesterTrendPoint } from './GpaTrendChart';
import { StudentDocumentUploadGrid } from './StudentDocumentUploadGrid';
import { StudentNotificationPanel } from './StudentNotificationPanel';
import { StudyMaterialsPanel } from './StudyMaterialsPanel';

type DashboardTab =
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

interface StudentPortalProps {
  students: Student[];
  classes: StudentClass[];
  subjects: Subject[];
  combinations: SubjectCombination[];
  results: ResultRecord[];
  dispatchLogs: ParentDispatchLog[];
  resultEmailAlerts: ResultEmailAlertLog[];
  feeSchedules: FeeSchedule[];
  bankAccounts: BankAccount[];
  calendarEvents: AcademicCalendarEvent[];
  payments: PaymentRecord[];
  courseRegistrations: CourseRegistrationRecord[];
  siteSettings: SiteSettings;
  currentStudentId: string | null;
  initialAuthTab?: 'login' | 'register';
  onRegisterStudent: (
    input: Omit<Student, 'id' | 'regDate'>
  ) => { ok: true; student: Student } | { ok: false; error: string };
  onSignInStudent: (
    identifier: string,
    password: string
  ) => { ok: true; student: Student } | { ok: false; error: string };
  onResetStudentPassword: (
    matricNo: string,
    emailOrParentEmail: string,
    newPassword: string
  ) => { ok: true; student: Student } | { ok: false; error: string };
  onSignOutStudent: () => void;
  onBackToLogin: () => void;
  onUpdateStudentPassport: (
    studentId: string,
    passportPhoto: string,
    passportSizeLabel?: string
  ) => void;
  onSubmitPayment: (input: {
    studentId: string;
    feeId: string;
    session: string;
    semester: string;
    paymentMethod: PaymentMethod;
    bankAccountId?: string;
    customReference?: string;
  }) => PaymentRecord | null;
  onSaveCourseRegistration: (input: {
    studentId: string;
    targetLevel: string;
    session: string;
    semester: string;
    subjectIds: string[];
    status: CourseRegistrationStatus;
  }) => CourseRegistrationRecord | null;
  onLogDispatch: (log: Omit<ParentDispatchLog, 'id' | 'dispatchedAt'>) => ParentDispatchLog;
  onLogResultEmailAlert: (record: ResultEmailAlertLog) => void;
}

export function StudentPortal({
  students,
  classes,
  subjects,
  combinations,
  results,
  dispatchLogs,
  resultEmailAlerts,
  feeSchedules,
  bankAccounts,
  calendarEvents,
  payments,
  courseRegistrations,
  siteSettings,
  currentStudentId,
  initialAuthTab = 'login',
  onRegisterStudent,
  onSignInStudent,
  onResetStudentPassword,
  onSignOutStudent,
  onBackToLogin,
  onUpdateStudentPassport,
  onSubmitPayment,
  onSaveCourseRegistration,
  onLogDispatch,
  onLogResultEmailAlert,
}: StudentPortalProps) {
  const [authTab, setAuthTab] = useState<'register' | 'login' | 'forgot'>(initialAuthTab);
  const [dashTab, setDashTab] = useState<DashboardTab>('home');

  // Student Registration Form State
  const [regName, setRegName] = useState('');
  const [regMatric, setRegMatric] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regGender, setRegGender] = useState<'Male' | 'Female'>('Male');
  const [regDob, setRegDob] = useState('2005-05-14');
  const [regClassId, setRegClassId] = useState(classes[0]?.id ?? '');
  const [regParentName, setRegParentName] = useState('');
  const [regParentEmail, setRegParentEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPassportPhoto, setRegPassportPhoto] = useState<string>('');
  const [regPassportSize, setRegPassportSize] = useState<string>('');
  const [regDocuments, setRegDocuments] = useState<StudentDocumentsMap>({});
  const [regError, setRegError] = useState<string | null>(null);

  // Dashboard Passport Upload & ID Card Quick Pay State
  const [dashPassportError, setDashPassportError] = useState<string | null>(null);
  const [dashPassportSuccess, setDashPassportSuccess] = useState<string | null>(null);
  const [dashPassportLoading, setDashPassportLoading] = useState(false);
  const [idCardPayMethod, setIdCardPayMethod] = useState<PaymentMethod>('Remita RRR');
  const [idCardPayBankId, setIdCardPayBankId] = useState(bankAccounts[0]?.id ?? '');
  const [idCardCustomRef, setIdCardCustomRef] = useState('');
  const [idCardPayMessage, setIdCardPayMessage] = useState<string | null>(null);

  // Student Login Form State
  const [loginId, setLoginId] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Forgot Password State
  const [forgotMatric, setForgotMatric] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  // Payment Registration State
  const activeBanks = bankAccounts.filter((b) => b.isActive);
  const [selectedFeeId, setSelectedFeeId] = useState(feeSchedules[0]?.id ?? '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [selectedBankId, setSelectedBankId] = useState(activeBanks[0]?.id ?? '');
  const [copiedBankId, setCopiedBankId] = useState<string | null>(null);
  const [paymentSession, setPaymentSession] = useState(siteSettings.currentSession);
  const [paymentSemester, setPaymentSemester] = useState(siteSettings.currentSemester);
  const [customRef, setCustomRef] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState<PaymentRecord | null>(null);
  const [receiptModalPayment, setReceiptModalPayment] = useState<PaymentRecord | null>(null);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'All' | PaymentStatus>('All');
  const [paymentSearchQuery, setPaymentSearchQuery] = useState('');

  const [dashResultClassFilter, setDashResultClassFilter] = useState<string>('all');
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);
  const [printCenterNotice, setPrintCenterNotice] = useState<string | null>(null);
  const [activePrintableForm, setActivePrintableForm] = useState<'id-card' | 'exam-card' | 'biodata'>(
    'exam-card'
  );
  const [studentQrDataUrl, setStudentQrDataUrl] = useState<string>('');
  const [transcriptPreview, setTranscriptPreview] = useState<{
    blobUrl: string;
    fileName: string;
    scopeLabel: string;
    generatedAt: string;
    payload: PdfResultExportPayload;
  } | null>(null);
  const [transcriptPreviewMode, setTranscriptPreviewMode] = useState<'pdf' | 'sheet'>('pdf');

  useEffect(() => {
    return () => {
      if (transcriptPreview?.blobUrl) {
        URL.revokeObjectURL(transcriptPreview.blobUrl);
      }
    };
  }, [transcriptPreview]);

  useEffect(() => {
    setAuthTab(initialAuthTab);
  }, [initialAuthTab]);

  const loggedInStudent = currentStudentId
    ? students.find((s) => s.id === currentStudentId) ?? null
    : null;

  const loggedInStudentClass = loggedInStudent
    ? classes.find((c) => c.id === loggedInStudent.classId)
    : undefined;

  useEffect(() => {
    let cancelled = false;
    if (!loggedInStudent) {
      setStudentQrDataUrl('');
      return;
    }
    generateStudentQrDataUrl({
      student: loggedInStudent,
      studentClass: loggedInStudentClass,
      siteSettings,
    })
      .then((url) => {
        if (!cancelled) setStudentQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setStudentQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [loggedInStudent, loggedInStudentClass, siteSettings]);

  const handleRegDocumentChange = (
    docType: StudentDocumentType,
    record: StudentDocumentRecord | null,
    passportPreviewDataUrl?: string
  ) => {
    setRegDocuments((prev) => {
      const next = { ...prev };
      if (record) {
        next[docType] = record;
      } else {
        delete next[docType];
      }
      return next;
    });
    if (docType === 'passport') {
      if (record) {
        setRegPassportPhoto(passportPreviewDataUrl || record.downloadUrl);
        setRegPassportSize(record.sizeLabel);
      } else {
        setRegPassportPhoto('');
        setRegPassportSize('');
      }
    }
    if (regError) setRegError(null);
  };

  const handleDashPassportChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !loggedInStudent) return;
    setDashPassportError(null);
    setDashPassportSuccess(null);
    setDashPassportLoading(true);
    const result = await processPassportUpload(file);
    setDashPassportLoading(false);
    if (!result.ok) {
      setDashPassportError(result.error);
      return;
    }
    onUpdateStudentPassport(loggedInStudent.id, result.dataUrl, result.sizeLabel);
    setDashPassportSuccess(
      `Passport photograph uploaded successfully (${result.sizeLabel} — within 10 MB limit).`
    );
  };

  const handleRegistrationSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regMatric.trim() || !regPassword.trim()) {
      setRegError('Full name, Matriculation Number, and password are required.');
      return;
    }
    const missingDocs = STUDENT_DOCUMENT_SPECS.filter(
      (spec) => !regDocuments[spec.docType]
    );
    if (missingDocs.length > 0) {
      setRegError(
        `Please upload all 4 required documents (${missingDocs
          .map((d) => d.shortLabel)
          .join(', ')} remaining).`
      );
      return;
    }
    const res = onRegisterStudent({
      fullName: regName.trim(),
      matricNo: regMatric.trim().toUpperCase(),
      email: regEmail.trim() || `${regMatric.trim().toLowerCase()}@jsumahsm.edu.ng`,
      parentName: regParentName.trim() || 'Parent / Guardian',
      parentEmail: regParentEmail.trim() || 'parent@familymail.ng',
      gender: regGender,
      dob: regDob,
      classId: regClassId || classes[0]?.id || '',
      portalPassword: regPassword,
      passportPhoto: regPassportPhoto || regDocuments.passport?.downloadUrl || undefined,
      passportSizeLabel: regPassportSize || regDocuments.passport?.sizeLabel || undefined,
      documents: regDocuments,
    });
    if (!res.ok) {
      setRegError(res.error);
      return;
    }
    setRegError(null);
    setRegPassportPhoto('');
    setRegPassportSize('');
    setRegDocuments({});
    setDashTab('home');
  };

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onSignInStudent(loginId, loginPass);
    if (!res.ok) {
      setLoginError(res.error);
      return;
    }
    setLoginError(null);
    setDashTab('home');
  };

  const handlePaymentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!loggedInStudent) return;
    const needsBank =
      paymentMethod === 'Bank Transfer' || paymentMethod === 'University Bursary Teller';
    const created = onSubmitPayment({
      studentId: loggedInStudent.id,
      feeId: selectedFeeId || feeSchedules[0]?.id || '',
      session: paymentSession,
      semester: paymentSemester,
      paymentMethod,
      bankAccountId: needsBank ? selectedBankId || activeBanks[0]?.id : undefined,
      customReference: customRef,
    });
    if (created) {
      setPaymentSuccess(created);
      setCustomRef('');
    }
  };

  const handleCopyAccount = async (bank: BankAccount) => {
    try {
      await navigator.clipboard.writeText(bank.accountNumber);
      setCopiedBankId(bank.id);
      setTimeout(() => setCopiedBankId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  // Helper to compute result metrics for any student (optionally filtered by class/semester)
  const computeTranscript = (student: Student, classFilter = 'all') => {
    const stuResults = results.filter((r) => {
      const matchesStu = r.studentId === student.id;
      const matchesCls = classFilter === 'all' || r.classId === classFilter;
      return matchesStu && matchesCls;
    });
    let totalCredits = 0;
    let earnedCredits = 0;
    let totalQualityPoints = 0;
    let passedCount = 0;
    let failedCount = 0;

    const rows = stuResults.map((r) => {
      const subj = subjects.find((s) => s.id === r.subjectId);
      const units = subj?.creditUnits ?? 3;
      const total = r.caScore + r.examScore;
      const gradeInfo = calculateGrade(total);
      const qualityPoint = gradeInfo.point * units;
      totalCredits += units;
      totalQualityPoints += qualityPoint;
      if (gradeInfo.passed) {
        passedCount += 1;
        earnedCredits += units;
      } else {
        failedCount += 1;
      }
      return { record: r, subject: subj, units, total, gradeInfo, qualityPoint };
    });

    const gpa = totalCredits > 0 ? totalQualityPoints / totalCredits : 0;
    return {
      rows,
      totalCredits,
      earnedCredits,
      totalQualityPoints,
      passedCount,
      failedCount,
      formattedGpa: gpa.toFixed(2),
      standing: getAcademicStanding(gpa),
    };
  };

  // Helper to compute Cumulative Grade Point Average (CGPA) and per-semester GPA breakdown
  const computeCumulativeGpa = (student: Student) => {
    const allStudentResults = results.filter((r) => r.studentId === student.id);
    const overall = computeTranscript(student, 'all');

    const classIds = Array.from(new Set(allStudentResults.map((r) => r.classId)));
    const getChronologyWeight = (classId: string) => {
      const cls = classes.find((c) => c.id === classId);
      const levelMatch = cls?.className.match(/\d+/);
      const level = levelMatch ? parseInt(levelMatch[0], 10) : 9999;
      const semLower = (cls?.classSemester ?? '').toLowerCase();
      const semWeight = semLower.includes('first') ? 1 : semLower.includes('second') ? 2 : 3;
      return level * 10 + semWeight;
    };

    const sortedClassIds = [...classIds].sort(
      (a, b) => getChronologyWeight(a) - getChronologyWeight(b)
    );

    const semesterBreakdowns: SemesterTrendPoint[] = sortedClassIds.map((cId) => {
      const cls = classes.find((c) => c.id === cId);
      const stats = computeTranscript(student, cId);
      const levelMatch = cls?.className.match(/\d+/);
      const shortLevel = levelMatch ? `${levelMatch[0]}L` : cls?.className ?? 'Term';
      const semLower = (cls?.classSemester ?? '').toLowerCase();
      const shortSem = semLower.includes('first')
        ? 'Sem 1'
        : semLower.includes('second')
        ? 'Sem 2'
        : cls?.classSemester ?? '';

      return {
        classId: cId,
        label: cls ? formatClassLabel(cls) : 'Recorded Semester',
        shortLabel: `${shortLevel} ${shortSem}`.trim(),
        session: cls?.session ?? siteSettings.currentSession,
        coursesCount: stats.rows.length,
        totalCredits: stats.totalCredits,
        earnedCredits: stats.earnedCredits,
        totalQualityPoints: stats.totalQualityPoints,
        formattedGpa: stats.formattedGpa,
        standing: stats.standing,
        isCurrentClass: cId === student.classId,
      };
    });

    return {
      ...overall,
      totalCourses: overall.rows.length,
      formattedCgpa: overall.formattedGpa,
      semesterBreakdowns,
    };
  };

  const handleGenerateTranscriptPdfPreview = (student: Student, classFilter = 'all') => {
    const stuClass = classes.find((c) => c.id === student.classId);
    const selectedCls =
      classFilter === 'all' ? undefined : classes.find((c) => c.id === classFilter);
    const transcript = computeTranscript(student, classFilter);
    const cumulative = computeCumulativeGpa(student);
    const scopeLabel = selectedCls
      ? `${formatClassLabel(selectedCls)} (${selectedCls.session})`
      : 'All Recorded Semesters (Cumulative)';

    const payload: PdfResultExportPayload = {
      student,
      studentClass: selectedCls ?? stuClass,
      siteSettings,
      rows: transcript.rows,
      totalCredits: transcript.totalCredits,
      earnedCredits: transcript.earnedCredits,
      passedCount: transcript.passedCount,
      failedCount: transcript.failedCount,
      formattedGpa: transcript.formattedGpa,
      formattedCgpa: cumulative.formattedCgpa,
      standing: cumulative.standing,
      scopeLabel,
    };

    const { blobUrl, fileName } = generateStudentTranscriptPreview(payload);
    setTranscriptPreview((prev) => {
      if (prev?.blobUrl) {
        URL.revokeObjectURL(prev.blobUrl);
      }
      return {
        blobUrl,
        fileName,
        scopeLabel,
        generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        payload,
      };
    });
    setTranscriptPreviewMode('pdf');
  };

  const handleCloseTranscriptPreview = () => {
    setTranscriptPreview((prev) => {
      if (prev?.blobUrl) {
        URL.revokeObjectURL(prev.blobUrl);
      }
      return null;
    });
  };

  const renderResultSheet = (student: Student, classFilter = 'all') => {
    const stuClass = classes.find((c) => c.id === student.classId);
    const transcript = computeTranscript(student, classFilter);
    const cumulative = computeCumulativeGpa(student);
    const stuDispatches = dispatchLogs.filter((d) => d.studentId === student.id);
    const stuEmailAlerts = resultEmailAlerts.filter((a) => a.studentId === student.id);

    const handleDownloadCsv = () => {
      const headers = [
        'Course Code',
        'Course Title',
        'Credit Units',
        'CA (30)',
        'Exam (70)',
        'Total (100)',
        'Grade',
        'Grade Point',
        'Status',
      ];
      const lines = transcript.rows.map((row) => [
        row.subject?.subjectCode ?? '',
        `"${row.subject?.subjectName ?? ''}"`,
        row.units,
        row.record.caScore,
        row.record.examScore,
        row.total,
        row.gradeInfo.grade,
        row.gradeInfo.point.toFixed(1),
        row.gradeInfo.passed ? 'Pass' : 'Carryover',
      ]);
      lines.push(['', 'Semester GPA', transcript.totalCredits, '', '', '', '', transcript.formattedGpa, transcript.standing]);
      const csv = [headers.join(','), ...lines.map((l) => l.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${student.matricNo.replaceAll('/', '_')}_Result_Sheet.csv`;
      a.click();
      URL.revokeObjectURL(url);
    };

    const handleDownloadPdf = () => {
      const selectedCls =
        classFilter === 'all' ? undefined : classes.find((c) => c.id === classFilter);
      const scopeLabel = selectedCls
        ? `${formatClassLabel(selectedCls)} (${selectedCls.session})`
        : 'All Recorded Semesters (Cumulative)';

      const fileName = downloadStudentResultsPdf({
        student,
        studentClass: selectedCls ?? stuClass,
        siteSettings,
        rows: transcript.rows,
        totalCredits: transcript.totalCredits,
        earnedCredits: transcript.earnedCredits,
        passedCount: transcript.passedCount,
        failedCount: transcript.failedCount,
        formattedGpa: transcript.formattedGpa,
        formattedCgpa: cumulative.formattedCgpa,
        standing: cumulative.standing,
        scopeLabel,
      });

      setDispatchNotice(`Downloaded official PDF transcript: ${fileName}`);
    };

    const handleSendToParent = async () => {
      const log = onLogDispatch({
        studentId: student.id,
        matricNo: student.matricNo,
        parentEmail: student.parentEmail,
        dispatchedBy: 'Student Portal Self-Dispatch',
        gpa: transcript.formattedGpa,
      });
      setDispatchNotice(
        `Result alert queued for ${student.parentName} (${log.parentEmail}) at ${log.dispatchedAt}.`
      );
      if (transcript.rows.length > 0) {
        const res = await dispatchResultUploadEmailAlert({
          student,
          studentClass:
            classFilter === 'all' ? stuClass : classes.find((c) => c.id === classFilter) ?? stuClass,
          entries: transcript.rows.map((row) => ({
            subjectId: row.record.subjectId,
            caScore: row.record.caScore,
            examScore: row.record.examScore,
          })),
          allStudentResults: results.filter((r) => r.studentId === student.id),
          subjects,
          siteSettings,
          uploadedBy: 'Student Portal Self-Dispatch',
          triggerType: 'manual-resend',
          sendToStudent: false,
          sendToParent: true,
        });
        if (res.ok) {
          onLogResultEmailAlert(res.record);
        }
      }
    };

    return (
      <div className="space-y-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-slate-600">
            Result Sheet · Verified record for <strong className="text-slate-900">{student.fullName}</strong>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSendToParent}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Send PDF to Parent</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download CSV</span>
            </button>
            <button
              type="button"
              onClick={() => handleGenerateTranscriptPdfPreview(student, classFilter)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview Transcript PDF</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Results PDF</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Sheet</span>
            </button>
          </div>
        </div>

        {dispatchNotice && (
          <div className="no-print flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>{dispatchNotice}</span>
          </div>
        )}

        <article className="print-only-sheet rounded-xl border border-slate-200 bg-white p-8 lg:p-10">
          <div className="flex flex-col justify-between gap-4 border-b-2 border-slate-900 pb-6 sm:flex-row sm:items-center">
            <div>
              <div className="text-xs font-semibold tracking-wide text-emerald-800">
                {siteSettings.universityName.toUpperCase()}
              </div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-slate-950">
                Official Semester Result Sheet
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                {siteSettings.departmentName} · Automated Student Result Management System
              </p>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-xs text-slate-500">Academic Session</div>
              <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {stuClass?.session ?? siteSettings.currentSession}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">
                {stuClass ? `${stuClass.className} · ${stuClass.classSemester}` : siteSettings.currentSemester}
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 border-b border-slate-200 pb-6 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="text-xs text-slate-500">Student Full Name</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900">{student.fullName}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Matriculation No</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {student.matricNo}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Class & Section</div>
              <div className="mt-0.5 text-sm font-medium text-slate-900">
                {stuClass ? `${stuClass.className} (Section ${stuClass.section})` : 'Unassigned'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Parent / Guardian</div>
              <div className="mt-0.5 text-sm font-medium text-slate-900">{student.parentName}</div>
            </div>
          </div>

          {transcript.rows.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No examination results have been declared for this student yet. Once lecturers publish your scores in HOD & Staff Console, they appear here automatically.
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700">
                    <th className="px-3 py-3">S/N</th>
                    <th className="px-3 py-3">Course Code</th>
                    <th className="px-3 py-3">Subject Title</th>
                    <th className="px-3 py-3 text-right">Units</th>
                    <th className="px-3 py-3 text-right">CA (30)</th>
                    <th className="px-3 py-3 text-right">Exam (70)</th>
                    <th className="px-3 py-3 text-right">Total (100)</th>
                    <th className="px-3 py-3 text-right">Grade</th>
                    <th className="px-3 py-3 text-right">Points</th>
                    <th className="px-3 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {transcript.rows.map((row, idx) => (
                    <tr key={row.record.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-3 font-mono text-xs text-slate-500 tabular-nums">{idx + 1}</td>
                      <td className="px-3 py-3 font-mono text-xs font-semibold text-slate-900">
                        {row.subject?.subjectCode ?? 'N/A'}
                      </td>
                      <td className="px-3 py-3 text-slate-800">{row.subject?.subjectName ?? 'Subject'}</td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">{row.units}</td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">{row.record.caScore}</td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">{row.record.examScore}</td>
                      <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-slate-950">{row.total}</td>
                      <td className="px-3 py-3 text-right font-mono font-semibold text-slate-950">{row.gradeInfo.grade}</td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">{row.qualityPoint.toFixed(1)}</td>
                      <td className="px-3 py-3 text-right text-xs font-semibold">
                        {row.gradeInfo.passed ? (
                          <span className="text-emerald-700">Pass</span>
                        ) : (
                          <span className="text-red-700">Carryover</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 md:grid-cols-12">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5 md:col-span-7">
              <div>
                <div className="text-xs text-slate-500">Total Credit Units</div>
                <div className="mt-1 font-mono text-xl font-semibold text-slate-950 tabular-nums">
                  {transcript.totalCredits}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Passed / Failed</div>
                <div className="mt-1 font-mono text-xl font-semibold text-slate-950 tabular-nums">
                  {transcript.passedCount} / {transcript.failedCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">
                  {classFilter === 'all' ? 'Recorded GPA' : 'Semester GPA'}
                </div>
                <div className="mt-1 font-mono text-xl font-semibold text-slate-950 tabular-nums">
                  {transcript.formattedGpa}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Cumulative CGPA</div>
                <div className="mt-1 font-mono text-xl font-semibold text-emerald-800 tabular-nums">
                  {cumulative.formattedCgpa}
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <div className="text-xs text-slate-500">Academic Standing</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">{cumulative.standing}</div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 md:col-span-5 md:border-t-0 md:border-l md:pl-6 md:pt-0">
              <div className="text-xs font-semibold text-slate-700">University Grading Scale</div>
              <div className="mt-2 grid grid-cols-3 gap-x-3 gap-y-1 font-mono text-xs text-slate-600 tabular-nums">
                <span>A: 70–100 (5.0)</span>
                <span>B: 60–69 (4.0)</span>
                <span>C: 50–59 (3.0)</span>
                <span>D: 45–49 (2.0)</span>
                <span>E: 40–44 (1.0)</span>
                <span>F: 0–39 (0.0)</span>
              </div>
            </div>
          </div>
        </article>

        {stuDispatches.length > 0 && (
          <div className="no-print rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">Parent PDF Dispatch History</h3>
            <div className="mt-3 divide-y divide-slate-100 text-xs">
              {stuDispatches.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="text-slate-700">
                    Sent to <span className="font-mono font-medium">{log.parentEmail}</span> · {log.dispatchedBy}
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    GPA {log.gpa} · {log.dispatchedAt}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {stuEmailAlerts.length > 0 && (
          <div className="no-print rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Automated Result Email Alerts ({stuEmailAlerts.length})
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Automatic email notifications dispatched when new examination scores were uploaded to your record.
            </p>
            <div className="mt-3 divide-y divide-slate-100 text-xs">
              {stuEmailAlerts.map((alert) => (
                <div key={alert.id} className="space-y-1 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      <span className="font-mono">{alert.subjectSummary}</span> · {alert.classLabel}
                    </span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      GPA {alert.gpa} · {alert.createdAt}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600">
                    {alert.outcomes.map((o, idx) => (
                      <span key={`${alert.id}-${idx}`}>
                        {o.role} (<span className="font-mono">{o.recipientEmail}</span>):{' '}
                        <strong
                          className={
                            o.status === 'Sent'
                              ? 'text-emerald-700'
                              : o.status === 'Queued (Sandbox Outbox)'
                                ? 'text-blue-700'
                                : 'text-red-700'
                          }
                        >
                          {o.status}
                        </strong>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8 lg:px-10">
      {!loggedInStudent ? (
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="no-print flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <div className="text-xs font-medium text-slate-500">
                {siteSettings.universityName} · {siteSettings.departmentName}
              </div>
              <h1 className="mt-1 font-display text-2xl font-semibold text-slate-950 sm:text-3xl">
                Student Account Sign In & Registration
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Sign in with your own Matriculation Number or register a new student account to access your private dashboard.
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToLogin}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Back to Login / Sign In
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:p-8">
                <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
                  <button
                    type="button"
                    onClick={() => setAuthTab('login')}
                    className={`rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      authTab === 'login'
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    Student Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab('register')}
                    className={`rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      authTab === 'register'
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    New Student Registration
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('forgot');
                      setForgotError(null);
                      setForgotSuccess(null);
                    }}
                    className={`rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      authTab === 'forgot'
                        ? 'bg-slate-950 text-white'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    Forgot Password
                  </button>
                </div>

                {authTab === 'register' ? (
                  !siteSettings.allowStudentSelfRegistration ? (
                    <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                      Student self-registration is currently disabled by the Website Owner. Please sign in with an existing Matriculation Number or contact the Owner Portal.
                    </div>
                  ) : (
                    <form onSubmit={handleRegistrationSubmit} className="mt-6 space-y-4">
                      <div>
                        <h2 className="font-sans text-lg font-semibold text-slate-900">
                          Create Student Account & Enter Dashboard
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Upon registration, you are signed directly into your personal Student Dashboard to register payments and view results.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Full Name</label>
                          <input
                            type="text"
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder="e.g. Sadiq Ibrahim Musa"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Matriculation Number</label>
                          <input
                            type="text"
                            value={regMatric}
                            onChange={(e) => setRegMatric(e.target.value)}
                            placeholder="e.g. 26/SCC/COM/0105"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Student Email</label>
                          <input
                            type="email"
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            placeholder="student@jsumahsm.edu.ng"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Class / Level & Semester</label>
                          <select
                            value={regClassId}
                            onChange={(e) => setRegClassId(e.target.value)}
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
                          <label className="block text-xs font-medium text-slate-700">Gender</label>
                          <select
                            value={regGender}
                            onChange={(e) => setRegGender(e.target.value as 'Male' | 'Female')}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          >
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Date of Birth</label>
                          <input
                            type="date"
                            value={regDob}
                            onChange={(e) => setRegDob(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Parent / Guardian Name</label>
                          <input
                            type="text"
                            value={regParentName}
                            onChange={(e) => setRegParentName(e.target.value)}
                            placeholder="Guardian full name"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">Parent Email</label>
                          <input
                            type="email"
                            value={regParentEmail}
                            onChange={(e) => setRegParentEmail(e.target.value)}
                            placeholder="parent@familymail.ng"
                            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700">Create Portal Password</label>
                        <input
                          type="password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                          required
                        />
                      </div>

                      <StudentDocumentUploadGrid
                        matricNo={regMatric}
                        studentName={regName}
                        documents={regDocuments}
                        onChangeDocument={handleRegDocumentChange}
                      />

                      {regError && <p className="text-xs font-medium text-red-700">{regError}</p>}

                      <button
                        type="submit"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-900"
                      >
                        <UserPlus className="h-4 w-4" />
                        <span>Register & Open My Student Dashboard</span>
                      </button>
                    </form>
                  )
                ) : authTab === 'login' ? (
                  <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                    <div>
                      <h2 className="font-sans text-lg font-semibold text-slate-900">
                        Student Dashboard Sign In
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Enter your Matriculation Number or Student Email and password.
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Matriculation Number or Email
                      </label>
                      <input
                        type="text"
                        value={loginId}
                        onChange={(e) => setLoginId(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm"
                        required
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-medium text-slate-700">Password</label>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotMatric(loginId);
                            setAuthTab('forgot');
                            setForgotError(null);
                            setForgotSuccess(null);
                          }}
                          className="text-xs font-semibold text-emerald-800 hover:underline"
                        >
                          Forgot Password?
                        </button>
                      </div>
                      <input
                        type="password"
                        value={loginPass}
                        onChange={(e) => setLoginPass(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                        required
                      />
                    </div>
                    {loginError && <p className="text-xs font-medium text-red-700">{loginError}</p>}
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
                    >
                      <span>Sign In to Student Dashboard</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const res = onResetStudentPassword(forgotMatric, forgotEmail, forgotNewPass);
                      if (!res.ok) {
                        setForgotError(res.error);
                        setForgotSuccess(null);
                        return;
                      }
                      setForgotError(null);
                      setForgotSuccess(
                        `Password updated for ${res.student.fullName} (${res.student.matricNo}). You can now sign in with your new password.`
                      );
                      setLoginId(res.student.matricNo);
                      setLoginPass(forgotNewPass);
                    }}
                    className="mt-6 space-y-4"
                  >
                    <div>
                      <h2 className="font-sans text-lg font-semibold text-slate-900">
                        Reset Forgotten Student Password
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Verify your Matriculation Number and registered Student or Parent Email to create a new password.
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Matriculation Number
                      </label>
                      <input
                        type="text"
                        value={forgotMatric}
                        onChange={(e) => setForgotMatric(e.target.value)}
                        placeholder="e.g. 23/SCC/COM/0020"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        Registered Student Email or Parent Email
                      </label>
                      <input
                        type="email"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="abdurrahman.adamu@jsumahsm.edu.ng"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700">
                        New Password (minimum 6 characters)
                      </label>
                      <input
                        type="password"
                        value={forgotNewPass}
                        onChange={(e) => setForgotNewPass(e.target.value)}
                        placeholder="Enter new password"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                        required
                      />
                    </div>
                    {forgotError && <p className="text-xs font-medium text-red-700">{forgotError}</p>}
                    {forgotSuccess && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                        {forgotSuccess}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-800 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900"
                      >
                        <KeyRound className="h-4 w-4" />
                        <span>Update Password</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAuthTab('login')}
                        className="rounded-lg border border-slate-300 px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Back to Sign In
                      </button>
                    </div>
                  </form>
                )}
          </div>
        </div>
      ) : (
        /* AUTHENTICATED DIRECT STUDENT DASHBOARD */
        <>
          <div className="no-print mb-6 border-b border-slate-200 pb-4">
            <div className="text-xs font-medium text-slate-500">
              {siteSettings.universityName} · {siteSettings.departmentName}
            </div>
            <h1 className="mt-1 font-display text-2xl font-semibold text-slate-950">
              Student Personal Dashboard
            </h1>
          </div>
          <div className="flex flex-col gap-6 lg:flex-row">
              {/* Student Dashboard Sidebar (Hidden on Print) — Black, Green & Blue */}
              <aside className="no-print w-full shrink-0 rounded-xl border border-slate-800 bg-slate-950 text-white lg:w-[260px] h-fit">
                <div className="border-b border-slate-800 p-5">
                  <div className="text-xs font-semibold text-blue-400">Student Dashboard</div>
                  <div className="mt-1 text-base font-semibold text-white truncate">
                    {loggedInStudent.fullName}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-emerald-400 tabular-nums">
                    {loggedInStudent.matricNo}
                  </div>
                </div>

                <nav className="flex flex-row gap-1 overflow-x-auto p-3 lg:flex-col">
                  {[
                    {
                      heading: 'Academic & Records',
                      items: [
                        { id: 'home' as const, label: 'Dashboard Home', icon: LayoutDashboard },
                        { id: 'results' as const, label: 'My Exam Results', icon: FileText },
                        { id: 'course-reg' as const, label: 'Course Registration', icon: ClipboardCheck },
                        { id: 'materials' as const, label: 'Study Materials & Slides', icon: FolderDown },
                        { id: 'calendar' as const, label: 'Academic Calendar', icon: CalendarDays },
                      ],
                    },
                    {
                      heading: 'Services & Campus',
                      items: [
                        { id: 'print-center' as const, label: 'Print ID Card & Forms', icon: Printer },
                        { id: 'id-card' as const, label: 'Student ID Card', icon: IdCard },
                        { id: 'payments' as const, label: 'Payment & Bank Accounts', icon: CreditCard },
                        { id: 'campus-gallery' as const, label: 'Campus Gallery', icon: Images },
                        { id: 'courses' as const, label: 'Profile & Courses', icon: BookOpen },
                      ],
                    },
                  ].map((group, groupIdx) => (
                    <div
                      key={group.heading}
                      className={`flex flex-row gap-1 lg:flex-col ${
                        groupIdx > 0 ? 'lg:mt-3 lg:border-t lg:border-slate-800/80 lg:pt-3' : ''
                      }`}
                    >
                      <div className="hidden px-3 pb-1 text-[11px] font-medium text-slate-400 lg:block">
                        {group.heading}
                      </div>
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const active = dashTab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setDashTab(item.id)}
                            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                              active
                                ? 'bg-emerald-700 text-white'
                                : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </nav>

                <div className="border-t border-slate-800 p-4">
                  <button
                    type="button"
                    onClick={onSignOutStudent}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out Student</span>
                  </button>
                </div>
              </aside>

              {/* Student Dashboard Content */}
              <div className="flex-1 space-y-6">
                {(() => {
                  const stuClass = classes.find((c) => c.id === loggedInStudent.classId);
                  const cumulative = computeCumulativeGpa(loggedInStudent);
                  const stuPayments = payments.filter((p) => p.studentId === loggedInStudent.id);
                  const verifiedPaid = stuPayments
                    .filter((p) => p.status === 'Verified')
                    .reduce((sum, p) => sum + p.amountNaira, 0);
                  const assignedSubjects = subjects.filter((s) =>
                    combinations.some((c) => c.classId === loggedInStudent.classId && c.subjectId === s.id)
                  );
                  const idCardFee =
                    feeSchedules.find(
                      (f) => f.id === 'fee-id-card' || f.title.toLowerCase().includes('id card')
                    ) ?? {
                      id: 'fee-id-card',
                      title: 'Student ID Card Fee',
                      amountNaira: 2500,
                      description: 'Official Student Identity Card biometric capture & print clearance.',
                      requiredForResult: false,
                    };
                  const idCardPayments = stuPayments.filter(
                    (p) => p.feeId === idCardFee.id || p.feeTitle.toLowerCase().includes('id card')
                  );
                  const isIdCardPaid = idCardPayments.some((p) => p.status === 'Verified');
                  const isIdCardPending =
                    !isIdCardPaid &&
                    idCardPayments.some((p) => p.status === 'Pending Verification');

                  return (
                    <>
                      {/* FORMAL ACADEMIC TRANSCRIPT PDF PREVIEW PANEL */}
                      {transcriptPreview && (
                        <section
                          aria-label="Formal Academic Transcript PDF Preview"
                          className="rounded-2xl border border-slate-800 bg-slate-950 text-white overflow-hidden"
                        >
                          <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
                            <div>
                              <div className="text-xs font-medium text-emerald-400">
                                Formal Academic Transcript PDF · {transcriptPreview.scopeLabel}
                              </div>
                              <h3 className="mt-0.5 font-display text-lg font-semibold text-white">
                                {transcriptPreview.payload.student.fullName} ({transcriptPreview.payload.student.matricNo})
                              </h3>
                              <div className="mt-0.5 text-[11px] text-slate-400">
                                {transcriptPreview.fileName} · Generated at {transcriptPreview.generatedAt}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1">
                                <button
                                  type="button"
                                  onClick={() => setTranscriptPreviewMode('pdf')}
                                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                                    transcriptPreviewMode === 'pdf'
                                      ? 'bg-blue-700 text-white'
                                      : 'text-slate-300 hover:text-white'
                                  }`}
                                >
                                  PDF Document Viewer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTranscriptPreviewMode('sheet')}
                                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                                    transcriptPreviewMode === 'sheet'
                                      ? 'bg-emerald-700 text-white'
                                      : 'text-slate-300 hover:text-white'
                                  }`}
                                >
                                  A4 Transcript Layout
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => downloadStudentResultsPdf(transcriptPreview.payload)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 whitespace-nowrap shrink-0"
                              >
                                <Download className="h-3.5 w-3.5" />
                                <span>Download PDF</span>
                              </button>

                              <button
                                type="button"
                                onClick={handleCloseTranscriptPreview}
                                aria-label="Close transcript PDF preview"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>Close</span>
                              </button>
                            </div>
                          </div>

                          {transcriptPreviewMode === 'pdf' ? (
                            <div className="bg-slate-900 p-4 sm:p-6">
                              <iframe
                                src={transcriptPreview.blobUrl}
                                title={`Formal Academic Transcript PDF Preview for ${transcriptPreview.payload.student.fullName}`}
                                className="h-[640px] w-full rounded-xl border border-slate-700 bg-white"
                              />
                            </div>
                          ) : (
                            <div className="bg-slate-100 p-6 text-slate-900">
                              <div className="mx-auto max-w-4xl rounded-xl border border-slate-300 bg-white p-8">
                                <div className="border-b-2 border-slate-950 pb-4">
                                  <div className="text-xs font-semibold text-emerald-800">
                                    {transcriptPreview.payload.siteSettings.universityName}
                                  </div>
                                  <div className="mt-1 font-display text-xl font-semibold text-slate-950">
                                    Formal Academic Transcript
                                  </div>
                                  <div className="mt-0.5 text-xs text-slate-600">
                                    {transcriptPreview.payload.siteSettings.departmentName} · {transcriptPreview.payload.scopeLabel}
                                  </div>
                                </div>

                                <div className="mt-4 grid grid-cols-2 gap-4 border-b border-slate-200 pb-4 text-xs sm:grid-cols-4">
                                  <div>
                                    <div className="text-slate-500">Student Name</div>
                                    <div className="font-semibold text-slate-950">{transcriptPreview.payload.student.fullName}</div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500">Matriculation No</div>
                                    <div className="font-mono font-semibold text-emerald-800">{transcriptPreview.payload.student.matricNo}</div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500">Academic Standing</div>
                                    <div className="font-semibold text-slate-950">{transcriptPreview.payload.standing}</div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500">Cumulative CGPA</div>
                                    <div className="font-mono font-bold text-emerald-800">{transcriptPreview.payload.formattedCgpa} / 5.00</div>
                                  </div>
                                </div>

                                {transcriptPreview.payload.rows.length === 0 ? (
                                  <p className="py-8 text-center text-xs text-slate-500">
                                    No examination results have been recorded for this filter yet.
                                  </p>
                                ) : (
                                  <div className="mt-4 overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                      <thead>
                                        <tr className="border-b border-slate-300 bg-slate-50 text-slate-700">
                                          <th className="px-3 py-2">Code</th>
                                          <th className="px-3 py-2">Course Title</th>
                                          <th className="px-3 py-2 text-right">Units</th>
                                          <th className="px-3 py-2 text-right">CA</th>
                                          <th className="px-3 py-2 text-right">Exam</th>
                                          <th className="px-3 py-2 text-right">Total</th>
                                          <th className="px-3 py-2 text-right">Grade</th>
                                          <th className="px-3 py-2 text-right">Status</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-200">
                                        {transcriptPreview.payload.rows.map((r) => (
                                          <tr key={r.record.id}>
                                            <td className="px-3 py-2 font-mono font-semibold">{r.subject?.subjectCode ?? 'N/A'}</td>
                                            <td className="px-3 py-2">{r.subject?.subjectName ?? 'Course'}</td>
                                            <td className="px-3 py-2 text-right font-mono tabular-nums">{r.units}</td>
                                            <td className="px-3 py-2 text-right font-mono tabular-nums">{r.record.caScore}</td>
                                            <td className="px-3 py-2 text-right font-mono tabular-nums">{r.record.examScore}</td>
                                            <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">{r.total}</td>
                                            <td className="px-3 py-2 text-right font-mono font-semibold">{r.gradeInfo.grade}</td>
                                            <td className={`px-3 py-2 text-right font-semibold ${r.gradeInfo.passed ? 'text-emerald-700' : 'text-red-700'}`}>
                                              {r.gradeInfo.passed ? 'Pass' : 'Carryover'}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </section>
                      )}

                      {/* DASHBOARD HOME TAB */}
                      {dashTab === 'home' && (
                        <div className="space-y-6">
                          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 p-6 text-white">
                            <div className="flex flex-wrap items-center justify-between gap-5">
                              <div className="flex items-center gap-4">
                                {loggedInStudent.passportPhoto ? (
                                  <img
                                    src={loggedInStudent.passportPhoto}
                                    alt={loggedInStudent.fullName}
                                    className="h-18 w-15 rounded-xl border border-emerald-500/50 object-cover"
                                  />
                                ) : (
                                  <div className="flex h-18 w-15 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 font-display text-lg font-bold text-emerald-400">
                                    {loggedInStudent.fullName
                                      .split(' ')
                                      .slice(0, 2)
                                      .map((n) => n[0])
                                      .join('')
                                      .toUpperCase()}
                                  </div>
                                )}
                                <div>
                                  <div className="text-xs font-semibold text-emerald-400">
                                    {siteSettings.currentSession} · {siteSettings.currentSemester}
                                  </div>
                                  <h2 className="mt-1 font-display text-2xl font-semibold text-white">
                                    {loggedInStudent.fullName}
                                  </h2>
                                  <div className="mt-1 text-xs text-slate-300">
                                    <span className="font-mono text-blue-300">{loggedInStudent.matricNo}</span>
                                    <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
                                    <span>{stuClass ? formatClassLabel(stuClass) : 'Computer Science'}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => handleGenerateTranscriptPdfPreview(loggedInStudent, 'all')}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>Preview Transcript PDF</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDashTab('print-center')}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
                                >
                                  <Printer className="h-3.5 w-3.5 text-blue-400" />
                                  <span>Print ID Card &amp; Forms</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDashTab('course-reg')}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
                                >
                                  <ClipboardCheck className="h-3.5 w-3.5" />
                                  <span>Register Courses</span>
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* 4-Column Interactive KPI Summary Strip */}
                          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                            <button
                              type="button"
                              onClick={() => setDashTab('results')}
                              className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-emerald-300"
                            >
                              <div className="text-xs text-slate-500">Cumulative GPA (CGPA)</div>
                              <div className="mt-1 font-mono text-2xl font-semibold text-emerald-800 tabular-nums">
                                {cumulative.formattedCgpa}
                                <span className="ml-1 text-xs font-normal text-slate-500">/ 5.00</span>
                              </div>
                              <div className="mt-0.5 text-[11px] font-medium text-slate-600">
                                {cumulative.totalCourses > 0 ? cumulative.standing : 'No results yet'}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDashTab('id-card')}
                              className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-blue-300"
                            >
                              <div className="text-xs text-slate-500">ID Card Print Status</div>
                              <div
                                className={`mt-1 text-sm font-semibold ${
                                  isIdCardPaid
                                    ? 'text-emerald-700'
                                    : isIdCardPending
                                    ? 'text-amber-700'
                                    : 'text-slate-900'
                                }`}
                              >
                                {isIdCardPaid
                                  ? 'Paid & Print Unlocked'
                                  : isIdCardPending
                                  ? 'Pending Verification'
                                  : 'Pay ₦2,500 to Print'}
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-500">
                                Manage ID card &amp; QR clearance
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDashTab('payments')}
                              className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-emerald-300"
                            >
                              <div className="text-xs text-slate-500">Verified Payments</div>
                              <div className="mt-1 font-mono text-2xl font-semibold text-slate-950 tabular-nums">
                                ₦{verifiedPaid.toLocaleString()}
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-500">
                                {stuPayments.length} recorded transaction{stuPayments.length === 1 ? '' : 's'}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDashTab('id-card')}
                              className="rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-blue-300"
                            >
                              <div className="text-xs text-slate-500">Passport Photo</div>
                              <div className="mt-1 text-sm font-semibold text-slate-900">
                                {loggedInStudent.passportPhoto
                                  ? `Uploaded (${loggedInStudent.passportSizeLabel ?? 'Ready'})`
                                  : 'Not Uploaded Yet'}
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-500">
                                Update biometric photo (≤ 10 MB)
                              </div>
                            </button>
                          </div>

                          {/* Primary Operational Row: Academic Alerts + Cumulative CGPA Standing */}
                          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                            <div className="lg:col-span-7">
                              <StudentNotificationPanel
                                student={loggedInStudent}
                                studentClass={stuClass}
                                calendarEvents={calendarEvents}
                                results={results}
                                subjects={subjects}
                                classes={classes}
                                payments={payments}
                                courseRegistrations={courseRegistrations}
                                siteSettings={siteSettings}
                                onNavigateTab={(tab) => setDashTab(tab)}
                              />
                            </div>

                            {/* Cumulative GPA (CGPA) Summary Card */}
                            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
                              <div className="border-b border-slate-200 pb-4">
                                <h3 className="text-sm font-semibold text-slate-900">
                                  Cumulative GPA &amp; Standing
                                </h3>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  Credit-weighted average across all recorded courses on your transcript.
                                </p>
                              </div>

                              {cumulative.totalCourses === 0 ? (
                                <p className="mt-4 text-xs leading-relaxed text-slate-500">
                                  No examination results have been recorded for your account yet. Once lecturers post your scores, your CGPA will calculate automatically.
                                </p>
                              ) : (
                                <dl className="mt-4 divide-y divide-slate-100 text-xs">
                                  <div className="flex items-center justify-between py-2.5">
                                    <dt className="text-slate-500">Cumulative CGPA</dt>
                                    <dd className="font-mono text-base font-bold text-emerald-800 tabular-nums">
                                      {cumulative.formattedCgpa} / 5.00
                                    </dd>
                                  </div>
                                  <div className="flex items-center justify-between py-2.5">
                                    <dt className="text-slate-500">Classification</dt>
                                    <dd className="font-semibold text-slate-950">{cumulative.standing}</dd>
                                  </div>
                                  <div className="flex items-center justify-between py-2.5">
                                    <dt className="text-slate-500">Total Quality Points</dt>
                                    <dd className="font-mono font-semibold text-slate-950 tabular-nums">
                                      {cumulative.totalQualityPoints.toFixed(1)}
                                    </dd>
                                  </div>
                                  <div className="flex items-center justify-between py-2.5">
                                    <dt className="text-slate-500">Credit Units (Earned / Attempted)</dt>
                                    <dd className="font-mono font-semibold text-slate-950 tabular-nums">
                                      {cumulative.earnedCredits} / {cumulative.totalCredits}
                                    </dd>
                                  </div>
                                  <div className="flex items-center justify-between py-2.5">
                                    <dt className="text-slate-500">Courses (Passed / Carryover)</dt>
                                    <dd className="font-mono font-semibold text-slate-950 tabular-nums">
                                      {cumulative.passedCount} / {cumulative.failedCount}
                                    </dd>
                                  </div>
                                </dl>
                              )}

                              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                                <button
                                  type="button"
                                  onClick={() => handleGenerateTranscriptPdfPreview(loggedInStudent, 'all')}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>Preview Transcript</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    downloadStudentResultsPdf({
                                      student: loggedInStudent,
                                      studentClass: stuClass,
                                      siteSettings,
                                      rows: cumulative.rows,
                                      totalCredits: cumulative.totalCredits,
                                      earnedCredits: cumulative.earnedCredits,
                                      passedCount: cumulative.passedCount,
                                      failedCount: cumulative.failedCount,
                                      formattedGpa: cumulative.formattedCgpa,
                                      formattedCgpa: cumulative.formattedCgpa,
                                      standing: cumulative.standing,
                                      scopeLabel: 'All Recorded Semesters (Cumulative)',
                                    });
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  <span>Download PDF</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDashTab('results')}
                                  className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
                                >
                                  <span>Full Breakdown</span>
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Semester-by-Semester GPA Trend Analysis */}
                          <GpaTrendChart
                            studentName={loggedInStudent.fullName}
                            semesters={cumulative.semesterBreakdowns}
                            cumulativeCgpa={cumulative.formattedCgpa}
                          />

                          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                            {/* Previous Payments History Table */}
                            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                                <div>
                                  <h3 className="text-sm font-semibold text-slate-900">
                                    Previous Payments History ({stuPayments.length})
                                  </h3>
                                  <p className="mt-0.5 text-[11px] text-slate-500">
                                    All previous fee payments recorded on your account with verification status, amount, and payment date.
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setDashTab('payments')}
                                  className="text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0"
                                >
                                  Manage & Pay Fees
                                </button>
                              </div>
                              {stuPayments.length === 0 ? (
                                <p className="mt-4 text-xs text-slate-500">
                                  You have not made any fee payments yet. Go to Payment & Bank Accounts or Student ID Card to submit a payment.
                                </p>
                              ) : (
                                <div className="mt-3 overflow-x-auto">
                                  <table className="w-full text-left text-xs">
                                    <thead>
                                      <tr className="border-b border-slate-200 text-slate-500">
                                        <th className="py-2 pr-3 font-medium">Fee Item & Ref</th>
                                        <th className="py-2 px-3 font-medium">Payment Date</th>
                                        <th className="py-2 px-3 text-right font-medium">Amount</th>
                                        <th className="py-2 pl-3 text-right font-medium">Status</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                      {stuPayments.map((p) => (
                                        <tr key={p.id} className="hover:bg-slate-50">
                                          <td className="py-2.5 pr-3">
                                            <div className="font-semibold text-slate-900">{p.feeTitle}</div>
                                            <div className="font-mono text-[11px] text-slate-500">
                                              {p.referenceCode} · {p.paymentMethod}
                                            </div>
                                          </td>
                                          <td className="py-2.5 px-3 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                                            {p.paidAt}
                                          </td>
                                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-950 tabular-nums whitespace-nowrap">
                                            ₦{p.amountNaira.toLocaleString()}
                                          </td>
                                          <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                                            {p.status === 'Verified' && (
                                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                <span>Verified</span>
                                              </span>
                                            )}
                                            {p.status === 'Pending Verification' && (
                                              <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                                                <Clock className="h-3.5 w-3.5" />
                                                <span>Pending</span>
                                              </span>
                                            )}
                                            {p.status === 'Rejected' && (
                                              <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                                                <XCircle className="h-3.5 w-3.5" />
                                                <span>Rejected</span>
                                              </span>
                                            )}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>

                            {/* Academic Calendar Preview */}
                            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
                              <div className="flex items-center justify-between">
                                <h3 className="text-sm font-semibold text-slate-900">
                                  Upcoming Academic Calendar
                                </h3>
                                <button
                                  type="button"
                                  onClick={() => setDashTab('calendar')}
                                  className="text-xs font-semibold text-emerald-800 hover:underline"
                                >
                                  Full Calendar
                                </button>
                              </div>
                              <div className="mt-3 divide-y divide-slate-100 text-xs">
                                {calendarEvents.slice(0, 4).map((ev) => (
                                  <div key={ev.id} className="py-2.5">
                                    <div className="font-mono text-[11px] font-semibold text-emerald-800">
                                      {ev.date} · {ev.category}
                                    </div>
                                    <div className="mt-0.5 font-medium text-slate-900">{ev.title}</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* JSUMAHS Campus Photo Slideshow & Music Player */}
                          <CampusSpotlightCarousel
                            universityName={siteSettings.universityName}
                            departmentName={siteSettings.departmentName}
                          />
                        </div>
                      )}

                      {/* STUDENT ID CARD TAB (10MB PASSPORT UPLOAD + PAYMENT GATE BEFORE PRINTING) */}
                      {dashTab === 'id-card' && (
                        <div className="space-y-6">
                          {/* Header + Conditional Print Button */}
                          <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
                            <div>
                              <h2 className="font-sans text-base font-semibold text-slate-900">
                                Official Digital Student Identity Card
                              </h2>
                              <p className="mt-0.5 text-xs text-slate-500">
                                Upload your passport photograph (up to 10 MB) and pay the Student ID Card Fee (₦{idCardFee.amountNaira.toLocaleString()}) to unlock PDF printing.
                              </p>
                            </div>
                            {isIdCardPaid ? (
                              <div className="flex flex-wrap items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    downloadStudentIdCardPdf({
                                      student: loggedInStudent,
                                      studentClass: stuClass,
                                      siteSettings,
                                      qrDataUrl: studentQrDataUrl || undefined,
                                    });
                                  }}
                                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  <span>Download ID Card PDF</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => window.print()}
                                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
                                >
                                  <Printer className="h-3.5 w-3.5" />
                                  <span>Print ID Card</span>
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled
                                className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-slate-300 bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-500"
                                title="Pay Student ID Card Fee to unlock printing"
                              >
                                <Lock className="h-3.5 w-3.5" />
                                <span>Pay ID Card Fee to Unlock Print</span>
                              </button>
                            )}
                          </div>

                          {/* 10 MB Passport Upload Bar & Payment Clearance Gate */}
                          <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-12">
                            {/* Passport Photograph Uploader (up to 10 MB) */}
                            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
                              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                <Camera className="h-4 w-4 text-emerald-800" />
                                <span>Passport Photograph Upload (Max 10 MB)</span>
                              </h3>
                              <p className="mt-1 text-xs text-slate-500">
                                Supports JPG, PNG, or WebP images up to <strong>10 MB</strong>. Your photo appears directly on the ID card below.
                              </p>

                              <div className="mt-4 flex items-center gap-4">
                                {loggedInStudent.passportPhoto ? (
                                  <img
                                    src={loggedInStudent.passportPhoto}
                                    alt={loggedInStudent.fullName}
                                    className="h-24 w-20 rounded-xl border border-slate-300 object-cover"
                                  />
                                ) : (
                                  <div className="flex h-24 w-20 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                                    No Photo
                                  </div>
                                )}
                                <div className="space-y-2">
                                  <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                                    <Upload className="h-3.5 w-3.5" />
                                    <span>
                                      {dashPassportLoading
                                        ? 'Processing...'
                                        : loggedInStudent.passportPhoto
                                        ? 'Change Passport Photo'
                                        : 'Upload Passport (≤ 10 MB)'}
                                    </span>
                                    <input
                                      type="file"
                                      accept="image/jpeg,image/png,image/webp"
                                      onChange={handleDashPassportChange}
                                      className="sr-only"
                                    />
                                  </label>
                                  {loggedInStudent.passportSizeLabel && (
                                    <div className="font-mono text-[11px] text-slate-600">
                                      Uploaded file: {loggedInStudent.passportSizeLabel}
                                    </div>
                                  )}
                                </div>
                              </div>
                              {dashPassportError && (
                                <p className="mt-3 text-xs font-medium text-red-700">{dashPassportError}</p>
                              )}
                              {dashPassportSuccess && (
                                <p className="mt-3 text-xs font-medium text-emerald-800">{dashPassportSuccess}</p>
                              )}
                            </div>

                            {/* ID Card Payment Clearance Gate */}
                            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
                              {isIdCardPaid ? (
                                <div className="flex h-full flex-col justify-between gap-4">
                                  <div>
                                    <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                                      <CheckCircle2 className="h-4 w-4" />
                                      <span>Student ID Card Payment Cleared</span>
                                    </div>
                                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                                      Your payment for <strong>{idCardFee.title}</strong> (₦
                                      {idCardFee.amountNaira.toLocaleString()}) has been verified. You can now print or save your official Student ID Card PDF anytime.
                                    </p>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-3">
                                    <button
                                      type="button"
                                      onClick={() => window.print()}
                                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                                    >
                                      <Printer className="h-3.5 w-3.5" />
                                      <span>Print Student ID Card Now</span>
                                    </button>
                                  </div>
                                </div>
                              ) : isIdCardPending ? (
                                <div className="space-y-3">
                                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                                    <Clock className="h-4 w-4" />
                                    <span>ID Card Payment Submitted — Pending Owner Verification</span>
                                  </div>
                                  <p className="text-xs leading-relaxed text-slate-600">
                                    Your bank transfer or bursary teller payment for <strong>{idCardFee.title}</strong> is awaiting verification by <strong>Abdurrahman Adamu (Owner Portal)</strong>. Printing unlocks automatically once verified.
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedFeeId(idCardFee.id);
                                      setDashTab('payments');
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                                  >
                                    <CreditCard className="h-3.5 w-3.5" />
                                    <span>View Payment History & Options</span>
                                  </button>
                                </div>
                              ) : (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    const needsBank =
                                      idCardPayMethod === 'Bank Transfer' ||
                                      idCardPayMethod === 'University Bursary Teller';
                                    const created = onSubmitPayment({
                                      studentId: loggedInStudent.id,
                                      feeId: idCardFee.id,
                                      session: siteSettings.currentSession,
                                      semester: siteSettings.currentSemester,
                                      paymentMethod: idCardPayMethod,
                                      bankAccountId: needsBank
                                        ? idCardPayBankId || activeBanks[0]?.id
                                        : undefined,
                                      customReference: idCardCustomRef,
                                    });
                                    if (created) {
                                      setIdCardCustomRef('');
                                      setIdCardPayMessage(
                                        created.status === 'Verified'
                                          ? `ID Card payment verified (${created.referenceCode}). You can now print your Student ID Card.`
                                          : `Bank payment submitted (${created.referenceCode}). Pending verification by Abdurrahman Adamu.`
                                      );
                                    }
                                  }}
                                  className="space-y-3"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                      <Lock className="h-4 w-4 text-amber-700" />
                                      <span>Payment Required Before Printing ID Card</span>
                                    </h3>
                                    <span className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
                                      ₦{idCardFee.amountNaira.toLocaleString()}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600">
                                    Students must pay the <strong>{idCardFee.title}</strong> before printing their Student ID Card PDF. Select your preferred payment method below:
                                  </p>

                                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                      <label className="block text-[11px] font-medium text-slate-700">
                                        Payment Method
                                      </label>
                                      <select
                                        value={idCardPayMethod}
                                        onChange={(e) =>
                                          setIdCardPayMethod(e.target.value as PaymentMethod)
                                        }
                                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                                      >
                                        <option value="Remita RRR">Remita RRR</option>
                                        <option value="Bank Transfer">Bank Transfer</option>
                                        <option value="University Bursary Teller">University Bursary Teller</option>
                                        <option value="Debit Card">Debit Card</option>
                                      </select>
                                    </div>
                                    {(idCardPayMethod === 'Bank Transfer' ||
                                      idCardPayMethod === 'University Bursary Teller') ? (
                                      <div>
                                        <label className="block text-[11px] font-medium text-slate-700">
                                          University Bank Account
                                        </label>
                                        <select
                                          value={idCardPayBankId}
                                          onChange={(e) => setIdCardPayBankId(e.target.value)}
                                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                                        >
                                          {activeBanks.map((bank) => (
                                            <option key={bank.id} value={bank.id}>
                                              {bank.bankName} — {bank.accountNumber}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    ) : (
                                      <div>
                                        <label className="block text-[11px] font-medium text-slate-700">
                                          {idCardPayMethod === 'Remita RRR'
                                            ? 'Remita RRR (Optional)'
                                            : 'Card Reference (Optional)'}
                                        </label>
                                        <input
                                          type="text"
                                          value={idCardCustomRef}
                                          onChange={(e) => setIdCardCustomRef(e.target.value)}
                                          placeholder={
                                            idCardPayMethod === 'Remita RRR'
                                              ? 'Optional — auto-generated if blank'
                                              : 'Optional reference'
                                          }
                                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                                        />
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                                    <button
                                      type="submit"
                                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                                    >
                                      <CreditCard className="h-3.5 w-3.5" />
                                      <span>Pay ID Card Fee (₦{idCardFee.amountNaira.toLocaleString()})</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedFeeId(idCardFee.id);
                                        setDashTab('payments');
                                      }}
                                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                      View All University Bank Accounts
                                    </button>
                                  </div>
                                  {idCardPayMessage && (
                                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
                                      {idCardPayMessage}
                                    </div>
                                  )}
                                </form>
                              )}
                            </div>
                          </div>

                          <div className={isIdCardPaid ? 'print-only-sheet' : ''}>
                            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                              {/* ID Card Front */}
                              <div className="overflow-hidden rounded-2xl border border-slate-300 bg-white">
                                <div className="bg-emerald-900 px-6 py-4 text-white">
                                  <div className="flex items-center justify-between gap-3">
                                    <div>
                                      <div className="text-[11px] font-semibold tracking-wider text-emerald-200">
                                        FEDERAL REPUBLIC OF NIGERIA · JIGAWA STATE
                                      </div>
                                      <div className="mt-0.5 font-display text-sm font-semibold leading-snug">
                                        {siteSettings.universityName}
                                      </div>
                                    </div>
                                    <BadgeCheck className="h-6 w-6 shrink-0 text-emerald-200" />
                                  </div>
                                </div>

                                <div className="p-6">
                                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                                    {/* Passport Photo or Initials Fallback */}
                                    {loggedInStudent.passportPhoto ? (
                                      <img
                                        src={loggedInStudent.passportPhoto}
                                        alt={`${loggedInStudent.fullName} Passport`}
                                        className="h-28 w-24 shrink-0 rounded-xl border border-slate-300 object-cover"
                                      />
                                    ) : (
                                      <div className="flex h-28 w-24 shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700">
                                        <span className="font-display text-2xl font-bold text-emerald-900">
                                          {loggedInStudent.fullName
                                            .split(' ')
                                            .slice(0, 2)
                                            .map((n) => n[0])
                                            .join('')
                                            .toUpperCase()}
                                        </span>
                                        <span className="mt-1 font-mono text-[10px] text-slate-500">
                                          NO PASSPORT
                                        </span>
                                      </div>
                                    )}

                                    <div className="flex-1 space-y-2 text-xs">
                                      <div>
                                        <div className="text-[11px] text-slate-500">Student Full Name</div>
                                        <div className="text-base font-bold text-slate-950">
                                          {loggedInStudent.fullName}
                                        </div>
                                      </div>
                                      <div className="grid grid-cols-2 gap-3">
                                        <div>
                                          <div className="text-[11px] text-slate-500">Matriculation No</div>
                                          <div className="font-mono font-semibold text-emerald-900 tabular-nums">
                                            {loggedInStudent.matricNo}
                                          </div>
                                        </div>
                                        <div>
                                          <div className="text-[11px] text-slate-500">Academic Level</div>
                                          <div className="font-semibold text-slate-900">
                                            {stuClass?.className ?? 'Computer Science'}
                                          </div>
                                        </div>
                                      </div>
                                      <div>
                                        <div className="text-[11px] text-slate-500">Department</div>
                                        <div className="font-medium text-slate-800">
                                          {siteSettings.departmentName}
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-3 text-[11px] text-slate-500">
                                    <span>
                                      Session:{' '}
                                      <strong className="font-mono text-slate-800">
                                        {stuClass?.session ?? siteSettings.currentSession}
                                      </strong>
                                    </span>
                                    <span>
                                      ID Card Clearance:{' '}
                                      <strong className={isIdCardPaid ? 'text-emerald-700' : 'text-amber-700'}>
                                        {isIdCardPaid
                                          ? 'Paid & Print Cleared'
                                          : isIdCardPending
                                          ? 'Pending Verification'
                                          : 'Payment Required'}
                                      </strong>
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* ID Card Back */}
                              <div className="flex flex-col justify-between rounded-2xl border border-slate-300 bg-slate-50 p-6">
                                <div className="space-y-3 text-xs">
                                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                                    <span className="font-semibold text-slate-900">
                                      Identity Verification & Emergency Details
                                    </span>
                                    <span className="font-mono text-[11px] text-slate-500">
                                      ID #{loggedInStudent.id.toUpperCase()}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <div className="text-slate-500">Gender</div>
                                      <div className="font-medium text-slate-900">{loggedInStudent.gender}</div>
                                    </div>
                                    <div>
                                      <div className="text-slate-500">Date of Birth</div>
                                      <div className="font-mono text-slate-900">{loggedInStudent.dob}</div>
                                    </div>
                                    <div>
                                      <div className="text-slate-500">Next of Kin / Parent</div>
                                      <div className="font-medium text-slate-900">{loggedInStudent.parentName}</div>
                                    </div>
                                    <div>
                                      <div className="text-slate-500">Parent Email</div>
                                      <div className="font-mono text-slate-700 truncate">{loggedInStudent.parentEmail}</div>
                                    </div>
                                  </div>
                                  <p className="pt-2 text-[11px] leading-relaxed text-slate-600">
                                    This card remains the property of {siteSettings.universityName}. If found, please return to the Office of the Registrar or Head of Department, Computer Science.
                                  </p>
                                </div>

                                <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">
                                  <div className="text-[11px] text-slate-600">
                                    <div className="font-semibold text-slate-900">Registrar / HOD Seal</div>
                                    <div>
                                      Issued: <span className="font-mono">{loggedInStudent.regDate}</span>
                                    </div>
                                    <div className="mt-0.5 font-mono text-[10px] text-emerald-800">
                                      QR Encoded: {loggedInStudent.matricNo}
                                    </div>
                                  </div>
                                  {studentQrDataUrl ? (
                                    <img
                                      src={studentQrDataUrl}
                                      alt={`QR verification code for ${loggedInStudent.fullName} (${loggedInStudent.matricNo})`}
                                      className="h-20 w-20 rounded-lg border border-slate-300 bg-white p-1"
                                    />
                                  ) : (
                                    <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-slate-300 bg-white text-[10px] font-mono text-slate-500">
                                      QR...
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* PRINT ID CARD & OTHER OFFICIAL FORMS CENTER */}
                      {dashTab === 'print-center' && (() => {
                        const studentRegs = courseRegistrations.filter(
                          (r) => r.studentId === loggedInStudent.id
                        );
                        const latestReg = studentRegs[0] ?? null;
                        const activeCoursesForForms = latestReg
                          ? subjects.filter((s) => latestReg.subjectIds.includes(s.id))
                          : assignedSubjects;
                        const isTuitionCleared = stuPayments.some(
                          (p) =>
                            p.status === 'Verified' &&
                            (p.feeId === 'fee-tuition' ||
                              p.feeTitle.toLowerCase().includes('tuition'))
                        );

                        return (
                          <div className="space-y-6">
                            {/* Header Banner */}
                            <div className="no-print rounded-2xl border border-slate-800 bg-slate-950 p-6 text-white">
                              <div className="flex flex-wrap items-center justify-between gap-4">
                                <div>
                                  <div className="text-xs font-semibold text-blue-400">
                                    Document & Clearance Hub
                                  </div>
                                  <h2 className="mt-1 font-display text-2xl font-semibold text-white">
                                    Print Student ID Card & Official Forms
                                  </h2>
                                  <p className="mt-1 text-xs text-slate-300">
                                    Download formatted PDF copies or print your Student ID Card, Examination Admit Card, Course Registration Form, Transcript, Payment Receipts, and Clearance Form.
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={activePrintableForm === 'id-card' && !isIdCardPaid}
                                  onClick={() => window.print()}
                                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300 whitespace-nowrap shrink-0"
                                >
                                  {activePrintableForm === 'id-card' && !isIdCardPaid ? (
                                    <>
                                      <Lock className="h-4 w-4 text-amber-400" />
                                      <span>Pay ID Card Fee to Print</span>
                                    </>
                                  ) : (
                                    <>
                                      <Printer className="h-4 w-4" />
                                      <span>Print Previewed Form</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            {printCenterNotice && (
                              <div className="no-print flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950">
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                                <span>{printCenterNotice}</span>
                              </div>
                            )}

                            {/* 6 Official Form Cards */}
                            <div className="no-print grid grid-cols-1 gap-5 md:grid-cols-2">
                              {/* 1. Student ID Card */}
                              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
                                <div>
                                  <div className="flex items-center justify-between gap-3">
                                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-950">
                                      <IdCard className="h-4 w-4 text-emerald-700" />
                                      <span>1. Official Digital Student ID Card</span>
                                    </span>
                                    <span
                                      className={`text-xs font-semibold ${
                                        isIdCardPaid ? 'text-emerald-700' : 'text-amber-700'
                                      }`}
                                    >
                                      {isIdCardPaid ? 'Print Cleared' : 'Fee Required'}
                                    </span>
                                  </div>
                                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                                    Front & Back Student Identity Card featuring your uploaded passport photo, Matriculation No (<span className="font-mono">{loggedInStudent.matricNo}</span>), and QR verification matrix.
                                  </p>
                                </div>
                                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                                  {isIdCardPaid ? (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const file = downloadStudentIdCardPdf({
                                            student: loggedInStudent,
                                            studentClass: stuClass,
                                            siteSettings,
                                            qrDataUrl: studentQrDataUrl || undefined,
                                          });
                                          setPrintCenterNotice(`Downloaded Student ID Card PDF: ${file}`);
                                        }}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
                                      >
                                        <Download className="h-3.5 w-3.5" />
                                        <span>Download ID Card PDF</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setDashTab('id-card')}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                                      >
                                        <Printer className="h-3.5 w-3.5" />
                                        <span>Open Card View</span>
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setDashTab('id-card')}
                                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                                    >
                                      <Lock className="h-3.5 w-3.5 text-amber-400" />
                                      <span>Pay ₦{idCardFee.amountNaira.toLocaleString()} to Unlock ID Card</span>
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* 2. Examination Hall Admit & Clearance Card */}
                              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
                                <div>
                                  <div className="flex items-center justify-between gap-3">
                                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-950">
                                      <ClipboardCheck className="h-4 w-4 text-blue-700" />
                                      <span>2. Examination Hall Admit Card</span>
                                    </span>
                                    <span
                                      className={`text-xs font-semibold ${
                                        isTuitionCleared ? 'text-emerald-700' : 'text-amber-700'
                                      }`}
                                    >
                                      {activeCoursesForForms.length} Courses
                                    </span>
                                  </div>
                                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                                    Printable Examination Admit & Invigilator Sign-Off Slip showing your eligible semester courses, passport photo, and HOD/Chief Examiner clearance block.
                                  </p>
                                </div>
                                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const file = downloadExamClearanceCardPdf({
                                        student: loggedInStudent,
                                        studentClass: stuClass,
                                        courses: activeCoursesForForms,
                                        siteSettings,
                                        isTuitionVerified: isTuitionCleared,
                                      });
                                      setPrintCenterNotice(`Downloaded Examination Admit Card PDF: ${file}`);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Download Exam Card PDF</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActivePrintableForm('exam-card');
                                      setTimeout(() => window.print(), 100);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                                  >
                                    <Printer className="h-3.5 w-3.5" />
                                    <span>Print Exam Card</span>
                                  </button>
                                </div>
                              </div>

                              {/* 3. Course Registration Form */}
                              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
                                <div>
                                  <div className="flex items-center justify-between gap-3">
                                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-950">
                                      <BookOpen className="h-4 w-4 text-emerald-700" />
                                      <span>3. Semester Course Registration Form</span>
                                    </span>
                                    <span className="font-mono text-xs font-semibold text-slate-700">
                                      {latestReg
                                        ? `${latestReg.totalCredits} Units`
                                        : `${assignedSubjects.reduce((s, c) => s + c.creditUnits, 0)} Units`}
                                    </span>
                                  </div>
                                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                                    Official Departmental Course Registration Form with Level Adviser and HOD approval signatures for {siteSettings.currentSession}.
                                  </p>
                                </div>
                                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const regRecord = latestReg ?? {
                                        id: `reg-preview-${loggedInStudent.id}`,
                                        studentId: loggedInStudent.id,
                                        matricNo: loggedInStudent.matricNo,
                                        studentName: loggedInStudent.fullName,
                                        targetLevel: stuClass?.className ?? '100 Level',
                                        session: siteSettings.currentSession,
                                        semester: siteSettings.currentSemester,
                                        subjectIds: assignedSubjects.map((c) => c.id),
                                        totalCredits: assignedSubjects.reduce(
                                          (sum, c) => sum + c.creditUnits,
                                          0
                                        ),
                                        status: 'Draft' as const,
                                        submittedAt: new Date().toISOString().slice(0, 10),
                                      };
                                      const file = downloadCourseRegistrationPdf({
                                        student: loggedInStudent,
                                        registration: regRecord,
                                        courses: activeCoursesForForms,
                                        siteSettings,
                                      });
                                      setPrintCenterNotice(`Downloaded Course Registration Form PDF: ${file}`);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Download Course Form PDF</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDashTab('course-reg')}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                                  >
                                    <span>Edit Courses</span>
                                  </button>
                                </div>
                              </div>

                              {/* 4. Official Academic Transcript & Biodata Clearance */}
                              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
                                <div>
                                  <div className="flex items-center justify-between gap-3">
                                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-950">
                                      <FileText className="h-4 w-4 text-blue-700" />
                                      <span>4. Biodata Clearance & Result Transcript</span>
                                    </span>
                                    <span className="font-mono text-xs font-semibold text-emerald-800">
                                      CGPA {cumulative.formattedCgpa}
                                    </span>
                                  </div>
                                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                                    Download your Student Biodata & Departmental Clearance Form or full A4 Academic Result Transcript across all recorded semesters.
                                  </p>
                                </div>
                                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const file = downloadBiodataClearancePdf({
                                        student: loggedInStudent,
                                        studentClass: stuClass,
                                        siteSettings,
                                        formattedCgpa: cumulative.formattedCgpa,
                                        standing: cumulative.standing,
                                        totalVerifiedPaid: verifiedPaid,
                                      });
                                      setPrintCenterNotice(`Downloaded Biodata Clearance Form PDF: ${file}`);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Clearance Form PDF</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleGenerateTranscriptPdfPreview(loggedInStudent, 'all')}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>Preview Transcript PDF</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const file = downloadStudentResultsPdf({
                                        student: loggedInStudent,
                                        studentClass: stuClass,
                                        siteSettings,
                                        rows: cumulative.rows,
                                        totalCredits: cumulative.totalCredits,
                                        earnedCredits: cumulative.earnedCredits,
                                        passedCount: cumulative.passedCount,
                                        failedCount: cumulative.failedCount,
                                        formattedGpa: cumulative.formattedCgpa,
                                        formattedCgpa: cumulative.formattedCgpa,
                                        standing: cumulative.standing,
                                        scopeLabel: 'All Recorded Semesters (Cumulative)',
                                      });
                                      setPrintCenterNotice(`Downloaded Official Academic Transcript PDF: ${file}`);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Transcript PDF</span>
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* 5. Official Payment Receipts Table */}
                            <div className="no-print rounded-xl border border-slate-200 bg-white p-6">
                              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                                <div>
                                  <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                                    <Receipt className="h-4 w-4 text-emerald-700" />
                                    <span>5. Official Bursary Fee Payment Receipts ({stuPayments.length})</span>
                                  </h3>
                                  <p className="mt-0.5 text-xs text-slate-500">
                                    Download formatted PDF bursary receipts for any fee payment registered on your account.
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setDashTab('payments')}
                                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                                >
                                  Register New Payment
                                </button>
                              </div>

                              {stuPayments.length === 0 ? (
                                <p className="mt-4 text-xs text-slate-500">
                                  No fee payment receipts available yet. Register a payment in Payment & Bank Accounts first.
                                </p>
                              ) : (
                                <div className="mt-3 divide-y divide-slate-100 text-xs">
                                  {stuPayments.map((pay) => (
                                    <div
                                      key={pay.id}
                                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                                    >
                                      <div>
                                        <div className="font-semibold text-slate-900">{pay.feeTitle}</div>
                                        <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                                          Ref: {pay.referenceCode} · {pay.paymentMethod} · {pay.paidAt}
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-3">
                                        <span className="font-mono font-semibold text-slate-950 tabular-nums">
                                          ₦{pay.amountNaira.toLocaleString()}
                                        </span>
                                        <span
                                          className={`font-semibold ${
                                            pay.status === 'Verified'
                                              ? 'text-emerald-700'
                                              : pay.status === 'Pending Verification'
                                              ? 'text-amber-700'
                                              : 'text-red-700'
                                          }`}
                                        >
                                          {pay.status}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const file = downloadPaymentReceiptPdf({
                                              student: loggedInStudent,
                                              payment: pay,
                                              siteSettings,
                                            });
                                            setPrintCenterNotice(`Downloaded Bursary Receipt PDF: ${file}`);
                                          }}
                                          className="inline-flex items-center gap-1 rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                                        >
                                          <Download className="h-3 w-3" />
                                          <span>Receipt PDF</span>
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Live Printable Sheet Preview (Exam Admit Card / Biodata Clearance) */}
                            <div className="space-y-3">
                              <div className="no-print flex flex-wrap items-center justify-between gap-3">
                                <div className="text-xs font-semibold text-slate-700">
                                  Live Browser Print Preview
                                </div>
                                <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
                                  <button
                                    type="button"
                                    onClick={() => setActivePrintableForm('id-card')}
                                    className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                                      activePrintableForm === 'id-card'
                                        ? 'bg-white text-slate-950 shadow-xs'
                                        : 'text-slate-600'
                                    }`}
                                  >
                                    Student ID Card
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setActivePrintableForm('exam-card')}
                                    className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                                      activePrintableForm === 'exam-card'
                                        ? 'bg-white text-slate-950 shadow-xs'
                                        : 'text-slate-600'
                                    }`}
                                  >
                                    Exam Admit Card
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setActivePrintableForm('biodata')}
                                    className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                                      activePrintableForm === 'biodata'
                                        ? 'bg-white text-slate-950 shadow-xs'
                                        : 'text-slate-600'
                                    }`}
                                  >
                                    Biodata Clearance Form
                                  </button>
                                </div>
                              </div>

                              <article
                                className={`${
                                  activePrintableForm === 'id-card' && !isIdCardPaid
                                    ? ''
                                    : 'print-only-sheet'
                                } rounded-xl border border-slate-200 bg-white p-8`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-950 pb-5">
                                  <div>
                                    <div className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                                      {siteSettings.universityName}
                                    </div>
                                    <h3 className="mt-1 font-display text-xl font-semibold text-slate-950">
                                      {activePrintableForm === 'id-card'
                                        ? 'Official Printable Student Identity Card'
                                        : activePrintableForm === 'exam-card'
                                        ? 'Official Examination Hall Admit & Clearance Card'
                                        : 'Official Student Biodata & Departmental Clearance Form'}
                                    </h3>
                                    <p className="mt-0.5 text-xs text-slate-600">
                                      {siteSettings.departmentName} · {siteSettings.currentSession} ({siteSettings.currentSemester})
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    {loggedInStudent.passportPhoto && (
                                      <img
                                        src={loggedInStudent.passportPhoto}
                                        alt={loggedInStudent.fullName}
                                        className="h-20 w-16 rounded-lg border border-slate-300 object-cover"
                                      />
                                    )}
                                    {activePrintableForm === 'id-card' && studentQrDataUrl && (
                                      <img
                                        src={studentQrDataUrl}
                                        alt={`QR verification code for ${loggedInStudent.fullName}`}
                                        className="h-20 w-20 rounded-lg border border-slate-300 bg-white p-1"
                                      />
                                    )}
                                  </div>
                                </div>

                                <div className="mt-5 grid grid-cols-2 gap-4 border-b border-slate-200 pb-5 text-xs sm:grid-cols-4">
                                  <div>
                                    <div className="text-slate-500">Student Name</div>
                                    <div className="mt-0.5 font-semibold text-slate-950">{loggedInStudent.fullName}</div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500">Matriculation No</div>
                                    <div className="mt-0.5 font-mono font-semibold text-emerald-800">
                                      {loggedInStudent.matricNo}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500">Level / Class</div>
                                    <div className="mt-0.5 font-semibold text-slate-900">
                                      {stuClass?.className ?? 'Computer Science'}
                                    </div>
                                  </div>
                                  <div>
                                    <div className="text-slate-500">Clearance Status</div>
                                    <div className="mt-0.5 font-semibold text-blue-700">
                                      {isTuitionCleared ? 'Cleared' : 'Pending Tuition Check'}
                                    </div>
                                  </div>
                                </div>

                                {activePrintableForm === 'id-card' ? (
                                  <div className="mt-5 space-y-4 text-xs">
                                    {!isIdCardPaid && (
                                      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-950">
                                        <span className="flex items-center gap-2 font-medium">
                                          <Lock className="h-4 w-4 shrink-0 text-amber-700" />
                                          <span>
                                            ID Card Fee (₦{idCardFee.amountNaira.toLocaleString()}) must be paid and verified before printing your official ID card.
                                          </span>
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => setDashTab('id-card')}
                                          className="rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                                        >
                                          Pay ID Card Fee
                                        </button>
                                      </div>
                                    )}
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                                        <div className="font-semibold text-slate-900">Card Holder Identity</div>
                                        <div>
                                          <span className="text-slate-500">Full Name:</span>{' '}
                                          <strong className="text-slate-950">{loggedInStudent.fullName}</strong>
                                        </div>
                                        <div>
                                          <span className="text-slate-500">Matriculation No:</span>{' '}
                                          <strong className="font-mono text-emerald-800">{loggedInStudent.matricNo}</strong>
                                        </div>
                                        <div>
                                          <span className="text-slate-500">ID Card Fee Clearance:</span>{' '}
                                          <strong className={isIdCardPaid ? 'text-emerald-700' : 'text-amber-700'}>
                                            {isIdCardPaid ? 'Paid & Print Cleared' : `Payment Required (₦${idCardFee.amountNaira.toLocaleString()})`}
                                          </strong>
                                        </div>
                                      </div>
                                      <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                                        <div className="space-y-1">
                                          <div className="font-semibold text-slate-900">Profile Verification QR</div>
                                          <div className="text-[11px] text-slate-600">
                                            Encodes student name, matric number, level, department, session, and email.
                                          </div>
                                          <div className="font-mono text-[11px] text-blue-700">
                                            Serial: {loggedInStudent.id.toUpperCase()}
                                          </div>
                                        </div>
                                        {studentQrDataUrl && (
                                          <img
                                            src={studentQrDataUrl}
                                            alt={`QR code for ${loggedInStudent.matricNo}`}
                                            className="h-20 w-20 shrink-0 rounded border border-slate-300 bg-white p-1"
                                          />
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                ) : activePrintableForm === 'exam-card' ? (
                                  <div className="mt-5 overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                      <thead>
                                        <tr className="border-b border-slate-300 bg-slate-50 text-slate-700">
                                          <th className="px-3 py-2">S/N</th>
                                          <th className="px-3 py-2">Code</th>
                                          <th className="px-3 py-2">Course Title</th>
                                          <th className="px-3 py-2 text-right">Units</th>
                                          <th className="px-3 py-2 text-right">Invigilator Sign</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-200">
                                        {activeCoursesForForms.map((c, idx) => (
                                          <tr key={c.id}>
                                            <td className="px-3 py-2 font-mono text-slate-500">{idx + 1}</td>
                                            <td className="px-3 py-2 font-mono font-semibold text-slate-900">{c.subjectCode}</td>
                                            <td className="px-3 py-2 text-slate-800">{c.subjectName}</td>
                                            <td className="px-3 py-2 text-right font-mono">{c.creditUnits}</td>
                                            <td className="px-3 py-2 text-right font-mono text-slate-400">____________</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                ) : (
                                  <div className="mt-5 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                                    <div className="rounded-lg border border-slate-200 p-3">
                                      <span className="text-slate-500">Student Email:</span>{' '}
                                      <strong className="font-mono text-slate-900">{loggedInStudent.email}</strong>
                                    </div>
                                    <div className="rounded-lg border border-slate-200 p-3">
                                      <span className="text-slate-500">Gender & DOB:</span>{' '}
                                      <strong className="text-slate-900">
                                        {loggedInStudent.gender} · {loggedInStudent.dob}
                                      </strong>
                                    </div>
                                    <div className="rounded-lg border border-slate-200 p-3">
                                      <span className="text-slate-500">Parent / Guardian:</span>{' '}
                                      <strong className="text-slate-900">
                                        {loggedInStudent.parentName} ({loggedInStudent.parentEmail})
                                      </strong>
                                    </div>
                                    <div className="rounded-lg border border-slate-200 p-3">
                                      <span className="text-slate-500">Cumulative CGPA & Verified Fees:</span>{' '}
                                      <strong className="font-mono text-emerald-800">
                                        {cumulative.formattedCgpa} / 5.00 · ₦{verifiedPaid.toLocaleString()}
                                      </strong>
                                    </div>
                                  </div>
                                )}

                                <div className="mt-10 grid grid-cols-3 gap-6 border-t border-slate-200 pt-6 text-xs text-slate-600">
                                  <div>
                                    <div className="border-b border-slate-400 pb-4" />
                                    <div className="mt-1 font-semibold text-slate-800">Student Signature</div>
                                  </div>
                                  <div>
                                    <div className="border-b border-slate-400 pb-4" />
                                    <div className="mt-1 font-semibold text-slate-800">Level Adviser / Exam Officer</div>
                                  </div>
                                  <div>
                                    <div className="border-b border-slate-400 pb-4" />
                                    <div className="mt-1 font-semibold text-slate-800">Head of Department (HOD)</div>
                                  </div>
                                </div>
                              </article>
                            </div>
                          </div>
                        );
                      })()}

                      {/* ACADEMIC CALENDAR TAB */}
                      {dashTab === 'calendar' && (
                        <AcademicCalendarView
                          events={calendarEvents}
                          universityName={siteSettings.universityName}
                          session={siteSettings.currentSession}
                          semester={siteSettings.currentSemester}
                        />
                      )}

                      {/* PAYMENT REGISTRATION & MULTIPLE BANK ACCOUNTS TAB */}
                      {dashTab === 'payments' && (
                        <div className="space-y-6">
                          {/* Designated University Bank Accounts Directory */}
                          <div className="no-print rounded-xl border border-slate-200 bg-white p-6">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
                              <div>
                                <h2 className="flex items-center gap-2 font-sans text-base font-semibold text-slate-900">
                                  <Building2 className="h-4 w-4 text-emerald-800" />
                                  <span>University Designated Bank Accounts ({activeBanks.length})</span>
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  Transfer or deposit fees into any authorized {siteSettings.universityName} account below, then submit your payment reference.
                                </p>
                              </div>
                            </div>
                            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              {activeBanks.map((bank) => (
                                <div
                                  key={bank.id}
                                  className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-4"
                                >
                                  <div>
                                    <div className="text-xs font-semibold text-emerald-800">{bank.bankName}</div>
                                    <div className="mt-1 flex items-center justify-between gap-2">
                                      <span className="font-mono text-base font-bold text-slate-950 tabular-nums">
                                        {bank.accountNumber}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyAccount(bank)}
                                        className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                                      >
                                        {copiedBankId === bank.id ? (
                                          <>
                                            <Check className="h-3 w-3 text-emerald-700" />
                                            <span>Copied</span>
                                          </>
                                        ) : (
                                          <>
                                            <Copy className="h-3 w-3" />
                                            <span>Copy</span>
                                          </>
                                        )}
                                      </button>
                                    </div>
                                    <div className="mt-1.5 text-xs font-medium text-slate-800">
                                      {bank.accountName}
                                    </div>
                                  </div>
                                  <div className="mt-2 border-t border-slate-200 pt-2 text-[11px] text-slate-500">
                                    {bank.purpose} · {bank.branch}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-12">
                            {/* Payment Registration Form */}
                            <form
                              onSubmit={handlePaymentSubmit}
                              className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
                            >
                              <h2 className="font-sans text-base font-semibold text-slate-900">
                                Register Fee Payment
                              </h2>
                              <p className="mt-1 text-xs text-slate-500">
                                Select a fee item and payment channel. Bank Transfer & Teller payments are verified by Abdurrahman Adamu (Owner Portal).
                              </p>

                              <div className="mt-4 space-y-3.5">
                                <div>
                                  <label className="block text-xs font-medium text-slate-700">
                                    Fee Category
                                  </label>
                                  <select
                                    value={selectedFeeId}
                                    onChange={(e) => setSelectedFeeId(e.target.value)}
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                  >
                                    {feeSchedules.map((f) => (
                                      <option key={f.id} value={f.id}>
                                        {f.title} — ₦{f.amountNaira.toLocaleString()}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                      Academic Session
                                    </label>
                                    <input
                                      type="text"
                                      value={paymentSession}
                                      onChange={(e) => setPaymentSession(e.target.value)}
                                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                                      required
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                      Semester
                                    </label>
                                    <select
                                      value={paymentSemester}
                                      onChange={(e) => setPaymentSemester(e.target.value)}
                                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    >
                                      <option>First Semester</option>
                                      <option>Second Semester</option>
                                    </select>
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-xs font-medium text-slate-700">
                                    Payment Method
                                  </label>
                                  <select
                                    value={paymentMethod}
                                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                  >
                                    <option value="Bank Transfer">Bank Transfer</option>
                                    <option value="University Bursary Teller">University Bursary Teller</option>
                                    <option value="Remita RRR">Remita RRR</option>
                                    <option value="Debit Card">Debit Card</option>
                                  </select>
                                </div>

                                {(paymentMethod === 'Bank Transfer' ||
                                  paymentMethod === 'University Bursary Teller') && (
                                  <div>
                                    <label className="block text-xs font-medium text-slate-700">
                                      Bank Account Paid Into
                                    </label>
                                    <select
                                      value={selectedBankId}
                                      onChange={(e) => setSelectedBankId(e.target.value)}
                                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    >
                                      {activeBanks.map((bank) => (
                                        <option key={bank.id} value={bank.id}>
                                          {bank.bankName} — {bank.accountNumber}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                )}

                                <div>
                                  <label className="block text-xs font-medium text-slate-700">
                                    {paymentMethod === 'Remita RRR'
                                      ? 'Remita RRR Number (Optional)'
                                      : 'Transaction / Teller Reference (Optional)'}
                                  </label>
                                  <input
                                    type="text"
                                    value={customRef}
                                    onChange={(e) => setCustomRef(e.target.value)}
                                    placeholder={
                                      paymentMethod === 'Remita RRR'
                                        ? 'Optional — leave blank to auto-generate RRR'
                                        : 'Leave blank to auto-generate reference'
                                    }
                                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                                  />
                                </div>

                                {paymentSuccess && (
                                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                                    Payment registered (<span className="font-mono font-semibold">{paymentSuccess.referenceCode}</span>) — Status: <strong>{paymentSuccess.status}</strong>.
                                  </div>
                                )}

                                <button
                                  type="submit"
                                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
                                >
                                  <CreditCard className="h-4 w-4" />
                                  <span>Submit Payment Registration</span>
                                </button>
                              </div>
                            </form>

                            {/* Previous Payments History Table */}
                            {(() => {
                              const pendingTotal = stuPayments
                                .filter((p) => p.status === 'Pending Verification')
                                .reduce((sum, p) => sum + p.amountNaira, 0);
                              const q = paymentSearchQuery.trim().toLowerCase();
                              const filteredStudentPayments = stuPayments.filter((p) => {
                                const matchesStatus =
                                  paymentStatusFilter === 'All' || p.status === paymentStatusFilter;
                                const matchesQuery =
                                  !q ||
                                  p.feeTitle.toLowerCase().includes(q) ||
                                  p.referenceCode.toLowerCase().includes(q) ||
                                  p.paymentMethod.toLowerCase().includes(q) ||
                                  p.paidAt.toLowerCase().includes(q);
                                return matchesStatus && matchesQuery;
                              });

                              return (
                                <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 space-y-4">
                                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                                    <div>
                                      <h2 className="font-sans text-base font-semibold text-slate-900">
                                        Previous Payments & Official Receipts ({stuPayments.length})
                                      </h2>
                                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                                        <span>
                                          Verified Total:{' '}
                                          <strong className="font-mono text-emerald-800 tabular-nums">
                                            ₦{verifiedPaid.toLocaleString()}
                                          </strong>
                                        </span>
                                        <span>
                                          Pending Total:{' '}
                                          <strong className="font-mono text-amber-700 tabular-nums">
                                            ₦{pendingTotal.toLocaleString()}
                                          </strong>
                                        </span>
                                      </div>
                                    </div>

                                    <div className="relative w-full sm:w-52">
                                      <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                                      <input
                                        type="search"
                                        value={paymentSearchQuery}
                                        onChange={(e) => setPaymentSearchQuery(e.target.value)}
                                        placeholder="Search fee, ref, or date..."
                                        className="w-full rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
                                      />
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
                                    {(['All', 'Verified', 'Pending Verification', 'Rejected'] as const).map(
                                      (statusOpt) => (
                                        <button
                                          key={statusOpt}
                                          type="button"
                                          onClick={() => setPaymentStatusFilter(statusOpt)}
                                          className={`rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                                            paymentStatusFilter === statusOpt
                                              ? 'bg-white text-slate-950 shadow-xs'
                                              : 'text-slate-600 hover:text-slate-950'
                                          }`}
                                        >
                                          {statusOpt === 'Pending Verification' ? 'Pending' : statusOpt}
                                        </button>
                                      )
                                    )}
                                  </div>

                                  {stuPayments.length === 0 ? (
                                    <p className="py-4 text-xs text-slate-500">
                                      No payments submitted yet. Use the form on the left to register your first payment.
                                    </p>
                                  ) : filteredStudentPayments.length === 0 ? (
                                    <p className="py-4 text-xs text-slate-500">
                                      No previous payments match your current filter or search query.
                                    </p>
                                  ) : (
                                    <div className="overflow-x-auto">
                                      <table className="w-full text-left text-xs">
                                        <thead>
                                          <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                                            <th className="px-3 py-2.5 font-medium">Reference</th>
                                            <th className="px-3 py-2.5 font-medium">Fee Item</th>
                                            <th className="px-3 py-2.5 font-medium">Method</th>
                                            <th className="px-3 py-2.5 font-medium">Payment Date</th>
                                            <th className="px-3 py-2.5 text-right font-medium">Amount</th>
                                            <th className="px-3 py-2.5 font-medium">Status</th>
                                            <th className="px-3 py-2.5 text-right font-medium">Receipt</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                          {filteredStudentPayments.map((p) => (
                                            <tr key={p.id} className="hover:bg-slate-50">
                                              <td className="px-3 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                                                {p.referenceCode}
                                              </td>
                                              <td className="px-3 py-3 text-slate-800">
                                                <div className="font-medium text-slate-900">{p.feeTitle}</div>
                                                <div className="text-[11px] text-slate-500">
                                                  {p.session} · {p.semester}
                                                </div>
                                                {p.bankDetails && (
                                                  <div className="font-mono text-[11px] text-emerald-800">
                                                    {p.bankDetails}
                                                  </div>
                                                )}
                                              </td>
                                              <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                                                {p.paymentMethod}
                                              </td>
                                              <td className="px-3 py-3 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                                                {p.paidAt}
                                              </td>
                                              <td className="px-3 py-3 text-right font-mono font-semibold text-slate-950 tabular-nums whitespace-nowrap">
                                                ₦{p.amountNaira.toLocaleString()}
                                              </td>
                                              <td className="px-3 py-3 whitespace-nowrap">
                                                {p.status === 'Verified' && (
                                                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                                    <span>Verified</span>
                                                  </span>
                                                )}
                                                {p.status === 'Pending Verification' && (
                                                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                                                    <Clock className="h-3.5 w-3.5" />
                                                    <span>Pending</span>
                                                  </span>
                                                )}
                                                {p.status === 'Rejected' && (
                                                  <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                                                    <XCircle className="h-3.5 w-3.5" />
                                                    <span>Rejected</span>
                                                  </span>
                                                )}
                                              </td>
                                              <td className="px-3 py-3 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-2">
                                                  <button
                                                    type="button"
                                                    onClick={() => setReceiptModalPayment(p)}
                                                    className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                                                  >
                                                    <Receipt className="h-3.5 w-3.5" />
                                                    <span>View</span>
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      downloadPaymentReceiptPdf({
                                                        student: loggedInStudent,
                                                        payment: p,
                                                        siteSettings,
                                                      })
                                                    }
                                                    className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline"
                                                  >
                                                    <Download className="h-3.5 w-3.5" />
                                                    <span>PDF</span>
                                                  </button>
                                                </div>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>

                          {/* Printable Official Payment Receipt */}
                          {receiptModalPayment && (
                            <div className="print-only-sheet rounded-xl border-2 border-slate-900 bg-white p-8">
                              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                                <div>
                                  <div className="text-xs font-semibold text-emerald-800">
                                    {siteSettings.universityName.toUpperCase()} BURSARY
                                  </div>
                                  <h3 className="font-display text-xl font-semibold text-slate-950">
                                    Official Payment Registration Receipt
                                  </h3>
                                </div>
                                <div className="no-print flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                                  >
                                    <Printer className="h-3.5 w-3.5" />
                                    <span>Print Receipt PDF</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setReceiptModalPayment(null)}
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
                                  >
                                    Close
                                  </button>
                                </div>
                              </div>
                              <div className="mt-4 grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
                                <div>
                                  <div className="text-slate-500">Student Name</div>
                                  <div className="mt-0.5 font-semibold text-slate-900">{receiptModalPayment.studentName}</div>
                                </div>
                                <div>
                                  <div className="text-slate-500">Matriculation No</div>
                                  <div className="mt-0.5 font-mono font-semibold text-slate-900">{receiptModalPayment.matricNo}</div>
                                </div>
                                <div>
                                  <div className="text-slate-500">Reference Code</div>
                                  <div className="mt-0.5 font-mono font-semibold text-emerald-800">{receiptModalPayment.referenceCode}</div>
                                </div>
                                <div>
                                  <div className="text-slate-500">Fee Paid</div>
                                  <div className="mt-0.5 font-semibold text-slate-900">{receiptModalPayment.feeTitle}</div>
                                </div>
                                <div>
                                  <div className="text-slate-500">Amount Paid</div>
                                  <div className="mt-0.5 font-mono text-base font-semibold text-slate-950 tabular-nums">
                                    ₦{receiptModalPayment.amountNaira.toLocaleString()}
                                  </div>
                                </div>
                                <div>
                                  <div className="text-slate-500">Status</div>
                                  <div className="mt-0.5 font-semibold text-slate-900">{receiptModalPayment.status}</div>
                                </div>
                                {receiptModalPayment.bankDetails && (
                                  <div className="col-span-2 sm:col-span-3">
                                    <div className="text-slate-500">Designated Bank Account</div>
                                    <div className="mt-0.5 font-mono font-semibold text-slate-900">
                                      {receiptModalPayment.bankDetails}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* MY EXAM RESULTS & CGPA CALCULATOR TAB */}
                      {dashTab === 'results' && (
                        <div className="space-y-6">
                          {/* Cumulative GPA (CGPA) Overview & Semester Breakdown */}
                          <div className="no-print rounded-xl border border-slate-200 bg-white p-6 space-y-5">
                            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                              <div>
                                <div className="text-xs font-medium text-emerald-800">
                                  Cumulative Academic Performance
                                </div>
                                <h2 className="mt-1 font-sans text-lg font-semibold text-slate-950">
                                  Cumulative Grade Point Average (CGPA)
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  Calculated from all recorded course results ({cumulative.totalCourses} courses ·{' '}
                                  <span className="font-mono">
                                    {cumulative.totalQualityPoints.toFixed(1)} ÷ {cumulative.totalCredits} ={' '}
                                    {cumulative.formattedCgpa}
                                  </span>
                                  ).
                                </p>
                              </div>

                              <div className="flex items-center gap-3">
                                <label
                                  htmlFor="dash-semester-filter"
                                  className="text-xs font-medium text-slate-600"
                                >
                                  Result View:
                                </label>
                                <select
                                  id="dash-semester-filter"
                                  value={dashResultClassFilter}
                                  onChange={(e) => setDashResultClassFilter(e.target.value)}
                                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900"
                                >
                                  <option value="all">All Recorded Semesters (Cumulative)</option>
                                  {cumulative.semesterBreakdowns.map((sem) => (
                                    <option key={sem.classId} value={sem.classId}>
                                      {sem.label} ({sem.session})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                              <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4">
                                <div className="text-[11px] font-medium text-emerald-900">
                                  Cumulative CGPA
                                </div>
                                <div className="mt-1 font-mono text-2xl font-bold text-emerald-800 tabular-nums">
                                  {cumulative.formattedCgpa}
                                  <span className="ml-1 text-xs font-normal text-emerald-700">/ 5.00</span>
                                </div>
                              </div>
                              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                                <div className="text-[11px] text-slate-500">Academic Standing</div>
                                <div className="mt-1 text-sm font-semibold text-slate-950">
                                  {cumulative.totalCourses > 0 ? cumulative.standing : 'No Results'}
                                </div>
                              </div>
                              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                                <div className="text-[11px] text-slate-500">Total Quality Points</div>
                                <div className="mt-1 font-mono text-xl font-semibold text-slate-950 tabular-nums">
                                  {cumulative.totalQualityPoints.toFixed(1)}
                                </div>
                              </div>
                              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                                <div className="text-[11px] text-slate-500">Units (Earned / Attempted)</div>
                                <div className="mt-1 font-mono text-xl font-semibold text-slate-950 tabular-nums">
                                  {cumulative.earnedCredits} / {cumulative.totalCredits}
                                </div>
                              </div>
                              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 col-span-2 sm:col-span-1">
                                <div className="text-[11px] text-slate-500">Passed / Carryover</div>
                                <div className="mt-1 font-mono text-xl font-semibold text-slate-950 tabular-nums">
                                  {cumulative.passedCount} / {cumulative.failedCount}
                                </div>
                              </div>
                            </div>

                            {cumulative.semesterBreakdowns.length > 0 && (
                              <div className="overflow-x-auto pt-1">
                                <table className="w-full text-left text-xs">
                                  <thead>
                                    <tr className="border-b border-slate-200 text-slate-500">
                                      <th className="py-2 font-medium">Class / Semester</th>
                                      <th className="py-2 font-medium">Session</th>
                                      <th className="py-2 text-right font-medium">Courses</th>
                                      <th className="py-2 text-right font-medium">Credit Units</th>
                                      <th className="py-2 text-right font-medium">Quality Points</th>
                                      <th className="py-2 text-right font-medium">Semester GPA</th>
                                      <th className="py-2 text-right font-medium">Standing</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {cumulative.semesterBreakdowns.map((sem) => (
                                      <tr key={sem.classId} className="hover:bg-slate-50">
                                        <td className="py-2.5 font-medium text-slate-900">{sem.label}</td>
                                        <td className="py-2.5 font-mono text-slate-600 tabular-nums">
                                          {sem.session}
                                        </td>
                                        <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                                          {sem.coursesCount}
                                        </td>
                                        <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                                          {sem.totalCredits}
                                        </td>
                                        <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                                          {sem.totalQualityPoints.toFixed(1)}
                                        </td>
                                        <td className="py-2.5 text-right font-mono font-semibold text-emerald-800 tabular-nums">
                                          {sem.formattedGpa}
                                        </td>
                                        <td className="py-2.5 text-right text-slate-700">{sem.standing}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>

                          {/* Graphical Semester-by-Semester GPA Trend Analysis */}
                          <GpaTrendChart
                            studentName={loggedInStudent.fullName}
                            semesters={cumulative.semesterBreakdowns}
                            cumulativeCgpa={cumulative.formattedCgpa}
                          />

                          {renderResultSheet(loggedInStudent, dashResultClassFilter)}
                        </div>
                      )}

                      {/* COURSE REGISTRATION TAB */}
                      {dashTab === 'course-reg' && (
                        <CourseRegistrationPanel
                          student={loggedInStudent}
                          studentClass={stuClass}
                          subjects={subjects}
                          results={results}
                          payments={payments}
                          courseRegistrations={courseRegistrations}
                          siteSettings={siteSettings}
                          onSaveCourseRegistration={onSaveCourseRegistration}
                        />
                      )}

                      {/* STUDY MATERIALS & LECTURE SLIDES TAB */}
                      {dashTab === 'materials' && (() => {
                        const studentRegIds = new Set<string>(
                          assignedSubjects.map((sub) => sub.id)
                        );
                        courseRegistrations
                          .filter((r) => r.studentId === loggedInStudent.id)
                          .forEach((r) =>
                            r.subjectIds.forEach((subId) => studentRegIds.add(subId))
                          );
                        const registeredCoursesForMaterials = subjects.filter((s) =>
                          studentRegIds.has(s.id)
                        );

                        return (
                          <StudyMaterialsPanel
                            student={loggedInStudent}
                            registeredCourses={registeredCoursesForMaterials}
                            siteSettings={siteSettings}
                          />
                        );
                      })()}

                      {/* CAMPUS GALLERY TAB */}
                      {dashTab === 'campus-gallery' && <CampusGalleryPanel />}

                      {/* PROFILE & COURSES TAB */}
                      {dashTab === 'courses' && (
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 space-y-4">
                            <h2 className="font-sans text-base font-semibold text-slate-900">
                              Student Biodata
                            </h2>
                            <dl className="space-y-3 text-xs">
                              <div className="flex justify-between border-b border-slate-100 pb-2">
                                <dt className="text-slate-500">Full Name</dt>
                                <dd className="font-semibold text-slate-900">{loggedInStudent.fullName}</dd>
                              </div>
                              <div className="flex justify-between border-b border-slate-100 pb-2">
                                <dt className="text-slate-500">Matriculation No</dt>
                                <dd className="font-mono font-semibold text-slate-900">{loggedInStudent.matricNo}</dd>
                              </div>
                              <div className="flex justify-between border-b border-slate-100 pb-2">
                                <dt className="text-slate-500">Email</dt>
                                <dd className="font-mono text-slate-700">{loggedInStudent.email}</dd>
                              </div>
                              <div className="flex justify-between border-b border-slate-100 pb-2">
                                <dt className="text-slate-500">Class / Section</dt>
                                <dd className="text-slate-900">{stuClass ? formatClassLabel(stuClass) : '—'}</dd>
                              </div>
                              <div className="flex justify-between border-b border-slate-100 pb-2">
                                <dt className="text-slate-500">Parent / Guardian</dt>
                                <dd className="text-slate-900">{loggedInStudent.parentName}</dd>
                              </div>
                                <div className="flex justify-between">
                                  <dt className="text-slate-500">Registration Date</dt>
                                  <dd className="font-mono text-slate-600">{loggedInStudent.regDate}</dd>
                                </div>
                              </dl>

                              <div className="border-t border-slate-200 pt-4">
                                <div className="text-xs font-semibold text-slate-900">
                                  Uploaded Registration Documents
                                </div>
                                <div className="mt-2.5 space-y-2">
                                  {STUDENT_DOCUMENT_SPECS.map((spec) => {
                                    const docItem = loggedInStudent.documents?.[spec.docType];
                                    const safe = isSafeDocumentUrl(docItem?.downloadUrl);
                                    return (
                                      <div
                                        key={spec.docType}
                                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px]"
                                      >
                                        <div className="flex min-w-0 items-center gap-2">
                                          <FileCheck2
                                            className={`h-3.5 w-3.5 shrink-0 ${
                                              docItem ? 'text-emerald-600' : 'text-slate-400'
                                            }`}
                                          />
                                          <div className="min-w-0">
                                            <div className="font-semibold text-slate-800">
                                              {spec.shortLabel}
                                            </div>
                                            <div className="truncate font-mono text-[10px] text-slate-500">
                                              {docItem
                                                ? `${docItem.fileName} (${docItem.sizeLabel})`
                                                : 'Not uploaded yet'}
                                            </div>
                                          </div>
                                        </div>
                                        {docItem && safe && (
                                          <a
                                            href={docItem.downloadUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex shrink-0 items-center gap-1 font-semibold text-blue-700 hover:underline"
                                          >
                                            <ExternalLink className="h-3 w-3" />
                                            <span>Open</span>
                                          </a>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>

                          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <h2 className="font-sans text-base font-semibold text-slate-900">
                                Assigned Departmental Courses ({assignedSubjects.length})
                              </h2>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setDashTab('materials')}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                                >
                                  <FolderDown className="h-3.5 w-3.5" />
                                  <span>Study Materials (PDF)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDashTab('course-reg')}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
                                >
                                  <ClipboardCheck className="h-3.5 w-3.5" />
                                  <span>Register Upcoming Semester</span>
                                </button>
                              </div>
                            </div>
                            <div className="mt-4 overflow-x-auto">
                              <table className="w-full text-left text-xs">
                                <thead>
                                  <tr className="border-b border-slate-200 text-slate-500">
                                    <th className="py-2 font-medium">Code</th>
                                    <th className="py-2 font-medium">Course Title</th>
                                    <th className="py-2 text-right font-medium">Credit Units</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {assignedSubjects.map((sub) => (
                                    <tr key={sub.id}>
                                      <td className="py-2.5 font-mono font-semibold text-slate-900">{sub.subjectCode}</td>
                                      <td className="py-2.5 text-slate-700">{sub.subjectName}</td>
                                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">{sub.creditUnits}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
        </>
      )}
    </div>
  );
}
