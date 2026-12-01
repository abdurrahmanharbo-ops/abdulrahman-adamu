import { jsPDF } from 'jspdf';
import {
  PaymentRecord,
  SiteSettings,
  Student,
  StudentClass,
  Subject,
} from '../types/srms';

function tryAddPassportImage(
  doc: jsPDF,
  dataUrl: string | undefined,
  x: number,
  y: number,
  w: number,
  h: number
) {
  if (!dataUrl) return false;
  try {
    const format = dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
    doc.addImage(dataUrl, format, x, y, w, h);
    return true;
  } catch {
    return false;
  }
}

export function downloadStudentIdCardPdf(params: {
  student: Student;
  studentClass?: StudentClass;
  siteSettings: SiteSettings;
  qrDataUrl?: string;
}): string {
  const { student, studentClass, siteSettings, qrDataUrl } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const margin = 16;
  const cardWidth = 178;
  const cardHeight = 96;
  let y = 20;

  // Document Title
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('OFFICIAL STUDENT IDENTITY CARD (PRINTABLE COPY)', margin, 14);

  // FRONT OF ID CARD
  doc.setDrawColor(15, 23, 42);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin, y, cardWidth, cardHeight, 4, 4, 'FD');

  // Header Strip (Black + Emerald)
  doc.setFillColor(2, 6, 23); // slate-950
  doc.rect(margin, y, cardWidth, 24, 'F');
  doc.setFillColor(4, 120, 87); // emerald-700 accent bar
  doc.rect(margin, y + 24, cardWidth, 3, 'F');

  doc.setTextColor(110, 231, 183);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('FEDERAL REPUBLIC OF NIGERIA · JIGAWA STATE', margin + 6, y + 8);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11.5);
  doc.text(siteSettings.universityName.toUpperCase(), margin + 6, y + 15.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(siteSettings.departmentName, margin + 6, y + 21);

  // Passport Photo Box
  const photoX = margin + 8;
  const photoY = y + 34;
  const photoW = 34;
  const photoH = 42;
  doc.setDrawColor(148, 163, 184);
  doc.setFillColor(241, 245, 249);
  doc.rect(photoX, photoY, photoW, photoH, 'FD');

  const added = tryAddPassportImage(
    doc,
    student.passportPhoto,
    photoX + 0.5,
    photoY + 0.5,
    photoW - 1,
    photoH - 1
  );
  if (!added) {
    doc.setTextColor(6, 78, 59);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    const initials = student.fullName
      .split(' ')
      .slice(0, 2)
      .map((n) => n[0])
      .join('')
      .toUpperCase();
    doc.text(initials, photoX + photoW / 2, photoY + 23, { align: 'center' });
  }

  // Student Details (Front)
  const infoX = photoX + photoW + 8;
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('STUDENT FULL NAME', infoX, y + 38);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(student.fullName.toUpperCase(), infoX, y + 44.5);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('MATRICULATION NUMBER', infoX, y + 54);
  doc.text('ACADEMIC LEVEL', infoX + 64, y + 54);

  doc.setTextColor(4, 120, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(student.matricNo, infoX, y + 60);

  doc.setTextColor(15, 23, 42);
  doc.text(studentClass?.className ?? 'Computer Science', infoX + 64, y + 60);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('ACADEMIC SESSION', infoX, y + 70);
  doc.text('ID CLEARANCE STATUS', infoX + 64, y + 70);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(studentClass?.session ?? siteSettings.currentSession, infoX, y + 75.5);

  doc.setTextColor(29, 78, 216);
  doc.text('VERIFIED & PRINT CLEARED', infoX + 64, y + 75.5);

  // Front Card Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(margin + 6, y + 84, margin + cardWidth - 6, y + 84);
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Holder Email: ${student.email}`, margin + 6, y + 90);
  doc.text(`Card Serial: ${student.id.toUpperCase()}`, margin + cardWidth - 6, y + 90, {
    align: 'right',
  });

  // BACK OF ID CARD
  y += cardHeight + 16;
  doc.setDrawColor(15, 23, 42);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, cardWidth, cardHeight, 4, 4, 'FD');

  doc.setFillColor(29, 78, 216); // blue-700 header strip
  doc.rect(margin, y, cardWidth, 16, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('IDENTITY VERIFICATION & EMERGENCY CONTACT (BACK)', margin + 6, y + 10);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('GENDER', margin + 8, y + 26);
  doc.text('DATE OF BIRTH', margin + 62, y + 26);
  doc.text('REGISTRATION DATE', margin + 120, y + 26);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(student.gender, margin + 8, y + 32);
  doc.text(student.dob, margin + 62, y + 32);
  doc.text(student.regDate, margin + 120, y + 32);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('PARENT / EMERGENCY GUARDIAN', margin + 8, y + 44);
  doc.text('GUARDIAN EMAIL', margin + 96, y + 44);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(student.parentName, margin + 8, y + 50);
  doc.text(student.parentEmail, margin + 96, y + 50);

  const noticeWidth = qrDataUrl ? cardWidth - 48 : cardWidth - 16;
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin + 8, y + 58, noticeWidth, 22, 2, 2, 'FD');
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    `Property of ${siteSettings.universityName}. If found, return`,
    margin + 12,
    y + 66
  );
  doc.text(
    `promptly to ${siteSettings.departmentName}, Majia, Jigawa State.`,
    margin + 12,
    y + 72
  );

  if (qrDataUrl) {
    const qrX = margin + cardWidth - 36;
    const qrY = y + 55;
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(qrX, qrY, 28, 28, 2, 2, 'FD');
    try {
      doc.addImage(qrDataUrl, 'PNG', qrX + 1.5, qrY + 1.5, 25, 25);
    } catch {
      // Ignore QR embed failures
    }
  }

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(7.5);
  doc.text('Registrar / Student Affairs Signature: _______________________', margin + 8, y + 89);
  doc.text(`Generated: ${new Date().toISOString().slice(0, 10)}`, margin + cardWidth - 8, y + 89, {
    align: 'right',
  });

  const fileName = `${student.matricNo.replaceAll('/', '_')}_Student_ID_Card.pdf`;
  doc.save(fileName);
  return fileName;
}

export function downloadExamClearanceCardPdf(params: {
  student: Student;
  studentClass?: StudentClass;
  courses: Subject[];
  siteSettings: SiteSettings;
  isTuitionVerified: boolean;
}): string {
  const { student, studentClass, courses, siteSettings, isTuitionVerified } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 14;

  // Header
  doc.setFillColor(2, 6, 23);
  doc.rect(margin, y, contentWidth, 26, 'F');
  doc.setTextColor(96, 165, 250);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(siteSettings.universityName.toUpperCase(), margin + 5, y + 7);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('EXAMINATION HALL ADMIT & CLEARANCE CARD', margin + 5, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `${siteSettings.departmentName} · ${siteSettings.currentSession} (${siteSettings.currentSemester})`,
    margin + 5,
    y + 21.5
  );

  y += 32;

  // Biodata + Passport Photo
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 34, 2, 2, 'FD');

  const pX = margin + contentWidth - 30;
  const pY = y + 3;
  doc.setDrawColor(148, 163, 184);
  doc.setFillColor(255, 255, 255);
  doc.rect(pX, pY, 26, 28, 'FD');
  const hasPhoto = tryAddPassportImage(doc, student.passportPhoto, pX + 0.5, pY + 0.5, 25, 27);
  if (!hasPhoto) {
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('PASSPORT', pX + 13, pY + 15, { align: 'center' });
  }

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(7.5);
  doc.text('CANDIDATE FULL NAME', margin + 4, y + 7);
  doc.text('MATRICULATION NO', margin + 82, y + 7);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(student.fullName, margin + 4, y + 12.5);
  doc.text(student.matricNo, margin + 82, y + 12.5);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('CLASS / LEVEL', margin + 4, y + 21);
  doc.text('BURSARY CLEARANCE STATUS', margin + 82, y + 21);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    studentClass ? `${studentClass.className} · Sec ${studentClass.section}` : 'Computer Science',
    margin + 4,
    y + 27
  );
  if (isTuitionVerified) {
    doc.setTextColor(4, 120, 87);
    doc.text('CLEARED FOR EXAMINATIONS', margin + 82, y + 27);
  } else {
    doc.setTextColor(180, 83, 9);
    doc.text('PENDING BURSARY CLEARANCE', margin + 82, y + 27);
  }

  y += 40;

  // Registered / Eligible Courses Table
  doc.setFillColor(4, 120, 87);
  doc.rect(margin, y, contentWidth, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('S/N', margin + 3, y + 5.5);
  doc.text('CODE', margin + 14, y + 5.5);
  doc.text('COURSE TITLE', margin + 38, y + 5.5);
  doc.text('UNITS', margin + 132, y + 5.5);
  doc.text('INVIGILATOR SIGN', margin + contentWidth - 3, y + 5.5, { align: 'right' });
  y += 8;

  courses.forEach((course, idx) => {
    if (y > 255) {
      doc.addPage();
      y = 18;
    }
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, contentWidth, 8, 'F');
    }
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 8, margin + contentWidth, y + 8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(String(idx + 1), margin + 3, y + 5.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(course.subjectCode, margin + 14, y + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.text(course.subjectName.slice(0, 48), margin + 38, y + 5.5);
    doc.text(String(course.creditUnits), margin + 135, y + 5.5);
    doc.text('______________', margin + contentWidth - 3, y + 5.5, { align: 'right' });
    y += 8;
  });

  y += 14;
  doc.setDrawColor(100, 116, 139);
  doc.line(margin, y, margin + 52, y);
  doc.line(margin + 65, y, margin + 117, y);
  doc.line(margin + 130, y, margin + contentWidth, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text("Student's Signature", margin, y + 4.5);
  doc.text('HOD Stamp & Signature', margin + 65, y + 4.5);
  doc.text('Chief Examiner / Clearance', margin + 130, y + 4.5);

  const fileName = `${student.matricNo.replaceAll('/', '_')}_Exam_Admit_Card.pdf`;
  doc.save(fileName);
  return fileName;
}

export function downloadPaymentReceiptPdf(params: {
  student: Student;
  payment: PaymentRecord;
  siteSettings: SiteSettings;
}): string {
  const { student, payment, siteSettings } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 16;
  const contentWidth = 210 - margin * 2;
  let y = 18;

  doc.setFillColor(2, 6, 23);
  doc.rect(margin, y, contentWidth, 24, 'F');
  doc.setTextColor(110, 231, 183);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(siteSettings.universityName.toUpperCase(), margin + 5, y + 7);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13.5);
  doc.text('OFFICIAL BURSARY FEE PAYMENT RECEIPT', margin + 5, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Reference: ${payment.referenceCode}  |  Date: ${payment.paidAt}`, margin + 5, y + 21);

  y += 32;
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 72, 2, 2, 'FD');

  const rows: Array<[string, string]> = [
    ['Student Full Name', student.fullName],
    ['Matriculation Number', student.matricNo],
    ['Fee Category', payment.feeTitle],
    ['Session & Semester', `${payment.session} · ${payment.semester}`],
    ['Payment Channel', payment.paymentMethod],
    ['Bank Account / Details', payment.bankDetails || 'Electronic / Remita RRR Channel'],
    ['Amount Paid', `NGN ${payment.amountNaira.toLocaleString()}`],
    ['Verification Status', payment.status],
    ['Verified By', payment.verifiedBy || 'Awaiting Bursary / Owner Confirmation'],
  ];

  let rowY = y + 9;
  rows.forEach(([label, val]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label, margin + 5, rowY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(val, margin + 62, rowY);
    rowY += 7;
  });

  y += 86;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Note: Keep this official bursary receipt for Departmental Clearance and Student ID Card issuance.',
    margin,
    y
  );

  const fileName = `${student.matricNo.replaceAll('/', '_')}_Receipt_${payment.referenceCode}.pdf`;
  doc.save(fileName);
  return fileName;
}

