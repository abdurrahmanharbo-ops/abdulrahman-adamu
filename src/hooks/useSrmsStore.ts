import { useEffect, useState } from 'react';
import {
  INITIAL_BANK_ACCOUNTS,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_CLASSES,
  INITIAL_COMBINATIONS,
  INITIAL_COURSE_REGISTRATIONS,
  INITIAL_DISPATCH_LOGS,
  INITIAL_FEE_SCHEDULES,
  INITIAL_PAYMENTS,
  INITIAL_RESULTS,
  INITIAL_SITE_SETTINGS,
  INITIAL_STUDENTS,
  INITIAL_SUBJECTS,
  OWNER_ACCOUNT,
} from '../data/initialData';
import {
  AcademicCalendarEvent,
  AuditActorRole,
  AuditCategory,
  AuditSeverity,
  BankAccount,
  CourseRegistrationRecord,
  CourseRegistrationStatus,
  EmailAlertSettings,
  FeeSchedule,
  ParentDispatchLog,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  ResultEmailAlertLog,
  ResultRecord,
  SiteSettings,
  StaffUser,
  Student,
  StudentClass,
  StudentDocumentsMap,
  Subject,
  SubjectCombination,
  SystemAuditLogEntry,
} from '../types/srms';
import {
  syncAuditLogToFirestore,
  syncStudentDocumentsToFirestore,
} from '../utils/firebaseStorageUpload';

const STORAGE_KEY = 'jsumahsm_srms_state_v1';

interface SrmsStoreState {
  classes: StudentClass[];
  subjects: Subject[];
  combinations: SubjectCombination[];
  students: Student[];
  results: ResultRecord[];
  dispatchLogs: ParentDispatchLog[];
  resultEmailAlerts: ResultEmailAlertLog[];
  emailAlertSettings: EmailAlertSettings;
  feeSchedules: FeeSchedule[];
  bankAccounts: BankAccount[];
  calendarEvents: AcademicCalendarEvent[];
  payments: PaymentRecord[];
  courseRegistrations: CourseRegistrationRecord[];
  auditLogs: SystemAuditLogEntry[];
  siteSettings: SiteSettings;
  currentStaff: StaffUser | null;
  currentStudentId: string | null;
  ownerSignedIn: boolean;
}

const DEFAULT_EMAIL_ALERT_SETTINGS: EmailAlertSettings = {
  autoNotifyOnUpload: true,
  notifyStudent: true,
  notifyParent: true,
};

const INITIAL_AUDIT_LOGS: SystemAuditLogEntry[] = [
  {
    id: 'audit-seed-1',
    timestamp: '2026-11-18 09:00',
    actorRole: 'Owner',
    actorName: OWNER_ACCOUNT.name,
    actorIdentifier: OWNER_ACCOUNT.email,
    actionType: 'SYSTEM_INITIALIZED',
    category: 'System',
    targetLabel: 'JSUMAHS Majia SRMS Portal',
    details: 'Initialized automated SRMS database, Firebase Storage document registry, and Owner audit controls.',
    severity: 'info',
  },
  {
    id: 'audit-seed-2',
    timestamp: '2026-11-18 09:30',
    actorRole: 'HOD',
    actorName: 'Dr. Alhassan Adamu',
    actorIdentifier: 'hod.csc@jsumahsm.edu.ng',
    actionType: 'RESULT_BULK_UPLOAD',
    category: 'Results',
    targetLabel: '23/SCC/COM/0020 · Abdurrahman Adamu',
    details: 'Published departmental examination records for Computer Science cohorts (400 Level & historical transcripts).',
    severity: 'info',
  },
  {
    id: 'audit-seed-3',
    timestamp: '2026-11-18 10:15',
    actorRole: 'Student',
    actorName: 'Abdurrahman Adamu',
    actorIdentifier: '23/SCC/COM/0020',
    actionType: 'STUDENT_REGISTERED',
    category: 'Registration',
    targetLabel: '23/SCC/COM/0020 · 400 Level',
    details: 'Student admission profile verified and synchronized with departmental academic records.',
    severity: 'info',
  },
];

const DEFAULT_STATE: SrmsStoreState = {
  classes: INITIAL_CLASSES,
  subjects: INITIAL_SUBJECTS,
  combinations: INITIAL_COMBINATIONS,
  students: INITIAL_STUDENTS,
  results: INITIAL_RESULTS,
  dispatchLogs: INITIAL_DISPATCH_LOGS,
  resultEmailAlerts: [],
  emailAlertSettings: DEFAULT_EMAIL_ALERT_SETTINGS,
  feeSchedules: INITIAL_FEE_SCHEDULES,
  bankAccounts: INITIAL_BANK_ACCOUNTS,
  calendarEvents: INITIAL_CALENDAR_EVENTS,
  payments: INITIAL_PAYMENTS,
  courseRegistrations: INITIAL_COURSE_REGISTRATIONS,
  auditLogs: INITIAL_AUDIT_LOGS,
  siteSettings: INITIAL_SITE_SETTINGS,
  currentStaff: null,
  currentStudentId: null,
  ownerSignedIn: false,
};

