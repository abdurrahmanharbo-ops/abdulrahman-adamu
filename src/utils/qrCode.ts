import QRCode from 'qrcode';
import { SiteSettings, Student, StudentClass } from '../types/srms';

export function buildStudentQrPayload(params: {
  student: Student;
  studentClass?: StudentClass;
  siteSettings: SiteSettings;
}): string {
  const { student, studentClass, siteSettings } = params;
  return JSON.stringify({
    institution: siteSettings.universityName,
    department: siteSettings.departmentName,
    studentId: student.id,
    fullName: student.fullName,
    matricNo: student.matricNo,
    level: studentClass?.className ?? 'Computer Science',
    session: studentClass?.session ?? siteSettings.currentSession,
    email: student.email,
  });
}

export async function generateStudentQrDataUrl(params: {
  student: Student;
  studentClass?: StudentClass;
  siteSettings: SiteSettings;
}): Promise<string> {
  const payload = buildStudentQrPayload(params);
  return QRCode.toDataURL(payload, {
    width: 240,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#020617',
      light: '#ffffff',
    },
  });
}
