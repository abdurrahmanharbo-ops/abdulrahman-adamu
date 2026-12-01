import {
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { INITIAL_STAFF_ACCOUNTS } from '../data/initialData';
import {
  AppView,
  formatClassLabel,
  StaffUser,
  Student,
  StudentClass,
  StudentDocumentRecord,
  StudentDocumentsMap,
  StudentDocumentType,
} from '../types/srms';
import { STUDENT_DOCUMENT_SPECS } from '../utils/firebaseStorageUpload';
import { CampusGalleryGrid, JSUMAHS_CAMPUS_PHOTOS } from './CampusGalleryGrid';
import { StudentDocumentUploadGrid } from './StudentDocumentUploadGrid';

type LoginRoleTab = 'student' | 'staff' | 'owner';

interface PasswordStrengthResult {
  score: number;
  label: 'Empty' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  barColor: string;
  textColor: string;
  isAcceptable: boolean;
  checks: {
    minLength: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
    special: boolean;
  };
}

function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  if (!password) {
    return {
      score: 0,
      label: 'Empty',
      barColor: 'bg-slate-200',
      textColor: 'text-slate-500',
      isAcceptable: false,
      checks,
    };
  }

  const charTypesCount = [
    checks.uppercase,
    checks.lowercase,
    checks.number,
    checks.special,
  ].filter(Boolean).length;

  const score = (checks.minLength ? 1 : 0) + charTypesCount;
  const isAcceptable = checks.minLength && charTypesCount >= 3;

  if (score <= 2 || !checks.minLength) {
    return {
      score: Math.max(1, Math.min(2, score)),
      label: 'Weak',
      barColor: 'bg-red-600',
      textColor: 'text-red-700',
      isAcceptable,
      checks,
    };
  }
  if (score === 3) {
    return {
      score: 3,
      label: 'Fair',
      barColor: 'bg-amber-500',
      textColor: 'text-amber-700',
      isAcceptable,
      checks,
    };
  }
  if (score === 4) {
    return {
      score: 4,
      label: 'Good',
      barColor: 'bg-blue-600',
      textColor: 'text-blue-700',
      isAcceptable,
      checks,
    };
  }
  return {
    score: 5,
    label: 'Strong',
    barColor: 'bg-emerald-600',
    textColor: 'text-emerald-700',
    isAcceptable,
    checks,
  };
}

interface LoginHubProps {
  classes: StudentClass[];
  allowStudentSelfRegistration: boolean;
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
  onSignInStaff: (staff: StaffUser) => void;
  onSignInOwner: (
    fullName: string,
    email: string,
    passcode: string
  ) => { ok: true } | { ok: false; error: string };
  onNavigate: (view: AppView) => void;
}