export function downloadBiodataClearancePdf(params: {
  student: Student;
  studentClass?: StudentClass;
  siteSettings: SiteSettings;
  formattedCgpa: string;
  standing: string;
  totalVerifiedPaid: number;
}): string {
  const { student, studentClass, siteSettings, formattedCgpa, standing, totalVerifiedPaid } =
    params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 14;
  const contentWidth = 210 - margin * 2;
  let y = 14;

  doc.setFillColor(4, 120, 87);
  doc.rect(margin, y, contentWidth, 24, 'F');
  doc.setTextColor(209, 250, 229);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(siteSettings.universityName.toUpperCase(), margin + 5, y + 7);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('STUDENT BIODATA & DEPARTMENTAL CLEARANCE FORM', margin + 5, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `${siteSettings.departmentName} · ${siteSettings.currentSession}`,
    margin + 5,
    y + 21
  );

  y += 32;

  // Passport box top-right
  const photoX = margin + contentWidth - 34;
  doc.setDrawColor(148, 163, 184);
  doc.setFillColor(248, 250, 252);
  doc.rect(photoX, y, 34, 40, 'FD');
  const added = tryAddPassportImage(doc, student.passportPhoto, photoX + 0.5, y + 0.5, 33, 39);
  if (!added) {
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('PASSPORT', photoX + 17, y + 21, { align: 'center' });
  }

  const biodataRows: Array<[string, string]> = [
    ['Full Name', student.fullName],
    ['Matriculation Number', student.matricNo],
    ['Student Email', student.email],
    ['Gender / Date of Birth', `${student.gender}  |  ${student.dob}`],
    ['Academic Class', studentClass ? `${studentClass.className} (${studentClass.classSemester})` : 'Computer Science'],
    ['Parent / Guardian', `${student.parentName} (${student.parentEmail})`],
    ['Cumulative CGPA', `${formattedCgpa} / 5.00 (${standing})`],
    ['Verified Fee Payments', `NGN ${totalVerifiedPaid.toLocaleString()}`],
  ];

  let rowY = y + 5;
  biodataRows.forEach(([label, value]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(label, margin, rowY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(value, margin + 45, rowY);
    rowY += 8;
  });

  y = rowY + 14;
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 42, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('OFFICIAL CLEARANCE ATTESTATION SIGNATURES', margin + 5, y + 8);

  doc.setDrawColor(100, 116, 139);
  doc.line(margin + 5, y + 28, margin + 58, y + 28);
  doc.line(margin + 66, y + 28, margin + 119, y + 28);
  doc.line(margin + 127, y + 28, margin + contentWidth - 5, y + 28);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Student Signature & Date', margin + 5, y + 34);
  doc.text('Level Coordinator / Advisor', margin + 66, y + 34);
  doc.text('Head of Department (HOD)', margin + 127, y + 34);

  const fileName = `${student.matricNo.replaceAll('/', '_')}_Biodata_Clearance_Form.pdf`;
  doc.save(fileName);
  return fileName;
}
