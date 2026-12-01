import {
  calculateGrade,
  EmailDeliveryMode,
  formatClassLabel,
  getAcademicStanding,
  ResultEmailAlertLog,
  ResultRecord,
  SiteSettings,
  Student,
  StudentClass,
  Subject,
} from '../types/srms';

export interface EmailAlertConfigStatus {
  transportMode: EmailDeliveryMode;
  configured: boolean;
  senderAddress: string;
}

export interface DispatchResultAlertInput {
  student: Student;
  studentClass?: StudentClass;
  entries: Array<{
    subjectId: string;
    caScore: number;
    examScore: number;
  }>;
  allStudentResults: ResultRecord[];
  subjects: Subject[];
  siteSettings: SiteSettings;
  uploadedBy: string;
  triggerType: 'bulk-upload' | 'single-update' | 'manual-resend';
  sendToStudent: boolean;
  sendToParent: boolean;
}

export async function fetchEmailAlertConfig(): Promise<EmailAlertConfigStatus> {
  try {
    const res = await fetch('/api/alerts/config', {
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as EmailAlertConfigStatus;
  } catch {
    return {
      transportMode: 'sandbox-outbox',
      configured: false,
      senderAddress: 'JSUMAHS Majia SRMS <noreply@jsumahsm.edu.ng>',
    };
  }
}

function computeGpaFromEntries(
  entries: Array<{ subjectId: string; caScore: number; examScore: number }>,
  subjects: Subject[]
): string {
  let totalUnits = 0;
  let totalPoints = 0;

  entries.forEach((entry) => {
    const sub = subjects.find((s) => s.id === entry.subjectId);
    const units = sub?.creditUnits ?? 3;
    const total = Math.max(0, Math.min(100, entry.caScore + entry.examScore));
    const gradeInfo = calculateGrade(total);
    totalUnits += units;
    totalPoints += units * gradeInfo.point;
  });

  if (totalUnits === 0) return '0.00';
  return (totalPoints / totalUnits).toFixed(2);
}

export async function dispatchResultUploadEmailAlert(
  input: DispatchResultAlertInput
): Promise<
  { ok: true; record: ResultEmailAlertLog } | { ok: false; error: string }
> {
  if (!input.sendToStudent && !input.sendToParent) {
    return { ok: false, error: 'Both Student and Parent alert recipients are disabled.' };
  }
  if (input.entries.length === 0) {
    return { ok: false, error: 'No course scores to include in email alert.' };
  }

  const entryPayload = input.entries.map((entry) => {
    const sub = input.subjects.find((s) => s.id === entry.subjectId);
    return {
      subjectCode: sub?.subjectCode ?? 'COURSE',
      subjectName: sub?.subjectName ?? 'Departmental Course',
      creditUnits: sub?.creditUnits ?? 3,
      caScore: Math.max(0, Math.min(30, Math.round(entry.caScore))),
      examScore: Math.max(0, Math.min(70, Math.round(entry.examScore))),
    };
  });

  // Compute Term GPA from the uploaded class entries (or fallback to current entries)
  const termGpa = computeGpaFromEntries(input.entries, input.subjects);

  // Compute Cumulative CGPA across all recorded results including the uploaded entries
  const mergedResults = [...input.allStudentResults];
  input.entries.forEach((entry) => {
    const idx = mergedResults.findIndex(
      (r) =>
        r.studentId === input.student.id &&
        r.subjectId === entry.subjectId &&
        (!input.studentClass || r.classId === input.studentClass.id)
    );
    if (idx >= 0) {
      mergedResults[idx] = {
        ...mergedResults[idx],
        caScore: entry.caScore,
        examScore: entry.examScore,
      };
    } else {
      mergedResults.push({
        id: `tmp-${entry.subjectId}`,
        studentId: input.student.id,
        classId: input.studentClass?.id ?? input.student.classId,
        subjectId: entry.subjectId,
        caScore: entry.caScore,
        examScore: entry.examScore,
        postedDate: new Date().toISOString().slice(0, 10),
        updatedBy: input.uploadedBy,
      });
    }
  });

  const cumulativeGpa = computeGpaFromEntries(mergedResults, input.subjects);
  const standing = getAcademicStanding(Number(cumulativeGpa));

  try {
    const response = await fetch('/api/alerts/result-upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        studentId: input.student.id,
        studentName: input.student.fullName,
        matricNo: input.student.matricNo,
        studentEmail: input.student.email,
        parentName: input.student.parentName,
        parentEmail: input.student.parentEmail,
        classLabel: input.studentClass
          ? formatClassLabel(input.studentClass)
          : input.siteSettings.currentSemester,
        session: input.studentClass?.session ?? input.siteSettings.currentSession,
        semester: input.studentClass?.classSemester ?? input.siteSettings.currentSemester,
        universityName: input.siteSettings.universityName,
        departmentName: input.siteSettings.departmentName,
        uploadedBy: input.uploadedBy,
        triggerType: input.triggerType,
        sendToStudent: input.sendToStudent,
        sendToParent: input.sendToParent,
        gpa: termGpa,
        cgpa: cumulativeGpa,
        standing,
        entries: entryPayload,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      record?: ResultEmailAlertLog;
      error?: string;
    };

    if (!response.ok || !data.ok || !data.record) {
      return {
        ok: false,
        error: data.error || `Email dispatch failed (HTTP ${response.status}).`,
      };
    }

    return { ok: true, record: data.record };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Network error communicating with the SRMS email alert service.',
    };
  }
}

export function summarizeAlertOutcomes(record: ResultEmailAlertLog): string {
  if (record.outcomes.length === 0) return 'No recipients configured.';
  return record.outcomes
    .map((o) => `${o.role} (${o.recipientEmail}): ${o.status}`)
    .join(' · ');
}
