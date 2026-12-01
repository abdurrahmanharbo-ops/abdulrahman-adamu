import { jsPDF } from 'jspdf';
import {
  CourseRegistrationRecord,
  SiteSettings,
  Student,
  Subject,
} from '../types/srms';

export interface CourseFormPdfPayload {
  student: Student;
  registration: CourseRegistrationRecord;
  courses: Subject[];
  siteSettings: SiteSettings;
}

export function downloadCourseRegistrationPdf(payload: CourseFormPdfPayload): string {
  const { student, registration, courses, siteSettings } = payload;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 14;

  // Institutional Top Header Band
  doc.setFillColor(6, 78, 59); // #064e3b emerald-900
  doc.rect(margin, y, contentWidth, 26, 'F');

  doc.setTextColor(167, 243, 208);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(siteSettings.universityName.toUpperCase(), margin + 5, y + 7);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14.5);
  doc.text('OFFICIAL SEMESTER COURSE REGISTRATION FORM', margin + 5, y + 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `${siteSettings.departmentName}  |  ${registration.targetLevel} · ${registration.semester} (${registration.session})`,
    margin + 5,
    y + 21
  );

  y += 32;

  // Student Biodata Box
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 28, 2, 2, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('STUDENT FULL NAME', margin + 4, y + 6);
  doc.text('MATRICULATION NUMBER', margin + 74, y + 6);
  doc.text('TARGET LEVEL', margin + 134, y + 6);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(student.fullName.slice(0, 34), margin + 4, y + 11.5);
  doc.text(student.matricNo, margin + 74, y + 11.5);
  doc.text(registration.targetLevel, margin + 134, y + 11.5);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('SESSION & SEMESTER', margin + 4, y + 18.5);
  doc.text('REGISTRATION STATUS', margin + 74, y + 18.5);
  doc.text('TOTAL REGISTERED UNITS', margin + 134, y + 18.5);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`${registration.session} · ${registration.semester}`, margin + 4, y + 24);
  if (registration.status === 'Submitted') {
    doc.setTextColor(4, 120, 87);
  } else {
    doc.setTextColor(180, 83, 9);
  }
  doc.text(registration.status.toUpperCase(), margin + 74, y + 24);
  doc.setTextColor(15, 23, 42);
  doc.text(`${registration.totalCredits} Credit Units`, margin + 134, y + 24);

  y += 34;

  // Courses Table Header
  const cols = [
    { label: 'S/N', x: margin + 2, align: 'left' as const },
    { label: 'CODE', x: margin + 12, align: 'left' as const },
    { label: 'COURSE TITLE', x: margin + 35, align: 'left' as const },
    { label: 'REQUIREMENT', x: margin + 128, align: 'left' as const },
    { label: 'LEVEL', x: margin + 156, align: 'left' as const },
    { label: 'UNITS', x: margin + contentWidth - 2, align: 'right' as const },
  ];

  const drawTableHeader = (topY: number) => {
    doc.setFillColor(15, 23, 42);
    doc.rect(margin, topY, contentWidth, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    cols.forEach((col) => {
      doc.text(col.label, col.x, topY + 5.3, { align: col.align });
    });
    return topY + 8;
  };

  y = drawTableHeader(y);

  courses.forEach((course, index) => {
    if (y > 240) {
      doc.addPage();
      y = 18;
      y = drawTableHeader(y);
    }

    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, contentWidth, 8.2, 'F');
    }
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 8.2, margin + contentWidth, y + 8.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(String(index + 1), cols[0].x, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(course.subjectCode, cols[1].x, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.text(course.subjectName.slice(0, 44), cols[2].x, y + 5.5);
    doc.text(course.category ?? 'Required', cols[3].x, y + 5.5);
    doc.text(course.level ?? registration.targetLevel, cols[4].x, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.text(String(course.creditUnits), cols[5].x, y + 5.5, { align: 'right' });

    y += 8.2;
  });

  // Total Footer Row
  doc.setFillColor(236, 253, 245);
  doc.rect(margin, y, contentWidth, 9, 'F');
  doc.setDrawColor(167, 243, 208);
  doc.rect(margin, y, contentWidth, 9, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(6, 95, 70);
  doc.text(`TOTAL REGISTERED COURSES: ${courses.length}`, margin + 4, y + 6);
  doc.text(`${registration.totalCredits} Credit Units`, cols[5].x, y + 6, { align: 'right' });

  y += 22;
  if (y > 250) {
    doc.addPage();
    y = 24;
  }

  // Signature Lines
  doc.setDrawColor(148, 163, 184);
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);

  const sigWidth = 52;
  const sigPositions = [margin, margin + 65, margin + 130];
  const sigLabels = ['Student Signature & Date', 'Level Academic Advisor', 'HOD, Computer Science'];

  sigPositions.forEach((sx, idx) => {
    doc.line(sx, y + 12, sx + sigWidth, y + 12);
    doc.text(sigLabels[idx], sx, y + 17);
  });

  y += 26;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Submitted on ${registration.submittedAt} via ${siteSettings.universityName} SRMS Portal.`,
    margin,
    y
  );

  const fileName = `${student.matricNo.replaceAll('/', '_')}_${registration.targetLevel.replaceAll(' ', '')}_${registration.semester.replaceAll(' ', '_')}_Course_Form.pdf`;
  doc.save(fileName);
  return fileName;
}