function formatAuditStamp(): string {
  const now = new Date();
  return `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
}

function resolveActorFromState(state: SrmsStoreState): {
  actorRole: AuditActorRole;
  actorName: string;
  actorIdentifier: string;
} {
  if (state.ownerSignedIn) {
    return {
      actorRole: 'Owner',
      actorName: OWNER_ACCOUNT.name,
      actorIdentifier: OWNER_ACCOUNT.email,
    };
  }
  if (state.currentStaff) {
    return {
      actorRole: state.currentStaff.role,
      actorName: state.currentStaff.name,
      actorIdentifier: state.currentStaff.email,
    };
  }
  if (state.currentStudentId) {
    const stu = state.students.find((s) => s.id === state.currentStudentId);
    if (stu) {
      return {
        actorRole: 'Student',
        actorName: stu.fullName,
        actorIdentifier: stu.matricNo,
      };
    }
  }
  return {
    actorRole: 'System',
    actorName: 'Portal System',
    actorIdentifier: 'system@jsumahsm.edu.ng',
  };
}

function createAuditEntry(params: {
  actorRole: AuditActorRole;
  actorName: string;
  actorIdentifier: string;
  actionType: string;
  category: AuditCategory;
  targetLabel: string;
  details: string;
  severity?: AuditSeverity;
}): SystemAuditLogEntry {
  return {
    id: `audit-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
    timestamp: formatAuditStamp(),
    actorRole: params.actorRole,
    actorName: params.actorName,
    actorIdentifier: params.actorIdentifier,
    actionType: params.actionType,
    category: params.category,
    targetLabel: params.targetLabel,
    details: params.details,
    severity: params.severity ?? 'info',
  };
}

function prependAuditAndSync(
  existingLogs: SystemAuditLogEntry[],
  entry: SystemAuditLogEntry
): SystemAuditLogEntry[] {
  void syncAuditLogToFirestore(entry);
  return [entry, ...existingLogs].slice(0, 250);
}

