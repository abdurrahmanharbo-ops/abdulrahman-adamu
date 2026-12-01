import { jsPDF } from 'jspdf';
import { SiteSettings, Student, Subject } from '../types/srms';

export type StudyMaterialType =
  | 'Lecture Slides'
  | 'Study Guide'
  | 'Lab Manual & Past Questions';

export interface StudyMaterialItem {
  id: string;
  subjectId: string;
  courseCode: string;
  courseTitle: string;
  materialType: StudyMaterialType;
  title: string;
  moduleRange: string;
  lecturer: string;
  updatedAt: string;
  pageCount: number;
  fileSizeLabel: string;
  summary: string;
  keyTopics: string[];
  practicePrompt: string;
}

interface CourseSyllabusPreset {
  lecturer: string;
  slidesTitle: string;
  slidesTopics: string[];
  guideTitle: string;
  guideTopics: string[];
  labTitle: string;
  labTopics: string[];
}

const COURSE_SYLLABUS_PRESETS: Record<string, CourseSyllabusPreset> = {
  'CSC 101': {
    lecturer: 'Dr. Alhassan Adamu',
    slidesTitle: 'Computing Foundations, Binary Logic & Von Neumann Architecture',
    slidesTopics: [
      'Evolution of Digital Computers & Allied Health Informatics Applications',
      'Number Systems: Binary, Octal, Hexadecimal & Two’s Complement Arithmetic',
      'Von Neumann Stored-Program Architecture: ALU, Control Unit & Memory Hierarchy',
      'Operating System Fundamentals, File Management & Process Scheduling',
    ],
    guideTitle: 'CSC 101 Mid-Semester Study Handout & Logic Gates Summary',
    guideTopics: [
      'Truth Tables for AND, OR, NOT, NAND, NOR, and XOR Logic Gates',
      'Character Encoding Standards: ASCII, UTF-8, and Unicode',
      'Memory Tiers: CPU Registers, L1/L2 Cache, RAM, and NVMe Storage',
    ],
    labTitle: 'CSC 101 Practical Workbook & Past Exam Questions',
    labTopics: [
      'Worked Binary-to-Hexadecimal Conversion Exercises (20 Problems)',
      'Structured Past CA & Examination Revision Questions with Solutions',
    ],
  },
  'CSC 102': {
    lecturer: 'Dr. Isah Muhammad',
    slidesTitle: 'Algorithmic Problem Solving, Flowcharts & Pseudocode Design',
    slidesTopics: [
      'Decomposition, Abstraction, and Pattern Recognition in Problem Solving',
      'Standard Flowchart Symbols & Control Structures (Sequence, Selection, Iteration)',
      'Tracing Loop Invariants, Dry-Run Tables & Asymptotic Time Complexity Basics',
      'Searching & Sorting Foundations: Linear Search, Binary Search & Bubble Sort',
    ],
    guideTitle: 'CSC 102 Pseudocode Patterns & Dry-Run Revision Guide',
    guideTopics: [
      'Writing Unambiguous Pseudocode for Iterative & Recursive Algorithms',
      'Common Off-by-One Loop Errors and Boundary Condition Verification',
      'Step-by-Step Trace Tables for Student Result Grading Algorithms',
    ],
    labTitle: 'CSC 102 Algorithm Tracing Exercises & Past Papers',
    labTopics: [
      'Flowcharting Clinic: GPA Calculator & Fee Clearance Decision Trees',
      'Solved Past Examination Algorithm Design Questions',
    ],
  },
  'CSC 104': {
    lecturer: 'Dr. Isah Muhammad',
    slidesTitle: 'Structured Programming Concepts, Functions & Modular Design',
    slidesTopics: [
      'Variables, Strong Typing, Scope Rules & Expression Evaluation',
      'Modular Decomposition with Functions, Parameters & Return Contracts',
      'One-Dimensional Arrays, Strings & Records for Student Data Processing',
      'Defensive Input Validation & Structured File Input/Output Streams',
    ],
    guideTitle: 'CSC 104 Structured Coding Reference & Debugging Notes',
    guideTopics: [
      'Pass-by-Value vs Pass-by-Reference Semantics',
      'Unit Testing Functions with Boundary Inputs',
    ],
    labTitle: 'CSC 104 Coding Practical Sheets & Past Exam Bank',
    labTopics: [
      '10 Structured Console Programs for Campus Record Management',
      'Past CA & Semester Exam Code-Tracing Problems',
    ],
  },
  'MTH 101': {
    lecturer: 'Mal. Ibrahim Garba',
    slidesTitle: 'Sets, Real Numbers, Functions & Algebraic Foundations',
    slidesTopics: [
      'Set Operations, Venn Diagrams & Cardinality Proofs',
      'Mathematical Induction & Binomial Theorem Expansions',
      'Polynomial Equations, Partial Fractions & Complex Numbers',
      'Trigonometric Identities & Circular Functions',
    ],
    guideTitle: 'MTH 101 Formula Sheet & Worked Proof Compendium',
    guideTopics: [
      'Induction Base Case & Inductive Step Templates',
      'Complex Number Polar Form & De Moivre’s Theorem',
    ],
    labTitle: 'MTH 101 Problem Sets & Past Examination Solutions',
    labTopics: [
      '40 Graded Algebra & Induction Tutorial Problems',
      '2023–2025 First Semester Examination Solutions',
    ],
  },
  'GST 101': {
    lecturer: 'Hajiya Zainab Umar',
    slidesTitle: 'Academic Writing, Technical Comprehension & Citation Standards',
    slidesTopics: [
      'Reading Comprehension Strategies for Scientific & Medical Literature',
      'Paragraph Unity, Topic Sentences & Formal Academic Register',
      'APA / IEEE Referencing Styles for Undergraduate Thesis Writing',
      'Oral Presentation & Seminar Defense Communication Skills',
    ],
    guideTitle: 'GST 101 Grammar, Punctuation & Thesis Style Pocket Guide',
    guideTopics: [
      'Avoiding Ambiguity in Technical Reports and Lab Documentation',
      'Citation Checklist for Computing and Health Sciences Projects',
    ],
    labTitle: 'GST 101 Comprehension Drills & Past Exam Questions',
    labTopics: [
      'Sample Academic Essays & Abstract Editing Worksheets',
      'Multiple-Choice & Essay Past Examination Bank',
    ],
  },
};