export function LoginHub({
  classes,
  allowStudentSelfRegistration,
  onRegisterStudent,
  onSignInStudent,
  onResetStudentPassword,
  onSignInStaff,
  onSignInOwner,
  onNavigate,
}: LoginHubProps) {
  const [roleTab, setRoleTab] = useState<LoginRoleTab>('student');
  const [studentView, setStudentView] = useState<'signin' | 'register' | 'forgot'>('signin');

  // Student Sign In & Forgot State (blank — no pre-filled accounts)
  const [studentIdInput, setStudentIdInput] = useState('');
  const [studentPass, setStudentPass] = useState('');
  const [studentError, setStudentError] = useState<string | null>(null);
  const [forgotMatric, setForgotMatric] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotChannel, setForgotChannel] = useState<'code' | 'email'>('code');
  const [forgotStep, setForgotStep] = useState<'request' | 'verify'>('request');
  const [forgotRequestStatus, setForgotRequestStatus] = useState<
    'idle' | 'sending' | 'sent' | 'error'
  >('idle');
  const [issuedResetCode, setIssuedResetCode] = useState<string>('');
  const [enteredResetCode, setEnteredResetCode] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [forgotMsg, setForgotMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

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
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regPassportPhoto, setRegPassportPhoto] = useState('');
  const [regPassportSize, setRegPassportSize] = useState('');
  const [regDocuments, setRegDocuments] = useState<StudentDocumentsMap>({});
  const [regError, setRegError] = useState<string | null>(null);

  const regPasswordStrength = evaluatePasswordStrength(regPassword);

  // Staff Sign In State (blank — requires verified email & passcode)
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPass, setStaffPass] = useState('');
  const [staffError, setStaffError] = useState<string | null>(null);

  // Owner Sign In State
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPass, setOwnerPass] = useState('');
  const [ownerError, setOwnerError] = useState<string | null>(null);

  const handleStudentSignIn = (e: FormEvent) => {
    e.preventDefault();
    const res = onSignInStudent(studentIdInput, studentPass);
    if (!res.ok) {
      setStudentError(res.error);
      return;
    }
    setStudentError(null);
    onNavigate('student-portal');
  };

  // Mock password reset request handler (simulates sending verification code or reset email)
  const mockRequestPasswordReset = async (
    matricNo: string,
    email: string,
    channel: 'code' | 'email'
  ): Promise<{ ok: true; code: string; message: string } | { ok: false; error: string }> => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const cleanMatric = matricNo.trim();
    const cleanEmail = email.trim();
    if (!cleanMatric || !cleanEmail.includes('@')) {
      return {
        ok: false,
        error: 'Enter a valid Matriculation Number and registered email address.',
      };
    }
    const generatedCode = String(Math.floor(100000 + Math.random() * 900000));
    return {
      ok: true,
      code: generatedCode,
      message:
        channel === 'code'
          ? `A 6-digit verification code has been dispatched to ${cleanEmail}. (Demo Code: ${generatedCode})`
          : `A password reset email & verification code have been dispatched to ${cleanEmail}. (Demo Code: ${generatedCode})`,
    };
  };

  const handleRequestResetCode = async (e: FormEvent) => {
    e.preventDefault();
    setForgotRequestStatus('sending');
    setForgotMsg(null);
    const res = await mockRequestPasswordReset(forgotMatric, forgotEmail, forgotChannel);
    if (!res.ok) {
      setForgotRequestStatus('error');
      setForgotMsg({ type: 'err', text: res.error });
      return;
    }
    setIssuedResetCode(res.code);
    setEnteredResetCode('');
    setForgotRequestStatus('sent');
    setForgotStep('verify');
    setForgotMsg({ type: 'ok', text: res.message });
  };

  const handleStudentForgot = (e: FormEvent) => {
    e.preventDefault();
    if (enteredResetCode.trim() !== issuedResetCode) {
      setForgotMsg({
        type: 'err',
        text: 'Invalid verification code. Please check the code sent to your email and try again.',
      });
      return;
    }
    const res = onResetStudentPassword(forgotMatric, forgotEmail, forgotNewPass);
    if (!res.ok) {
      setForgotMsg({ type: 'err', text: res.error });
      return;
    }
    setForgotMsg({
      type: 'ok',
      text: `Password updated for ${res.student.fullName}. You can now sign in with your new password.`,
    });
    setStudentIdInput(res.student.matricNo);
    setStudentPass('');
    setForgotNewPass('');
  };

  const handleDocumentChange = (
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

  const handleStudentRegister = (e: FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regMatric.trim() || !regPassword) {
      setRegError('Full name, Matriculation Number, and password are required.');
      return;
    }
    if (!regPasswordStrength.isAcceptable) {
      setRegError(
        'Please choose a stronger password: minimum 8 characters with at least 3 character types (uppercase, lowercase, number, or symbol).'
      );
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
    onNavigate('student-portal');
  };

  const handleStaffSignIn = (e: FormEvent) => {
    e.preventDefault();
    const matched = INITIAL_STAFF_ACCOUNTS.find(
      (acc) => acc.email.toLowerCase() === staffEmail.trim().toLowerCase()
    );
    if (!matched || staffPass !== 'jsumahsm2026') {
      setStaffError('Invalid staff email or password. Please verify your departmental credentials.');
      return;
    }
    onSignInStaff(matched);
    setStaffError(null);
    onNavigate('staff-dashboard');
  };

  const handleOwnerSignIn = (e: FormEvent) => {
    e.preventDefault();
    const res = onSignInOwner(ownerName, ownerEmail, ownerPass);
    if (!res.ok) {
      setOwnerError(res.error);
      return;
    }
    setOwnerError(null);
    onNavigate('owner-portal');
  };

  const jumpToPortalTab = (role: LoginRoleTab, stuMode: 'signin' | 'register' = 'signin') => {
    setRoleTab(role);
    if (role === 'student') {
      setStudentView(stuMode);
    }
    const card = document.getElementById('portal-auth-card');
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="bg-slate-50">
      {/* 1. Architectural Hero & Private Portal Sign-In Split */}
      <section
        id="portal-access"
        className="border-b border-slate-800 bg-slate-950 text-white"
      >
        <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-10 lg:py-14">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            {/* Left Column: University Identity, Clear Value & Quick Role Entry */}
            <div className="flex flex-col justify-between gap-8 lg:col-span-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-emerald-400">
                  <span>Jigawa State University of Medical and Allied Health Science Majia</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-blue-400">Department of Computer Science</span>
                </div>

                <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl [text-wrap:balance] leading-[1.12]">
                  Academic Portal &amp; Result Management System
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                  Centralized university portal for verified examination results, formal academic transcripts, course registration, bursary clearance, and official digital student ID cards.
                </p>

                <div className="mt-7 grid grid-cols-1 gap-3 border-t border-slate-800 pt-6 sm:grid-cols-3">
                  <div>
                    <div className="font-mono text-xs font-semibold text-emerald-400">01. Students</div>
                    <div className="mt-1 text-xs leading-relaxed text-slate-300">
                      Check CGPA, download transcripts, register courses, and print QR-verified ID cards.
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-xs font-semibold text-blue-400">02. HOD &amp; Staff</div>
                    <div className="mt-1 text-xs leading-relaxed text-slate-300">
                      Upload CA and exam scores, manage courses, and dispatch parent transcripts.
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-xs font-semibold text-slate-200">03. Administration</div>
                    <div className="mt-1 text-xs leading-relaxed text-slate-300">
                      Verify fee payments, configure academic calendars, and oversee portal operations.
                    </div>
                  </div>
                </div>
              </div>

              {/* Campus Visual Preview & New Student Registration CTA */}
              <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
                <div className="relative aspect-[16/8] w-full overflow-hidden bg-slate-900">
                  <img
                    src={JSUMAHS_CAMPUS_PHOTOS[0].src}
                    alt="Jigawa State University of Medical and Allied Health Science Majia Main Gate"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 px-5 py-4">
                    <div>
                      <div className="text-[11px] font-medium text-emerald-300">
                        Majia Campus · Private Authenticated Access
                      </div>
                      <div className="text-xs font-semibold text-white">
                        {JSUMAHS_CAMPUS_PHOTOS[0].title}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => jumpToPortalTab('student', 'register')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>New Student Registration</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Authenticated Sign In Forms Only */}
            <div
              id="portal-auth-card"
              className="rounded-2xl border border-slate-800 bg-white p-6 text-slate-900 sm:p-8 lg:col-span-6 lg:p-9"
            >
          {/* Role Switcher */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1.5 w-fit">
            <button
              type="button"
              onClick={() => setRoleTab('student')}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                roleTab === 'student'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Student Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => setRoleTab('staff')}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                roleTab === 'staff'
                  ? 'bg-emerald-700 text-white'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>HOD & Staff Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => setRoleTab('owner')}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                roleTab === 'owner'
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Owner Login</span>
            </button>
          </div>

          {/* 1. STUDENT SIGN IN / REGISTER / FORGOT */}
          {roleTab === 'student' && (
            <div className="mt-7 space-y-6">
              {studentView === 'signin' ? (
                <form onSubmit={handleStudentSignIn} className="space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-slate-950">
                      Student Sign In
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Enter your Matriculation Number or Student Email and your private portal password.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="hub-stu-id"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Matriculation Number or Student Email
                    </label>
                    <input
                      id="hub-stu-id"
                      type="text"
                      value={studentIdInput}
                      onChange={(e) => setStudentIdInput(e.target.value)}
                      placeholder="Enter Matriculation No or Email"
                      autoComplete="username"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="hub-stu-pass"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Portal Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotMatric(studentIdInput);
                          setForgotMsg(null);
                          setForgotStep('request');
                          setForgotRequestStatus('idle');
                          setIssuedResetCode('');
                          setEnteredResetCode('');
                          setStudentView('forgot');
                        }}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <input
                      id="hub-stu-pass"
                      type="password"
                      value={studentPass}
                      onChange={(e) => setStudentPass(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      required
                    />
                  </div>

                  {studentError && (
                    <p className="text-xs font-medium text-red-700">{studentError}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="submit"
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
                    >
                      <LogIn className="h-4 w-4" />
                      <span>Sign In to My Dashboard</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentView('register')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap shrink-0"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>Register</span>
                    </button>
                  </div>
                </form>
              ) : studentView === 'register' ? (
                !allowStudentSelfRegistration ? (
                  <div className="space-y-4">
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                      Student self-registration is currently disabled by the Website Owner. Please sign in with an existing Matriculation Number.
                    </div>
                    <button
                      type="button"
                      onClick={() => setStudentView('signin')}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Back to Sign In
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleStudentRegister} className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-xl font-semibold text-slate-950">
                          New Student Registration
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Create your account to enter your private Student Dashboard directly.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStudentView('signin')}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        Back to Sign In
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                      <div className="flex items-center justify-between">
                        <label htmlFor="hub-reg-password" className="block text-xs font-medium text-slate-700">
                          Create Portal Password
                        </label>
                        {regPassword.length > 0 && (
                          <span className={`text-xs font-semibold ${regPasswordStrength.textColor}`}>
                            Strength: {regPasswordStrength.label}
                          </span>
                        )}
                      </div>
                      <div className="relative mt-1">
                        <input
                          id="hub-reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          value={regPassword}
                          onChange={(e) => {
                            setRegPassword(e.target.value);
                            if (regError) setRegError(null);
                          }}
                          placeholder="At least 8 characters with letters, numbers or symbols"
                          autoComplete="new-password"
                          className="w-full rounded-lg border border-slate-300 py-2 pl-3 pr-10 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((prev) => !prev)}
                          aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>

                      {/* Real-time 4-segment strength meter & requirement checklist */}
                      <div className="mt-2.5 space-y-2 rounded-lg border border-slate-200 bg-slate-50/80 p-3">
                        <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                          {[1, 2, 3, 4].map((segment) => {
                            const activeThreshold =
                              regPasswordStrength.score >= 5
                                ? 4
                                : regPasswordStrength.score === 4
                                ? 3
                                : regPasswordStrength.score === 3
                                ? 2
                                : regPasswordStrength.score >= 1
                                ? 1
                                : 0;
                            const isFilled = segment <= activeThreshold;
                            return (
                              <div
                                key={segment}
                                className={`h-1.5 rounded-full transition-colors duration-200 ${
                                  isFilled ? regPasswordStrength.barColor : 'bg-slate-200'
                                }`}
                              />
                            );
                          })}
                        </div>
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] sm:grid-cols-3">
                          {[
                            { ok: regPasswordStrength.checks.minLength, label: '8+ characters' },
                            { ok: regPasswordStrength.checks.uppercase, label: 'Uppercase (A-Z)' },
                            { ok: regPasswordStrength.checks.lowercase, label: 'Lowercase (a-z)' },
                            { ok: regPasswordStrength.checks.number, label: 'Number (0-9)' },
                            { ok: regPasswordStrength.checks.special, label: 'Symbol (!@#$)' },
                          ].map((item) => (
                            <div
                              key={item.label}
                              className={`flex items-center gap-1.5 ${
                                item.ok ? 'font-medium text-emerald-700' : 'text-slate-500'
                              }`}
                            >
                              {item.ok ? (
                                <Check className="h-3 w-3 shrink-0 text-emerald-600" />
                              ) : (
                                <X className="h-3 w-3 shrink-0 text-slate-400" />
                              )}
                              <span>{item.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <StudentDocumentUploadGrid
                      matricNo={regMatric}
                      studentName={regName}
                      documents={regDocuments}
                      onChangeDocument={handleDocumentChange}
                    />

                    {regError && <p className="text-xs font-medium text-red-700">{regError}</p>}

                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>Register & Open My Student Dashboard</span>
                    </button>
                  </form>
                )
              ) : forgotStep === 'request' ? (
                <form onSubmit={handleRequestResetCode} className="space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-slate-950">
                      Forgot Student Password
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Request a password reset email or 6-digit verification code using your Matriculation Number and registered email.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-100 p-1 w-fit">
                    <button
                      type="button"
                      onClick={() => setForgotChannel('code')}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        forgotChannel === 'code'
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-700 hover:text-slate-950'
                      }`}
                    >
                      Verification Code
                    </button>
                    <button
                      type="button"
                      onClick={() => setForgotChannel('email')}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        forgotChannel === 'email'
                          ? 'bg-emerald-700 text-white'
                          : 'text-slate-700 hover:text-slate-950'
                      }`}
                    >
                      Password Reset Email
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Matriculation Number
                    </label>
                    <input
                      type="text"
                      value={forgotMatric}
                      onChange={(e) => setForgotMatric(e.target.value)}
                      placeholder="Enter your Matriculation Number"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Registered Student or Parent Email
                    </label>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="Enter registered email"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                      required
                    />
                  </div>

                  {forgotMsg && (
                    <div
                      className={`flex items-center gap-2 rounded-lg border p-3 text-xs ${
                        forgotMsg.type === 'ok'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-red-200 bg-red-50 text-red-900'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{forgotMsg.text}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={forgotRequestStatus === 'sending'}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
                    >
                      <Mail className="h-4 w-4" />
                      <span>
                        {forgotRequestStatus === 'sending'
                          ? 'Sending Request...'
                          : forgotChannel === 'code'
                          ? 'Send Verification Code'
                          : 'Send Password Reset Email'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentView('signin')}
                      className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      Back to Sign In
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleStudentForgot} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-slate-950">
                        Verify Code & Set New Password
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Enter the 6-digit verification code sent for <span className="font-mono">{forgotMatric}</span> and choose a new password.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep('request');
                        setForgotMsg(null);
                      }}
                      className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
                    >
                      Resend Code
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      6-Digit Verification Code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={enteredResetCode}
                      onChange={(e) => setEnteredResetCode(e.target.value)}
                      placeholder="Enter 6-digit code"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm tracking-widest"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      New Password (min 6 characters)
                    </label>
                    <input
                      type="password"
                      value={forgotNewPass}
                      onChange={(e) => setForgotNewPass(e.target.value)}
                      placeholder="Enter new password"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                      required
                    />
                  </div>
                  {forgotMsg && (
                    <div
                      className={`flex items-center gap-2 rounded-lg border p-3 text-xs ${
                        forgotMsg.type === 'ok'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-red-200 bg-red-50 text-red-900'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{forgotMsg.text}</span>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                    >
                      <KeyRound className="h-4 w-4" />
                      <span>Confirm & Reset Password</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentView('signin')}
                      className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      Back to Sign In
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* 2. HOD & STAFF SIGN IN */}
          {roleTab === 'staff' && (
            <div className="mt-7 space-y-5">
              <div>
                <h2 className="font-display text-xl font-semibold text-slate-950">
                  HOD & Lecturer Sign In
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Enter your departmental staff email and password to access the Staff Console.
                </p>
              </div>

              <form onSubmit={handleStaffSignIn} className="space-y-4">
                <div>
                  <label htmlFor="hub-staff-email" className="block text-xs font-medium text-slate-700">
                    Departmental Staff Email
                  </label>
                  <input
                    id="hub-staff-email"
                    type="email"
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    placeholder="Enter staff email"
                    autoComplete="username"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="hub-staff-pass" className="block text-xs font-medium text-slate-700">
                    Staff Password
                  </label>
                  <input
                    id="hub-staff-pass"
                    type="password"
                    value={staffPass}
                    onChange={(e) => setStaffPass(e.target.value)}
                    placeholder="Enter staff password"
                    autoComplete="current-password"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                    required
                  />
                </div>
                {staffError && <p className="text-xs font-medium text-red-700">{staffError}</p>}
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
                >
                  <UserCheck className="h-4 w-4" />
                  <span>Sign In to Staff Console</span>
                </button>
              </form>
            </div>
          )}

          {/* 3. OWNER SIGN IN (ABDURRAHMAN ADAMU ONLY) */}
          {roleTab === 'owner' && (
            <div className="mt-7 space-y-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Restricted Access · Abdurrahman Adamu Only</span>
                </div>
                <h2 className="mt-1 font-display text-xl font-semibold text-slate-950">
                  Website Owner Sign In
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Verify Abdurrahman Adamu’s full name, owner email, and private owner passcode.
                </p>
              </div>

              <form onSubmit={handleOwnerSignIn} className="space-y-4">
                <div>
                  <label htmlFor="hub-owner-name" className="block text-xs font-medium text-slate-700">
                    Authorized Owner Full Name
                  </label>
                  <input
                    id="hub-owner-name"
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-950 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="hub-owner-email" className="block text-xs font-medium text-slate-700">
                    Owner Email
                  </label>
                  <input
                    id="hub-owner-email"
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="Owner email address"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-950 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="hub-owner-pass" className="block text-xs font-medium text-slate-700">
                    Owner Passcode
                  </label>
                  <input
                    id="hub-owner-pass"
                    type="password"
                    value={ownerPass}
                    onChange={(e) => setOwnerPass(e.target.value)}
                    placeholder="Enter owner passcode"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-slate-950 focus:outline-none"
                    required
                  />
                </div>
                {ownerError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                    {ownerError}
                  </div>
                )}
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>Sign In to Owner Portal</span>
                </button>
              </form>
            </div>
          )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Full-Width 4-Column Portal Capabilities Strip */}
      <section
        id="portal-capabilities"
        className="border-b border-slate-200 bg-white"
      >
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 divide-y divide-slate-200 px-6 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0 lg:px-10">
          <div className="py-6 lg:pr-6">
            <div className="font-mono text-xs font-semibold text-emerald-700">01 · Results &amp; Transcripts</div>
            <h2 className="mt-1.5 font-sans text-sm font-semibold text-slate-950">
              Verified CGPA &amp; PDF Transcripts
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Inspect semester grades, track multi-semester GPA trends, and preview formal A4 PDF transcripts.
            </p>
          </div>
          <div className="py-6 lg:px-6">
            <div className="font-mono text-xs font-semibold text-blue-700">02 · Identity &amp; Clearance</div>
            <h2 className="mt-1.5 font-sans text-sm font-semibold text-slate-950">
              QR-Coded Student ID &amp; Forms
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Upload passport photos, generate profile QR codes, and print official exam and biodata clearance cards.
            </p>
          </div>
          <div className="py-6 lg:px-6">
            <div className="font-mono text-xs font-semibold text-emerald-700">03 · Courses &amp; Materials</div>
            <h2 className="mt-1.5 font-sans text-sm font-semibold text-slate-950">
              Course Registration &amp; Slides
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Register departmental courses within unit limits and download lecture slides and study handouts as PDFs.
            </p>
          </div>
          <div className="py-6 lg:pl-6">
            <div className="font-mono text-xs font-semibold text-blue-700">04 · Bursary &amp; Alerts</div>
            <h2 className="mt-1.5 font-sans text-sm font-semibold text-slate-950">
              Fee Receipts &amp; Live Deadlines
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              View designated university bank accounts, track fee payment history, and follow exam calendar alerts.
            </p>
          </div>
        </div>
      </section>

      {/* 3. JSUMAHS Majia Campus & Academic Facilities */}
      <section
        id="campus-gallery"
        className="mx-auto max-w-[1440px] px-6 py-12 lg:px-10"
      >
        <CampusGalleryGrid />
      </section>

      {/* 4. Structured 3-Role Portal Workflow Guide */}
      <section
        id="portal-guide"
        className="border-t border-slate-200 bg-white"
      >
        <div className="mx-auto max-w-[1440px] px-6 py-12 lg:px-10">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
            <div>
              <div className="text-xs font-semibold text-emerald-800">
                Role-Based Academic Access
              </div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-slate-950">
                How the University Portal Works
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-slate-600">
              Every user enters through an isolated, credential-verified workspace tailored to their academic responsibilities.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="flex flex-col justify-between space-y-4">
              <div>
                <div className="font-mono text-xs font-semibold text-blue-700">01. Student Workspace</div>
                <h3 className="mt-1.5 font-sans text-base font-semibold text-slate-950">
                  Results, Registration &amp; Clearance
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Sign in with your Matriculation Number or register as a new Computer Science student to access results, PDF lecture slides, payment history, and official ID card printing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => jumpToPortalTab('student', 'signin')}
                className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                <span>Go to Student Sign In</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col justify-between space-y-4">
              <div>
                <div className="font-mono text-xs font-semibold text-emerald-700">02. HOD &amp; Lecturer Console</div>
                <h3 className="mt-1.5 font-sans text-base font-semibold text-slate-950">
                  Grading &amp; Curriculum Control
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Authorized faculty members manage class sections, departmental subject combinations, continuous assessment scores, examination results, and automated GPA calculation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => jumpToPortalTab('staff')}
                className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap"
              >
                <span>Go to HOD &amp; Staff Sign In</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col justify-between space-y-4">
              <div>
                <div className="font-mono text-xs font-semibold text-slate-700">03. Website Owner &amp; Bursary</div>
                <h3 className="mt-1.5 font-sans text-base font-semibold text-slate-950">
                  Payments, Calendar &amp; Governance
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  System administration oversees fee payment verification, university bank accounts, official academic calendar milestones, and portal-wide academic settings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => jumpToPortalTab('owner')}
                className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-slate-900 hover:underline whitespace-nowrap"
              >
                <span>Go to Owner Portal</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