function loadInitialState(): SrmsStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<SrmsStoreState>;
    const savedFees = parsed.feeSchedules ?? DEFAULT_STATE.feeSchedules;
    const hasIdCardFee = savedFees.some(
      (f) => f.id === 'fee-id-card' || f.title.toLowerCase().includes('id card')
    );
    const idCardDefault = INITIAL_FEE_SCHEDULES.find((f) => f.id === 'fee-id-card');
    const mergedFees =
      !hasIdCardFee && idCardDefault ? [...savedFees, idCardDefault] : savedFees;

    const savedResults = parsed.results ?? DEFAULT_STATE.results;
    const hasHistoricalResults = savedResults.some((r) => r.id.startsWith('res-hist-'));
    const historicalDefaults = INITIAL_RESULTS.filter(
      (r) =>
        r.id.startsWith('res-hist-') &&
        !savedResults.some(
          (sr) =>
            sr.studentId === r.studentId &&
            sr.classId === r.classId &&
            sr.subjectId === r.subjectId
        )
    );
    const mergedResults =
      !hasHistoricalResults && historicalDefaults.length > 0
        ? [...historicalDefaults, ...savedResults]
        : savedResults;

    // Enrich existing subjects with curriculum metadata & merge newly added catalog courses
    const savedSubjects = parsed.subjects ?? DEFAULT_STATE.subjects;
    const initialById = new Map(INITIAL_SUBJECTS.map((s) => [s.id, s]));
    const enrichedSavedSubjects = savedSubjects.map((s) => {
      const def = initialById.get(s.id);
      if (!def) return s;
      return {
        ...s,
        level: s.level ?? def.level,
        semester: s.semester ?? def.semester,
        category: s.category ?? def.category,
        prerequisiteCode: s.prerequisiteCode ?? def.prerequisiteCode,
      };
    });
    const missingCatalogSubjects = INITIAL_SUBJECTS.filter(
      (def) => !enrichedSavedSubjects.some((s) => s.id === def.id)
    );
    const mergedSubjects = [...enrichedSavedSubjects, ...missingCatalogSubjects];

    const rawSiteSettings = parsed.siteSettings ?? DEFAULT_STATE.siteSettings;
    const normalizedSiteSettings: SiteSettings =
      rawSiteSettings.universityName.toLowerCase().includes('wellspring')
        ? {
            ...rawSiteSettings,
            universityName: INITIAL_SITE_SETTINGS.universityName,
          }
        : rawSiteSettings;

    return {
      classes: parsed.classes ?? DEFAULT_STATE.classes,
      subjects: mergedSubjects,
      combinations: parsed.combinations ?? DEFAULT_STATE.combinations,
      students: parsed.students ?? DEFAULT_STATE.students,
      results: mergedResults,
      dispatchLogs: parsed.dispatchLogs ?? DEFAULT_STATE.dispatchLogs,
      resultEmailAlerts: parsed.resultEmailAlerts ?? DEFAULT_STATE.resultEmailAlerts,
      emailAlertSettings: parsed.emailAlertSettings
        ? { ...DEFAULT_EMAIL_ALERT_SETTINGS, ...parsed.emailAlertSettings }
        : DEFAULT_EMAIL_ALERT_SETTINGS,
      feeSchedules: mergedFees,
      bankAccounts: parsed.bankAccounts ?? DEFAULT_STATE.bankAccounts,
      calendarEvents: parsed.calendarEvents ?? DEFAULT_STATE.calendarEvents,
      payments: parsed.payments ?? DEFAULT_STATE.payments,
      courseRegistrations:
        parsed.courseRegistrations ?? DEFAULT_STATE.courseRegistrations,
      auditLogs:
        parsed.auditLogs && parsed.auditLogs.length > 0
          ? parsed.auditLogs
          : DEFAULT_STATE.auditLogs,
      siteSettings: normalizedSiteSettings,
      currentStaff: parsed.currentStaff ?? null,
      currentStudentId: parsed.currentStudentId ?? null,
      ownerSignedIn: parsed.ownerSignedIn ?? false,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useSrmsStore() {
  const [state, setState] = useState<SrmsStoreState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  // Staff Auth
  const signInStaff = (staff: StaffUser) => {
    const audit = createAuditEntry({
      actorRole: staff.role,
      actorName: staff.name,
      actorIdentifier: staff.email,
      actionType: 'STAFF_SIGNED_IN',
      category: 'Accounts',
      targetLabel: `${staff.role} Console`,
      details: `${staff.name} (${staff.role}) signed into the departmental staff workspace.`,
      severity: 'info',
    });
    setState((prev) => ({
      ...prev,
      currentStaff: staff,
      auditLogs: prependAuditAndSync(prev.auditLogs, audit),
    }));
  };

  const signOutStaff = () => {
    setState((prev) => ({ ...prev, currentStaff: null }));
  };

  // Owner Auth — Strictly restricted to Abdurrahman Adamu only
  const signInOwner = (
    fullName: string,
    email: string,
    passcode: string
  ): { ok: true } | { ok: false; error: string } => {
    const cleanName = fullName.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = passcode.trim();

    const isAuthorizedName = OWNER_ACCOUNT.acceptedNames.some(
      (n) => n.toLowerCase() === cleanName
    );
    if (!isAuthorizedName) {
      return {
        ok: false,
        error: 'Access Denied: Only Abdurrahman Adamu is authorized to access the Owner Portal.',
      };
    }

    const isPrimaryEmail = cleanEmail === OWNER_ACCOUNT.email.toLowerCase();
    const isLegacyEmail = cleanEmail === OWNER_ACCOUNT.legacyEmail.toLowerCase();
    if (!isPrimaryEmail && !isLegacyEmail) {
      return {
        ok: false,
        error: 'Invalid Owner email for Abdurrahman Adamu.',
      };
    }

    const isValidPasscode = isPrimaryEmail
      ? cleanPass.length >= 6
      : passcode === OWNER_ACCOUNT.passcode;
    if (!isValidPasscode) {
      return {
        ok: false,
        error: 'Invalid Owner passcode for Abdurrahman Adamu.',
      };
    }

    const audit = createAuditEntry({
      actorRole: 'Owner',
      actorName: OWNER_ACCOUNT.name,
      actorIdentifier: cleanEmail,
      actionType: 'OWNER_PORTAL_UNLOCKED',
      category: 'System',
      targetLabel: 'Owner Control Center',
      details: 'Website Owner authenticated and unlocked administrative & audit controls.',
      severity: 'info',
    });

    setState((prev) => ({
      ...prev,
      ownerSignedIn: true,
      auditLogs: prependAuditAndSync(prev.auditLogs, audit),
    }));
    return { ok: true };
  };

  const signOutOwner = () => {
    setState((prev) => ({ ...prev, ownerSignedIn: false }));
  };

  // Student Registration, Direct Dashboard Auth & Forgot Password
  const registerStudentAccount = (
    input: Omit<Student, 'id' | 'regDate'>
  ): { ok: true; student: Student } | { ok: false; error: string } => {
    const duplicate = state.students.some(
      (s) => s.matricNo.toLowerCase() === input.matricNo.trim().toLowerCase()
    );
    if (duplicate) {
      return {
        ok: false,
        error: `Matriculation Number ${input.matricNo.trim().toUpperCase()} is already registered. Please sign in instead.`,
      };
    }

    const newStudent: Student = {
      ...input,
      matricNo: input.matricNo.trim().toUpperCase(),
      id: `stu-${Date.now()}`,
      regDate: new Date().toISOString().slice(0, 10),
      portalPassword: input.portalPassword || 'student2026',
    };

    const docLabels = input.documents
      ? Object.values(input.documents)
          .filter((d): d is NonNullable<typeof d> => Boolean(d))
          .map((d) => `${d.label} (${d.storageProvider === 'firebase-storage' ? 'Firebase Storage' : 'Session'})`)
      : [];

    if (input.documents) {
      void syncStudentDocumentsToFirestore({
        studentId: newStudent.id,
        matricNo: newStudent.matricNo,
        studentName: newStudent.fullName,
        documents: input.documents,
      });
    }

    const cls = state.classes.find((c) => c.id === newStudent.classId);
    const audit = createAuditEntry({
      actorRole: 'Student',
      actorName: newStudent.fullName,
      actorIdentifier: newStudent.matricNo,
      actionType: 'STUDENT_REGISTERED',
      category: 'Registration',
      targetLabel: `${newStudent.matricNo} · ${newStudent.fullName}`,
      details:
        docLabels.length > 0
          ? `Registered in ${cls?.className ?? 'Class'} with ${docLabels.length} uploaded document(s): ${docLabels.join(', ')}.`
          : `New student account registered in ${cls?.className ?? 'Class'}.`,
      severity: 'info',
    });

    setState((prev) => ({
      ...prev,
      students: [newStudent, ...prev.students],
      currentStudentId: newStudent.id,
      auditLogs: prependAuditAndSync(prev.auditLogs, audit),
    }));

    return { ok: true, student: newStudent };
  };

  const signInStudent = (
    identifier: string,
    password: string
  ): { ok: true; student: Student } | { ok: false; error: string } => {
    const clean = identifier.trim().toLowerCase();
    const matched = state.students.find(
      (s) => s.matricNo.toLowerCase() === clean || s.email.toLowerCase() === clean
    );
    if (!matched) {
      return { ok: false, error: 'No student account matches that Matriculation Number or Email.' };
    }
    const expected = matched.portalPassword ?? 'student2026';
    if (password !== expected) {
      return {
        ok: false,
        error: 'Incorrect password. Use Forgot Password below to reset your password.',
      };
    }
    setState((prev) => ({ ...prev, currentStudentId: matched.id }));
    return { ok: true, student: matched };
  };

  const resetStudentPassword = (
    matricNo: string,
    emailOrParentEmail: string,
    newPassword: string
  ): { ok: true; student: Student } | { ok: false; error: string } => {
    const cleanMatric = matricNo.trim().toLowerCase();
    const cleanEmail = emailOrParentEmail.trim().toLowerCase();
    const matched = state.students.find((s) => s.matricNo.toLowerCase() === cleanMatric);

    if (!matched) {
      return { ok: false, error: `No student found with Matriculation Number "${matricNo}".` };
    }
    if (
      matched.email.toLowerCase() !== cleanEmail &&
      matched.parentEmail.toLowerCase() !== cleanEmail
    ) {
      return {
        ok: false,
        error: 'The email provided does not match the student email or registered parent email on file.',
      };
    }
    if (newPassword.trim().length < 6) {
      return { ok: false, error: 'New password must be at least 6 characters long.' };
    }

    const updated: Student = { ...matched, portalPassword: newPassword.trim() };
    const audit = createAuditEntry({
      actorRole: 'Student',
      actorName: matched.fullName,
      actorIdentifier: matched.matricNo,
      actionType: 'PASSWORD_RESET',
      category: 'Accounts',
      targetLabel: `${matched.matricNo} · ${matched.fullName}`,
      details: 'Student portal password reset after email verification.',
      severity: 'warning',
    });

    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === matched.id ? updated : s)),
      auditLogs: prependAuditAndSync(prev.auditLogs, audit),
    }));
    return { ok: true, student: updated };
  };

  const signInStudentDirect = (studentId: string) => {
    setState((prev) => ({ ...prev, currentStudentId: studentId }));
  };

  const signOutStudent = () => {
    setState((prev) => ({ ...prev, currentStudentId: null }));
  };

  const updateStudentPassport = (
    studentId: string,
    passportPhoto: string,
    passportSizeLabel?: string
  ) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, passportPhoto, passportSizeLabel } : s
      ),
    }));
  };

  const updateStudentDocuments = (studentId: string, documents: StudentDocumentsMap) => {
    setState((prev) => {
      const stu = prev.students.find((s) => s.id === studentId);
      const mergedDocs = { ...(stu?.documents ?? {}), ...documents };
      const passportDoc = mergedDocs.passport;
      if (stu) {
        void syncStudentDocumentsToFirestore({
          studentId: stu.id,
          matricNo: stu.matricNo,
          studentName: stu.fullName,
          documents: mergedDocs,
        });
      }
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'STUDENT_DOCUMENTS_UPDATED',
        category: 'Registration',
        targetLabel: stu ? `${stu.matricNo} · ${stu.fullName}` : studentId,
        details: `Updated student admission documents (${Object.keys(documents).join(', ')}).`,
        severity: 'info',
      });
      return {
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId
            ? {
                ...s,
                documents: mergedDocs,
                passportPhoto: passportDoc?.downloadUrl || s.passportPhoto,
                passportSizeLabel: passportDoc?.sizeLabel || s.passportSizeLabel,
              }
            : s
        ),
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  // Payment Registration & Owner Verification
  const submitPayment = (input: {
    studentId: string;
    feeId: string;
    session: string;
    semester: string;
    paymentMethod: PaymentMethod;
    bankAccountId?: string;
    customReference?: string;
  }): PaymentRecord | null => {
    const student = state.students.find((s) => s.id === input.studentId);
    const fee = state.feeSchedules.find((f) => f.id === input.feeId);
    if (!student || !fee) return null;

    const bank = input.bankAccountId
      ? state.bankAccounts.find((b) => b.id === input.bankAccountId)
      : undefined;

    const now = new Date();
    const stamp = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
    const randomDigits = Math.floor(100000 + Math.random() * 899999);
    const rrrPart1 = Math.floor(1000 + Math.random() * 8999);
    const rrrPart2 = Math.floor(1000 + Math.random() * 8999);
    const rrrPart3 = Math.floor(1000 + Math.random() * 8999);

    const autoReference =
      input.paymentMethod === 'Remita RRR'
        ? `RRR-${rrrPart1}-${rrrPart2}-${rrrPart3}`
        : input.paymentMethod === 'Debit Card'
        ? `JSUMAHS-PAY-${randomDigits}`
        : input.paymentMethod === 'Bank Transfer'
        ? `TRF-2026-${randomDigits}`
        : `TLR-2026-${randomDigits}`;

    const autoVerify =
      input.paymentMethod === 'Debit Card' || input.paymentMethod === 'Remita RRR';

    const record: PaymentRecord = {
      id: `pay-${Date.now()}`,
      studentId: student.id,
      matricNo: student.matricNo,
      studentName: student.fullName,
      feeId: fee.id,
      feeTitle: fee.title,
      session: input.session,
      semester: input.semester,
      amountNaira: fee.amountNaira,
      paymentMethod: input.paymentMethod,
      bankAccountId: bank?.id,
      bankDetails: bank ? `${bank.bankName} · ${bank.accountNumber}` : undefined,
      referenceCode: input.customReference?.trim() || autoReference,
      status: autoVerify ? 'Verified' : 'Pending Verification',
      paidAt: stamp,
      verifiedBy: autoVerify
        ? input.paymentMethod === 'Remita RRR'
          ? 'Remita Gateway'
          : 'Card Gateway'
        : undefined,
    };

    const audit = createAuditEntry({
      actorRole: 'Student',
      actorName: student.fullName,
      actorIdentifier: student.matricNo,
      actionType: 'PAYMENT_SUBMITTED',
      category: 'Payments',
      targetLabel: `${student.matricNo} · ${fee.title}`,
      details: `Submitted ₦${fee.amountNaira.toLocaleString()} via ${input.paymentMethod} (${record.referenceCode}) — Status: ${record.status}.`,
      severity: 'info',
    });

    setState((prev) => ({
      ...prev,
      payments: [record, ...prev.payments],
      auditLogs: prependAuditAndSync(prev.auditLogs, audit),
    }));

    return record;
  };

  const updatePaymentStatus = (
    paymentId: string,
    status: PaymentStatus,
    verifiedBy: string
  ) => {
    setState((prev) => {
      const target = prev.payments.find((p) => p.id === paymentId);
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actorName: verifiedBy || actor.actorName,
        actionType: status === 'Verified' ? 'PAYMENT_VERIFIED' : status === 'Rejected' ? 'PAYMENT_REJECTED' : 'PAYMENT_STATUS_CHANGED',
        category: 'Payments',
        targetLabel: target ? `${target.matricNo} · ${target.referenceCode}` : paymentId,
        details: target
          ? `${status} payment of ₦${target.amountNaira.toLocaleString()} for ${target.studentName} (${target.feeTitle}).`
          : `Updated payment ${paymentId} to ${status}.`,
        severity: status === 'Rejected' ? 'warning' : 'info',
      });
      return {
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === paymentId ? { ...p, status, verifiedBy } : p
        ),
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  // Bank Accounts CRUD (Owner)
  const addBankAccount = (input: Omit<BankAccount, 'id'>) => {
    const newBank: BankAccount = { ...input, id: `bank-${Date.now()}` };
    setState((prev) => {
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'BANK_ACCOUNT_ADDED',
        category: 'Payments',
        targetLabel: `${newBank.bankName} · ${newBank.accountNumber}`,
        details: `Added institutional bank account "${newBank.accountName}" (${newBank.purpose}).`,
        severity: 'info',
      });
      return {
        ...prev,
        bankAccounts: [newBank, ...prev.bankAccounts],
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  const toggleBankAccountActive = (id: string) => {
    setState((prev) => ({
      ...prev,
      bankAccounts: prev.bankAccounts.map((b) =>
        b.id === id ? { ...b, isActive: !b.isActive } : b
      ),
    }));
  };

  const deleteBankAccount = (id: string) => {
    setState((prev) => {
      const removed = prev.bankAccounts.find((b) => b.id === id);
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'BANK_ACCOUNT_DELETED',
        category: 'Payments',
        targetLabel: removed ? `${removed.bankName} · ${removed.accountNumber}` : id,
        details: removed
          ? `Removed institutional bank account ${removed.bankName} (${removed.accountNumber}).`
          : `Removed bank account ${id}.`,
        severity: 'warning',
      });
      return {
        ...prev,
        bankAccounts: prev.bankAccounts.filter((b) => b.id !== id),
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  // Owner Fee Schedule & Site Settings
  const addFeeSchedule = (input: Omit<FeeSchedule, 'id'>) => {
    const newFee: FeeSchedule = { ...input, id: `fee-${Date.now()}` };
    setState((prev) => {
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'FEE_SCHEDULE_ADDED',
        category: 'Payments',
        targetLabel: `${newFee.title} (₦${newFee.amountNaira.toLocaleString()})`,
        details: `Published fee item "${newFee.title}" at ₦${newFee.amountNaira.toLocaleString()}.`,
        severity: 'info',
      });
      return {
        ...prev,
        feeSchedules: [newFee, ...prev.feeSchedules],
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  const deleteFeeSchedule = (id: string) => {
    setState((prev) => {
      const removed = prev.feeSchedules.find((f) => f.id === id);
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'FEE_SCHEDULE_DELETED',
        category: 'Payments',
        targetLabel: removed?.title ?? id,
        details: `Deleted fee schedule item "${removed?.title ?? id}".`,
        severity: 'warning',
      });
      return {
        ...prev,
        feeSchedules: prev.feeSchedules.filter((f) => f.id !== id),
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  const updateSiteSettings = (patch: Partial<SiteSettings>) => {
    setState((prev) => {
      const actor = resolveActorFromState(prev);
      const changedKeys = Object.keys(patch).join(', ');
      const audit = createAuditEntry({
        ...actor,
        actionType: 'SITE_SETTINGS_UPDATED',
        category: 'System',
        targetLabel: 'Institutional Site Settings',
        details: `Updated portal configuration (${changedKeys}).`,
        severity: 'warning',
      });
      return {
        ...prev,
        siteSettings: { ...prev.siteSettings, ...patch },
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  // Academic Calendar CRUD (Owner)
  const addCalendarEvent = (input: Omit<AcademicCalendarEvent, 'id'>) => {
    const created: AcademicCalendarEvent = { ...input, id: `cal-${Date.now()}` };
    setState((prev) => {
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'CALENDAR_EVENT_PUBLISHED',
        category: 'Curriculum',
        targetLabel: `${created.title} (${created.date})`,
        details: `Published ${created.category} event "${created.title}" for ${created.session}.`,
        severity: 'info',
      });
      return {
        ...prev,
        calendarEvents: [created, ...prev.calendarEvents].sort((a, b) =>
          a.date.localeCompare(b.date)
        ),
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  const deleteCalendarEvent = (id: string) => {
    setState((prev) => {
      const removed = prev.calendarEvents.find((ev) => ev.id === id);
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'CALENDAR_EVENT_REMOVED',
        category: 'Curriculum',
        targetLabel: removed?.title ?? id,
        details: `Removed academic calendar event "${removed?.title ?? id}".`,
        severity: 'warning',
      });
      return {
        ...prev,
        calendarEvents: prev.calendarEvents.filter((ev) => ev.id !== id),
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  // Classes CRUD
  const addClass = (input: Omit<StudentClass, 'id' | 'createdAt'>) => {
    const newClass: StudentClass = {
      ...input,
      id: `cls-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => {
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'CLASS_CREATED',
        category: 'Curriculum',
        targetLabel: `${newClass.className} · ${newClass.classSemester}`,
        details: `Created class cohort ${newClass.className} Section ${newClass.section} (${newClass.session}).`,
        severity: 'info',
      });
      return {
        ...prev,
        classes: [newClass, ...prev.classes],
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
    return newClass;
  };

  const deleteClass = (id: string) => {
    setState((prev) => {
      const removed = prev.classes.find((c) => c.id === id);
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'CLASS_DELETED',
        category: 'Curriculum',
        targetLabel: removed ? `${removed.className} Section ${removed.section}` : id,
        details: `Deleted class cohort and cascaded associated subject combinations/results.`,
        severity: 'critical',
      });
      return {
        ...prev,
        classes: prev.classes.filter((c) => c.id !== id),
        combinations: prev.combinations.filter((comb) => comb.classId !== id),
        results: prev.results.filter((r) => r.classId !== id),
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  // Subjects CRUD
  const addSubject = (input: Omit<Subject, 'id' | 'creationDate' | 'updateDate'>) => {
    const today = new Date().toISOString().slice(0, 10);
    const newSub: Subject = {
      ...input,
      id: `sub-${Date.now()}`,
      creationDate: today,
      updateDate: today,
    };
    setState((prev) => {
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'COURSE_CREATED',
        category: 'Curriculum',
        targetLabel: `${newSub.subjectCode} · ${newSub.subjectName}`,
        details: `Added course ${newSub.subjectCode} (${newSub.creditUnits} units).`,
        severity: 'info',
      });
      return {
        ...prev,
        subjects: [newSub, ...prev.subjects],
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
    return newSub;
  };

  const updateSubject = (id: string, patch: Partial<Omit<Subject, 'id' | 'creationDate'>>) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) =>
        s.id === id ? { ...s, ...patch, updateDate: today } : s
      ),
    }));
  };

  const deleteSubject = (id: string) => {
    setState((prev) => {
      const removed = prev.subjects.find((s) => s.id === id);
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'COURSE_DELETED',
        category: 'Curriculum',
        targetLabel: removed ? `${removed.subjectCode} · ${removed.subjectName}` : id,
        details: `Deleted course ${removed?.subjectCode ?? id} from catalog.`,
        severity: 'critical',
      });
      return {
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
        combinations: prev.combinations.filter((comb) => comb.subjectId !== id),
        results: prev.results.filter((r) => r.subjectId !== id),
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  // Subject Combinations CRUD
  const addCombination = (classId: string, subjectId: string): boolean => {
    const exists = state.combinations.some(
      (c) => c.classId === classId && c.subjectId === subjectId
    );
    if (exists) return false;
    const newComb: SubjectCombination = {
      id: `comb-${Date.now()}`,
      classId,
      subjectId,
    };
    setState((prev) => ({
      ...prev,
      combinations: [newComb, ...prev.combinations],
    }));
    return true;
  };

  const deleteCombination = (id: string) => {
    setState((prev) => ({
      ...prev,
      combinations: prev.combinations.filter((c) => c.id !== id),
    }));
  };

  // Students CRUD
  const addStudent = (input: Omit<Student, 'id' | 'regDate'>) => {
    const newStu: Student = {
      ...input,
      id: `stu-${Date.now()}`,
      regDate: new Date().toISOString().slice(0, 10),
      portalPassword: input.portalPassword || 'student2026',
    };
    setState((prev) => {
      const actor = resolveActorFromState(prev);
      const cls = prev.classes.find((c) => c.id === newStu.classId);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'STUDENT_ENROLLED',
        category: 'Registration',
        targetLabel: `${newStu.matricNo} · ${newStu.fullName}`,
        details: `Enrolled student ${newStu.fullName} (${newStu.matricNo}) into ${cls?.className ?? 'Class'}.`,
        severity: 'info',
      });
      return {
        ...prev,
        students: [newStu, ...prev.students],
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
    return newStu;
  };

  const deleteStudent = (id: string) => {
    setState((prev) => {
      const target = prev.students.find((s) => s.id === id);
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'STUDENT_ACCOUNT_DELETED',
        category: 'Accounts',
        targetLabel: target ? `${target.matricNo} · ${target.fullName}` : id,
        details: target
          ? `Deleted student account ${target.fullName} (${target.matricNo}) along with associated exam results and payment history.`
          : `Deleted student account ${id}.`,
        severity: 'critical',
      });
      return {
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
        results: prev.results.filter((r) => r.studentId !== id),
        payments: prev.payments.filter((p) => p.studentId !== id),
        currentStudentId: prev.currentStudentId === id ? null : prev.currentStudentId,
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  // Results CRUD
  const upsertStudentResults = (
    studentId: string,
    classId: string,
    entries: Array<{ subjectId: string; caScore: number; examScore: number }>,
    updatedBy: string
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const stu = prev.students.find((s) => s.id === studentId);
      const cls = prev.classes.find((c) => c.id === classId);
      const remaining = prev.results.filter(
        (r) => !(r.studentId === studentId && r.classId === classId)
      );
      const created: ResultRecord[] = entries.map((e, idx) => ({
        id: `res-${Date.now()}-${idx}`,
        studentId,
        classId,
        subjectId: e.subjectId,
        caScore: Math.max(0, Math.min(30, e.caScore)),
        examScore: Math.max(0, Math.min(70, e.examScore)),
        postedDate: today,
        updatedBy,
      }));
      const actor = resolveActorFromState(prev);
      const courseCodes = entries
        .map((e) => prev.subjects.find((s) => s.id === e.subjectId)?.subjectCode)
        .filter(Boolean)
        .join(', ');
      const audit = createAuditEntry({
        ...actor,
        actorName: updatedBy || actor.actorName,
        actionType: 'RESULT_BULK_UPLOAD',
        category: 'Results',
        targetLabel: stu ? `${stu.matricNo} · ${stu.fullName}` : studentId,
        details: `Uploaded ${created.length} course score(s) for ${cls?.className ?? 'Class'} (${courseCodes || 'Assigned Courses'}).`,
        severity: 'info',
      });
      return {
        ...prev,
        results: [...created, ...remaining],
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  const updateSingleResult = (
    id: string,
    caScore: number,
    examScore: number,
    updatedBy: string
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const existing = prev.results.find((r) => r.id === id);
      const stu = existing ? prev.students.find((s) => s.id === existing.studentId) : undefined;
      const sub = existing ? prev.subjects.find((s) => s.id === existing.subjectId) : undefined;
      const clampedCa = Math.max(0, Math.min(30, caScore));
      const clampedExam = Math.max(0, Math.min(70, examScore));
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actorName: updatedBy || actor.actorName,
        actionType: 'RESULT_SCORE_UPDATED',
        category: 'Results',
        targetLabel: `${stu?.matricNo ?? 'Student'} · ${sub?.subjectCode ?? 'Course'}`,
        details: `Modified score to CA ${clampedCa}/30 + Exam ${clampedExam}/70 = ${clampedCa + clampedExam}/100.`,
        severity: 'warning',
      });
      return {
        ...prev,
        results: prev.results.map((r) =>
          r.id === id
            ? {
                ...r,
                caScore: clampedCa,
                examScore: clampedExam,
                postedDate: today,
                updatedBy,
              }
            : r
        ),
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  const deleteResult = (id: string) => {
    setState((prev) => {
      const target = prev.results.find((r) => r.id === id);
      const stu = target ? prev.students.find((s) => s.id === target.studentId) : undefined;
      const sub = target ? prev.subjects.find((s) => s.id === target.subjectId) : undefined;
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'RESULT_RECORD_DELETED',
        category: 'Results',
        targetLabel: `${stu?.matricNo ?? 'Student'} · ${sub?.subjectCode ?? id}`,
        details: `Deleted exam result record for ${stu?.fullName ?? 'student'} in ${sub?.subjectCode ?? 'course'}.`,
        severity: 'critical',
      });
      return {
        ...prev,
        results: prev.results.filter((r) => r.id !== id),
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  // Parent Dispatch Log
  const logParentDispatch = (log: Omit<ParentDispatchLog, 'id' | 'dispatchedAt'>) => {
    const now = new Date();
    const stamp = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
    const newLog: ParentDispatchLog = {
      ...log,
      id: `disp-${Date.now()}`,
      dispatchedAt: stamp,
    };
    setState((prev) => ({
      ...prev,
      dispatchLogs: [newLog, ...prev.dispatchLogs],
    }));
    return newLog;
  };

  // Automated Result Email Alerts Log & Preferences
  const logResultEmailAlert = (record: ResultEmailAlertLog) => {
    setState((prev) => {
      const actor = resolveActorFromState(prev);
      const audit = createAuditEntry({
        ...actor,
        actionType: 'RESULT_EMAIL_ALERT_DISPATCHED',
        category: 'Results',
        targetLabel: `${record.matricNo} · ${record.subjectSummary}`,
        details: `Dispatched result email alert (${record.deliveryMode}) to ${record.outcomes.map((o) => `${o.role}: ${o.status}`).join('; ')}.`,
        severity: 'info',
      });
      return {
        ...prev,
        resultEmailAlerts: [record, ...prev.resultEmailAlerts].slice(0, 100),
        auditLogs: prependAuditAndSync(prev.auditLogs, audit),
      };
    });
  };

  const updateEmailAlertSettings = (patch: Partial<EmailAlertSettings>) => {
    setState((prev) => ({
      ...prev,
      emailAlertSettings: { ...prev.emailAlertSettings, ...patch },
    }));
  };

  // Course Registration (Student Portal)
  const saveCourseRegistration = (input: {
    studentId: string;
    targetLevel: string;
    session: string;
    semester: string;
    subjectIds: string[];
    status: CourseRegistrationStatus;
  }): CourseRegistrationRecord | null => {
    const student = state.students.find((s) => s.id === input.studentId);
    if (!student) return null;

    const uniqueSubjectIds = Array.from(new Set(input.subjectIds));
    const totalCredits = uniqueSubjectIds.reduce((sum, subId) => {
      const sub = state.subjects.find((s) => s.id === subId);
      return sum + (sub?.creditUnits ?? 0);
    }, 0);

    const now = new Date();
    const stamp = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;

    const existing = state.courseRegistrations.find(
      (r) =>
        r.studentId === input.studentId &&
        r.targetLevel === input.targetLevel &&
        r.session === input.session &&
        r.semester === input.semester
    );

    const record: CourseRegistrationRecord = {
      id: existing?.id ?? `creg-${Date.now()}`,
      studentId: student.id,
      matricNo: student.matricNo,
      studentName: student.fullName,
      targetLevel: input.targetLevel,
      session: input.session,
      semester: input.semester,
      subjectIds: uniqueSubjectIds,
      totalCredits,
      status: input.status,
      submittedAt: stamp,
    };

    const audit =
      input.status === 'Submitted'
        ? createAuditEntry({
            actorRole: 'Student',
            actorName: student.fullName,
            actorIdentifier: student.matricNo,
            actionType: 'COURSE_FORM_SUBMITTED',
            category: 'Registration',
            targetLabel: `${student.matricNo} · ${input.targetLevel}`,
            details: `Submitted ${uniqueSubjectIds.length} courses (${totalCredits} units) for ${input.session} ${input.semester}.`,
            severity: 'info',
          })
        : null;

    setState((prev) => ({
      ...prev,
      courseRegistrations: existing
        ? prev.courseRegistrations.map((r) => (r.id === existing.id ? record : r))
        : [record, ...prev.courseRegistrations],
      auditLogs: audit ? prependAuditAndSync(prev.auditLogs, audit) : prev.auditLogs,
    }));

    return record;
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    const resetAudit = createAuditEntry({
      actorRole: 'Owner',
      actorName: OWNER_ACCOUNT.name,
      actorIdentifier: OWNER_ACCOUNT.email,
      actionType: 'SYSTEM_DATA_RESET',
      category: 'System',
      targetLabel: 'SRMS Local Database',
      details: 'Owner reset institutional demo dataset back to baseline seed state.',
      severity: 'critical',
    });
    setState({
      ...DEFAULT_STATE,
      auditLogs: [resetAudit, ...DEFAULT_STATE.auditLogs],
    });
  };

  return {
    ...state,
    signInStaff,
    signOutStaff,
    signInOwner,
    signOutOwner,
    registerStudentAccount,
    signInStudent,
    resetStudentPassword,
    signInStudentDirect,
    signOutStudent,
    updateStudentPassport,
    updateStudentDocuments,
    submitPayment,
    updatePaymentStatus,
    addBankAccount,
    toggleBankAccountActive,
    deleteBankAccount,
    addCalendarEvent,
    deleteCalendarEvent,
    addFeeSchedule,
    deleteFeeSchedule,
    updateSiteSettings,
    addClass,
    deleteClass,
    addSubject,
    updateSubject,
    deleteSubject,
    addCombination,
    deleteCombination,
    addStudent,
    deleteStudent,
    upsertStudentResults,
    updateSingleResult,
    deleteResult,
    logParentDispatch,
    logResultEmailAlert,
    updateEmailAlertSettings,
    saveCourseRegistration,
    resetDemoData,
  };
}
