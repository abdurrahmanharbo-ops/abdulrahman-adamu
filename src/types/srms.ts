export type AppView =
  | 'overview'
  | 'login'
  | 'student-portal'
  | 'staff-dashboard'
  | 'owner-portal'
  | 'research-paper'
  | 'defense-deck';

export type StaffRole = 'HOD' | 'Lecturer';

export interface StaffUser {
  id: string;
  name: string;
  role: StaffRole;
  email: string;
  department: string;
}

export interface StudentClass {
  id: string;
  className: string; // e.g., "100 Level", "200 Level"
  classSemester: string; // e.g., "First Semester", "Second Semester"
  section: string; // e.g., "A", "B"
  session: string; // e.g., "2025/2026"
  createdAt: string;
}

export type CourseRequirementCategory = 'Core' | 'Required' | 'GST' | 'Elective';

export interface Subject {
  id: string;
  subjectName: string;
  subjectCode: string;
  creditUnits: number;
  level?: string; // e.g., "100 Level", "200 Level", "300 Level", "400 Level"
  semester?: 'First Semester' | 'Second Semester';
  category?: CourseRequirementCategory;
  prerequisiteCode?: string;
  creationDate: string;
  updateDate: string;
}

export interface SubjectCombination {
  id: string;
  classId: string;
  subjectId: string;
}

export type CourseRegistrationStatus = 'Draft' | 'Submitted';

export interface CourseRegistrationRecord {
  id: string;
  studentId: string;
  matricNo: string;
  studentName: string;
  targetLevel: string;
  session: string;
  semester: string;
  subjectIds: string[];
  totalCredits: number;
  status: CourseRegistrationStatus;
  submittedAt: string;
}

export interface DepartmentalLevelRequirement {
  level: string;
  minUnits: number;
  maxUnits: number;
  minElectiveCourses: number;
  summary: string;
}

export type StudentDocumentType =
  | 'primary_certificate'
  | 'ssce_certificate'
  | 'passport'
  | 'national_id';

export interface StudentDocumentRecord {
  docType: StudentDocumentType;
  label: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  storagePath: string;
  downloadUrl: string;
  storageProvider: 'firebase-storage' | 'local-session';
  uploadedAt: string;
}

export type StudentDocumentsMap = Partial<Record<StudentDocumentType, StudentDocumentRecord>>;

export interface Student {
  id: string;
  fullName: string;
  matricNo: string;
  email: string;
  parentName: string;
  parentEmail: string;
  gender: 'Male' | 'Female';
  dob: string;
  classId: string;
  regDate: string;
  portalPassword?: string;
  passportPhoto?: string;
  passportSizeLabel?: string;
  documents?: StudentDocumentsMap;
}

export type CalendarCategory =
  | 'Registration'
  | 'Payment'
  | 'ID Card'
  | 'Lectures'
  | 'Examination'
  | 'Holiday';

export interface AcademicCalendarEvent {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  session: string;
  semester: string;
  category: CalendarCategory;
  description: string;
}

export type PaymentStatus = 'Verified' | 'Pending Verification' | 'Rejected';

export type PaymentMethod =
  | 'Remita RRR'
  | 'Debit Card'
  | 'Bank Transfer'
  | 'University Bursary Teller';

export interface FeeSchedule {
  id: string;
  title: string;
  amountNaira: number;
  description: string;
  requiredForResult: boolean;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  purpose: string;
  branch: string;
  isActive: boolean;
}

export interface PaymentRecord {
  id: string;
  studentId: string;
  matricNo: string;
  studentName: string;
  feeId: string;
  feeTitle: string;
  session: string;
  semester: string;
  amountNaira: number;
  paymentMethod: PaymentMethod;
  bankAccountId?: string;
  bankDetails?: string;
  referenceCode: string;
  status: PaymentStatus;
  paidAt: string;
  verifiedBy?: string;
}