export function buildStudyMaterialsForCourses(courses: Subject[]): StudyMaterialItem[] {
  const items: StudyMaterialItem[] = [];

  courses.forEach((course) => {
    const preset = COURSE_SYLLABUS_PRESETS[course.subjectCode.toUpperCase()];
    const lecturer = preset?.lecturer ?? 'Dr. Alhassan Adamu';

    items.push({
      id: `mat-${course.id}-slides`,
      subjectId: course.id,
      courseCode: course.subjectCode,
      courseTitle: course.subjectName,
      materialType: 'Lecture Slides',
      title: preset?.slidesTitle ?? `${course.subjectName} — Core Lecture Slide Deck`,
      moduleRange: 'Weeks 1 – 6',
      lecturer,
      updatedAt: course.updateDate || '2026-11-15',
      pageCount: 18,
      fileSizeLabel: '1.4 MB PDF',
      summary: `Official departmental lecture slides covering core syllabus foundations, diagrams, and worked examples for ${course.subjectCode}.`,
      keyTopics: preset?.slidesTopics ?? [
        `Foundational Concepts and Terminology in ${course.subjectName}`,
        `Core Analytical Models and Departmental Workflow Integration`,
        `Applied Case Studies at JSUMAHS Majia`,
        `Mid-Semester Review & Problem Solving Walkthrough`,
      ],
      practicePrompt: `Review all key definitions in ${course.subjectCode} and complete the end-of-module comprehension questions before CA week.`,
    });

    items.push({
      id: `mat-${course.id}-guide`,
      subjectId: course.id,
      courseCode: course.subjectCode,
      courseTitle: course.subjectName,
      materialType: 'Study Guide',
      title: preset?.guideTitle ?? `${course.subjectCode} Condensed Study Guide & Notes`,
      moduleRange: 'Weeks 7 – 10',
      lecturer,
      updatedAt: course.updateDate || '2026-11-18',
      pageCount: 12,
      fileSizeLabel: '920 KB PDF',
      summary: `Concise revision notes, definitions, and structured summaries prepared for ${course.subjectCode} (${course.creditUnits} credit units).`,
      keyTopics: preset?.guideTopics ?? [
        `Key Theorems, Definitions & Conceptual Checklists for ${course.subjectName}`,
        `Step-by-Step Worked Examples for Continuous Assessment (30 Marks)`,
        `Common Pitfalls & Examiner Marking Guide Notes`,
      ],
      practicePrompt: `Summarize each topic in one paragraph and verify all worked examples without consulting the answer key.`,
    });

    items.push({
      id: `mat-${course.id}-lab`,
      subjectId: course.id,
      courseCode: course.subjectCode,
      courseTitle: course.subjectName,
      materialType: 'Lab Manual & Past Questions',
      title: preset?.labTitle ?? `${course.subjectCode} Tutorial Exercises & Past Exam Bank`,
      moduleRange: 'Revision & Exam Prep',
      lecturer,
      updatedAt: course.updateDate || '2026-11-22',
      pageCount: 14,
      fileSizeLabel: '1.1 MB PDF',
      summary: `Practical exercises, lab tasks, and past semester examination questions with marking hints for ${course.subjectCode}.`,
      keyTopics: preset?.labTopics ?? [
        `Hands-On Departmental Practical & Tutorial Exercises for ${course.subjectName}`,
        `Past Examination Questions & Structured Solution Outlines`,
      ],
      practicePrompt: `Attempt the past examination questions under a timed 45-minute mock session.`,
    });
  });

  return items;
}

