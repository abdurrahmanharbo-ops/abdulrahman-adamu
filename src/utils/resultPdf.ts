import { jsPDF } from 'jspdf';
import { GradeInfo, ResultRecord, SiteSettings, Student, StudentClass, Subject } from '../types/srms';

export interface PdfTranscriptRow {
  record: ResultRecord;
  subject?: Subject;
  units: number;
  total: number;
  gradeInfo: GradeInfo;
  qualityPoint: number;
}

export interface PdfResultExportPayload {
  student: Student;
  studentClass?: StudentClass;
  siteSettings: SiteSettings;
  rows: PdfTranscriptRow[];
  totalCredits: number;
  earnedCredits: number;
  passedCount: number;
  failedCount: number;
  formattedGpa: string;
  formattedCgpa: string;
  standing: string;
  scopeLabel: string;
}

export function buildStudentTranscriptDoc(payload: PdfResultExportPayload): {
  doc: jsPDF;
  fileName: string;
} {
  const {
    student,
    studentClass,
    siteSettings,
    rows,
    totalCredits,
    earnedCredits,
    passedCount,
    failedCount,
    formattedGpa,
    formattedCgpa,
    standing,
    scopeLabel,
  } = payload;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 14;

  // Institutional Top Header Band
  doc.setFillColor(2, 6, 23); // slate-950
  doc.rect(margin, y, contentWidth, 25, 'F');
  doc.setFillColor(4, 120, 87); // emerald-700 accent strip
  doc.rect(margin, y + 25, contentWidth, 2.5, 'F');

  doc.setTextColor(167, 243, 208); // emerald-200
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(siteSettings.universityName.toUpperCase(), margin + 5, y + 7);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14.5);
  doc.text('FORMAL ACADEMIC TRANSCRIPT', margin + 5, y + 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `${siteSettings.departmentName}  |  ${scopeLabel}`,
    margin + 5,
    y + 21
  );

  y += 33;

  // Student Biodata Box
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.setFillColor(248, 250, 252); // slate-50
  doc.roundedRect(margin, y, contentWidth, 30, 2, 2, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('STUDENT FULL NAME', margin + 4, y + 6);
  doc.text('MATRICULATION NUMBER', margin + 72, y + 6);
  doc.text('CLASS / LEVEL', margin + 130, y + 6);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(student.fullName.slice(0, 34), margin + 4, y + 11.5);
  doc.text(student.matricNo, margin + 72, y + 11.5);
  doc.text(
    studentClass ? `${studentClass.className} (Sec ${studentClass.section})` : 'Computer Science',
    margin + 130,
    y + 11.5
  );

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('ACADEMIC SESSION', margin + 4, y + 19);
  doc.text('STUDENT EMAIL', margin + 72, y + 19);
  doc.text('DATE ISSUED', margin + 130, y + 19);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(studentClass?.session ?? siteSettings.currentSession, margin + 4, y + 24.5);
  doc.text(student.email.slice(0, 30), margin + 72, y + 24.5);
  doc.text(new Date().toISOString().slice(0, 10), margin + 130, y + 24.5);

  y += 36;

  // Table Columns Layout
  const cols = [
    { label: 'S/N', x: margin + 2, align: 'left' as const },
    { label: 'CODE', x: margin + 12, align: 'left' as const },
    { label: 'COURSE TITLE', x: margin + 33, align: 'left' as const },
    { label: 'UNITS', x: margin + 109, align: 'right' as const },
    { label: 'CA', x: margin + 122, align: 'right' as const },
    { label: 'EXAM', x: margin + 135, align: 'right' as const },
    { label: 'TOTAL', x: margin + 149, align: 'right' as const },
    { label: 'GRADE', x: margin + 162, align: 'right' as const },
    { label: 'STATUS', x: margin + contentWidth - 2, align: 'right' as const },
  ];

  const drawTableHeader = (topY: number) => {
    doc.setFillColor(15, 23, 42); // slate-900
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

  if (rows.length === 0) {
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentWidth, 16, 'S');
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(
      'No examination results have been recorded for this student yet.',
      pageWidth / 2,
      y + 9.5,
      { align: 'center' }
    );
    y += 22;
  } else {
    rows.forEach((row, index) => {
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

      const courseTitle = (row.subject?.subjectName ?? 'Course').slice(0, 38);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text(String(index + 1), cols[0].x, y + 5.5);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(row.subject?.subjectCode ?? 'N/A', cols[1].x, y + 5.5);

      doc.setFont('helvetica', 'normal');
      doc.text(courseTitle, cols[2].x, y + 5.5);
      doc.text(String(row.units), cols[3].x, y + 5.5, { align: 'right' });
      doc.text(String(row.record.caScore), cols[4].x, y + 5.5, { align: 'right' });
      doc.text(String(row.record.examScore), cols[5].x, y + 5.5, { align: 'right' });

      doc.setFont('helvetica', 'bold');
      doc.text(String(row.total), cols[6].x, y + 5.5, { align: 'right' });
      doc.text(row.gradeInfo.grade, cols[7].x, y + 5.5, { align: 'right' });

      if (row.gradeInfo.passed) {
        doc.setTextColor(4, 120, 87); // emerald-700
      } else {
        doc.setTextColor(185, 28, 28); // red-700
      }
      doc.text(row.gradeInfo.passed ? 'Pass' : 'Carryover', cols[8].x, y + 5.5, {
        align: 'right',
      });

      y += 8.2;
    });

    y += 8;
  }

  if (y > 218) {
    doc.addPage();
    y = 18;
  }

  // Performance & CGPA Summary Panel
  doc.setDrawColor(167, 243, 208);
  doc.setFillColor(236, 253, 245); // emerald-50
  doc.roundedRect(margin, y, contentWidth, 28, 2, 2, 'FD');

  const summaryCols = [
    { label: 'UNITS (EARNED / ATTEMPTED)', value: `${earnedCredits} / ${totalCredits}` },
    { label: 'PASSED / CARRYOVER', value: `${passedCount} / ${failedCount}` },
    { label: 'SEMESTER GPA', value: `${formattedGpa} / 5.00` },
    { label: 'CUMULATIVE CGPA', value: `${formattedCgpa} / 5.00`, highlight: true },
    { label: 'ACADEMIC STANDING', value: standing },
  ];

  const colW = contentWidth / summaryCols.length;
  summaryCols.forEach((item, i) => {
    const cx = margin + 4 + i * colW;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(71, 85, 105);
    doc.text(item.label, cx, y + 8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(item.highlight ? 11.5 : 9.5);
    if (item.highlight) {
      doc.setTextColor(6, 95, 70);
    } else {
      doc.setTextColor(15, 23, 42);
    }
    doc.text(item.value, cx, y + 18);
  });

  y += 35;

  // Grading Scale & Official Verification Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, margin + contentWidth, y);
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text('UNIVERSITY 5.00 GRADING SCALE:', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(
    'A: 70-100 (5.0)   B: 60-69 (4.0)   C: 50-59 (3.0)   D: 45-49 (2.0)   E: 40-44 (1.0)   F: 0-39 (0.0)',
    margin,
    y + 5
  );

  y += 18;
  doc.setDrawColor(148, 163, 184);
  doc.line(margin, y, margin + 52, y);
  doc.line(margin + 65, y, margin + 117, y);
  doc.line(margin + 130, y, margin + contentWidth, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Head of Department (HOD)', margin, y + 4.5);
  doc.text('Departmental Exam Officer', margin + 65, y + 4.5);
  doc.text('Academic Registrar', margin + 130, y + 4.5);

  y += 12;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Generated from the Automated Student Result Management System (${siteSettings.universityName}). Valid for official academic verification.`,
    margin,
    y
  );

  const fileName = `${student.matricNo.replaceAll('/', '_')}_Academic_Transcript.pdf`;
  return { doc, fileName };
}

export function generateStudentTranscriptPreview(payload: PdfResultExportPayload): {
  blobUrl: string;
  fileName: string;
} {
  const { doc, fileName } = buildStudentTranscriptDoc(payload);
  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);
  return { blobUrl, fileName };
}

export function downloadStudentResultsPdf(payload: PdfResultExportPayload): string {
  const { doc, fileName } = buildStudentTranscriptDoc(payload);
  doc.save(fileName);
  return fileName;
}