export interface SiteSettings {
  universityName: string;
  departmentName: string;
  currentSession: string;
  currentSemester: string;
  allowStudentSelfRegistration: boolean;
}

export interface ResultRecord {
  id: string;
  studentId: string;
  classId: string;
  subjectId: string;
  caScore: number; // 0 - 30
  examScore: number; // 0 - 70
  postedDate: string;
  updatedBy: string;
}

export interface ParentDispatchLog {
  id: string;
  studentId: string;
  matricNo: string;
  parentEmail: string;
  dispatchedAt: string;
  dispatchedBy: string;
  gpa: string;
}

export type EmailDeliveryMode = 'resend' | 'smtp' | 'sandbox-outbox';

export interface ResultAlertRecipientOutcome {
  role: 'Student' | 'Parent / Guardian';
  recipientName: string;
  recipientEmail: string;
  status: 'Sent' | 'Queued (Sandbox Outbox)' | 'Skipped (Invalid Email)' | 'Failed';
  messageId?: string;
  error?: string;
}

export interface ResultEmailAlertLog {
  id: string;
  createdAt: string;
  studentId: string;
  studentName: string;
  matricNo: string;
  classLabel: string;
  subjectSummary: string;
  gpa: string;
  uploadedBy: string;
  triggerType: 'bulk-upload' | 'single-update' | 'manual-resend';
  deliveryMode: EmailDeliveryMode;
  subjectLine: string;
  htmlPreview: string;
  textPreview: string;
  outcomes: ResultAlertRecipientOutcome[];
}

export interface EmailAlertSettings {
  autoNotifyOnUpload: boolean;
  notifyStudent: boolean;
  notifyParent: boolean;
}

export type AuditActorRole = 'Owner' | 'HOD' | 'Lecturer' | 'Student' | 'System';

export type AuditCategory =
  | 'Registration'
  | 'Results'
  | 'Accounts'
  | 'Payments'
  | 'Curriculum'
  | 'System';

export type AuditSeverity = 'info' | 'warning' | 'critical';

export interface SystemAuditLogEntry {
  id: string;
  timestamp: string;
  actorRole: AuditActorRole;
  actorName: string;
  actorIdentifier: string;
  actionType: string;
  category: AuditCategory;
  targetLabel: string;
  details: string;
  severity: AuditSeverity;
  cloudSynced?: boolean;
}

export interface GradeInfo {
  grade: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  point: number;
  remark: 'Distinction' | 'Credit' | 'Merit' | 'Pass' | 'Marginal Pass' | 'Carryover';
  passed: boolean;
}

export function calculateGrade(totalScore: number): GradeInfo {
  const clamped = Math.max(0, Math.min(100, Math.round(totalScore)));
  if (clamped >= 70) {
    return { grade: 'A', point: 5.0, remark: 'Distinction', passed: true };
  }
  if (clamped >= 60) {
    return { grade: 'B', point: 4.0, remark: 'Credit', passed: true };
  }
  if (clamped >= 50) {
    return { grade: 'C', point: 3.0, remark: 'Merit', passed: true };
  }
  if (clamped >= 45) {
    return { grade: 'D', point: 2.0, remark: 'Pass', passed: true };
  }
  if (clamped >= 40) {
    return { grade: 'E', point: 1.0, remark: 'Marginal Pass', passed: true };
  }
  return { grade: 'F', point: 0.0, remark: 'Carryover', passed: false };
}

export function getAcademicStanding(gpa: number): string {
  if (gpa >= 4.5) return 'First Class Honours';
  if (gpa >= 3.5) return 'Second Class Upper';
  if (gpa >= 2.4) return 'Second Class Lower';
  if (gpa >= 1.5) return 'Third Class';
  if (gpa >= 1.0) return 'Pass';
  return 'Academic Probation';
}

export function formatClassLabel(c: StudentClass): string {
  return `${c.className} · ${c.classSemester} · Section ${c.section}`;
}