export function buildStudyMaterialPdfDoc(params: {
  material: StudyMaterialItem;
  student: Student;
  siteSettings: SiteSettings;
}): { doc: jsPDF; fileName: string } {
  const { material, student, siteSettings } = params;
  const isSlides = material.materialType === 'Lecture Slides';
  const doc = new jsPDF({
    orientation: isSlides ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = isSlides ? 297 : 210;
  const pageHeight = isSlides ? 210 : 297;
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  // Page 1: Cover / Title Slide
  doc.setFillColor(2, 6, 23); // slate-950
  doc.rect(0, 0, pageWidth, 42, 'F');
  doc.setFillColor(4, 120, 87); // emerald-700
  doc.rect(0, 42, pageWidth, 3, 'F');

  doc.setTextColor(167, 243, 208);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(siteSettings.universityName.toUpperCase(), margin, 14);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.text(`${material.courseCode} — ${material.courseTitle}`, margin, 25);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `${siteSettings.departmentName}  |  ${material.materialType}  |  ${material.moduleRange}`,
    margin,
    34
  );

  let y = 58;
  doc.setTextColor(29, 78, 216); // blue-700
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(material.materialType.toUpperCase(), margin, y);

  y += 8;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(material.title, contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 7 + 6;

  // Metadata Box
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('LECTURER / INSTRUCTOR', margin + 5, y + 7);
  doc.text('ISSUED TO STUDENT', margin + contentWidth * 0.42, y + 7);
  doc.text('ACADEMIC SESSION', margin + contentWidth * 0.76, y + 7);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(material.lecturer, margin + 5, y + 14.5);
  doc.text(`${student.fullName} (${student.matricNo})`, margin + contentWidth * 0.42, y + 14.5);
  doc.text(
    `${siteSettings.currentSession} (${siteSettings.currentSemester})`,
    margin + contentWidth * 0.76,
    y + 14.5
  );

  y += 34;

  // Overview
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(4, 120, 87);
  doc.text('Module Overview & Study Objectives', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(material.summary, contentWidth);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 5.5 + 8;

  // Structured Topics / Slides Breakdown
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    isSlides ? 'Slide Deck Topics Covered' : 'Key Study Sections & Outline',
    margin,
    y
  );
  y += 7;

  material.keyTopics.forEach((topic, idx) => {
    if (y > pageHeight - 36) {
      doc.addPage();
      y = 22;
    }

    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, y, contentWidth, 16, 2, 2, 'FD');

    doc.setFillColor(29, 78, 216);
    doc.roundedRect(margin + 3, y + 3.5, 16, 9, 1.5, 1.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(`0${idx + 1}`, margin + 11, y + 9.5, { align: 'center' });

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(topic.slice(0, 95), margin + 23, y + 9.5);

    y += 19;
  });

  if (y > pageHeight - 38) {
    doc.addPage();
    y = 22;
  } else {
    y += 4;
  }

  // Practice Prompt Box
  doc.setDrawColor(167, 243, 208);
  doc.setFillColor(236, 253, 245);
  doc.roundedRect(margin, y, contentWidth, 20, 2, 2, 'FD');

  doc.setTextColor(6, 95, 70);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('RECOMMENDED STUDENT STUDY TASK', margin + 5, y + 7);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const promptLines = doc.splitTextToSize(material.practicePrompt, contentWidth - 10);
  doc.text(promptLines, margin + 5, y + 13.5);

  // Footer
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.text(
    `JSUMAHS Majia SRMS Study Pack · ${material.courseCode} · Updated ${material.updatedAt}`,
    margin,
    pageHeight - 10
  );

  const safeTitle = material.materialType.replaceAll(/[^a-zA-Z0-9]+/g, '_');
  const safeCode = material.courseCode.replaceAll(/\s+/g, '_');
  const fileName = `${safeCode}_${safeTitle}.pdf`;
  return { doc, fileName };
}

export function generateStudyMaterialPreview(params: {
  material: StudyMaterialItem;
  student: Student;
  siteSettings: SiteSettings;
}): { blobUrl: string; fileName: string } {
  const { doc, fileName } = buildStudyMaterialPdfDoc(params);
  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);
  return { blobUrl, fileName };
}

export function downloadStudyMaterialPdf(params: {
  material: StudyMaterialItem;
  student: Student;
  siteSettings: SiteSettings;
}): string {
  const { doc, fileName } = buildStudyMaterialPdfDoc(params);
  doc.save(fileName);
  return fileName;
}
