import {
  AcademicCalendarEvent,
  BankAccount,
  CourseRegistrationRecord,
  DepartmentalLevelRequirement,
  FeeSchedule,
  ParentDispatchLog,
  PaymentRecord,
  ResultRecord,
  SiteSettings,
  StaffUser,
  Student,
  StudentClass,
  Subject,
  SubjectCombination,
} from '../types/srms';

export const PROJECT_METADATA = {
  title:
    'Design and Implementation of Student Result Management System: A Case Study of Jigawa State University of Medical and Allied Health Science Majia',
  shortTitle: 'Student Result Management System (SRMS)',
  author: 'Abdurrahman Adamu',
  matricNo: '23/SCC/COM/0020',
  supervisor: 'Dr. Alhassan Adamu',
  lecturerAck: 'Dr. Isah Muhammad',
  department: 'Department of Computer Science',
  school: 'School of Undergraduate / Postgraduate Diploma',
  institution: 'Jigawa State University of Medical and Allied Health Science Majia',
  caseStudy: 'Department of Computer Science, Jigawa State University of Medical and Allied Health Science Majia',
  date: 'November 2026',
  stack: ['Python 3.2', 'Django 4.4', 'HTML5', 'CSS3', 'JavaScript', 'MySQL 8.2'],
  methodology: 'Prototyping SDLC Model',
};

export const OWNER_ACCOUNT = {
  name: 'Abdurrahman Adamu',
  acceptedNames: ['Abdurrahman Adamu', 'Abdulrahman Adamu'],
  title: 'Website Owner & System Administrator',
  email: 'abdurrahmanharbo@gmail.com',
  legacyEmail: 'owner@jsumahsm-srms.ng',
  passcode: 'owner2026',
};

export const INITIAL_SITE_SETTINGS: SiteSettings = {
  universityName: 'Jigawa State University of Medical and Allied Health Science Majia',
  departmentName: 'Department of Computer Science',
  currentSession: '2025/2026',
  currentSemester: 'First Semester',
  allowStudentSelfRegistration: true,
};

export const INITIAL_FEE_SCHEDULES: FeeSchedule[] = [
  {
    id: 'fee-tuition',
    title: 'Tuition & Academic Fee',
    amountNaira: 185000,
    description: 'Full semester undergraduate tuition and academic facility charge.',
    requiredForResult: true,
  },
  {
    id: 'fee-exam',
    title: 'Examination & Result Processing Fee',
    amountNaira: 15000,
    description: 'Semester examination registration and automated SRMS result processing.',
    requiredForResult: true,
  },
  {
    id: 'fee-id-card',
    title: 'Student ID Card Fee',
    amountNaira: 2500,
    description: 'Official Student Identity Card biometric capture & PDF print clearance.',
    requiredForResult: false,
  },
  {
    id: 'fee-dept',
    title: 'Departmental Levy (Computer Science)',
    amountNaira: 7500,
    description: 'Computer Science laboratory access and NACOSS departmental dues.',
    requiredForResult: false,
  },
  {
    id: 'fee-transcript',
    title: 'Transcript & Clearance Fee',
    amountNaira: 10000,
    description: 'Official stamped academic transcript and parent verification dispatch.',
    requiredForResult: false,
  },
];

export const INITIAL_CALENDAR_EVENTS: AcademicCalendarEvent[] = [
  {
    id: 'cal-1',
    title: 'Online Portal Registration & Passport Upload',
    date: '2026-11-02',
    endDate: '2026-11-20',
    session: '2025/2026',
    semester: 'First Semester',
    category: 'Registration',
    description: 'New and returning students register on SRMS and upload passport photographs (max 10 MB).',
  },
  {
    id: 'cal-2',
    title: 'Student ID Card Payment & Issuance Window',
    date: '2026-11-10',
    endDate: '2026-12-05',
    session: '2025/2026',
    semester: 'First Semester',
    category: 'ID Card',
    description: 'Pay the ₦2,500 Student ID Card Fee to unlock digital ID card printing and exam hall clearance.',
  },
  {
    id: 'cal-3',
    title: 'Tuition & Examination Fee Payment Deadline',
    date: '2026-11-29',
    session: '2025/2026',
    semester: 'First Semester',
    category: 'Payment',
    description: 'Final day to register Tuition and Exam Processing payments into designated University bank accounts.',
  },
  {
    id: 'cal-4',
    title: 'Continuous Assessment (CA) & Practicals Week',
    date: '2026-12-07',
    endDate: '2026-12-14',
    session: '2025/2026',
    semester: 'First Semester',
    category: 'Lectures',
    description: 'Departmental 30-mark CA tests and Python/MySQL practical evaluations across 100L–400L.',
  },
  {
    id: 'cal-5',
    title: 'First Semester Examinations Commence',
    date: '2026-12-18',
    endDate: '2026-12-30',
    session: '2025/2026',
    semester: 'First Semester',
    category: 'Examination',
    description: 'Verified Student ID Card required at all examination venues at JSUMAHS Majia.',
  },
  {
    id: 'cal-6',
    title: 'Mid-Session Break & Public Holiday',
    date: '2027-01-01',
    endDate: '2027-01-10',
    session: '2025/2026',
    semester: 'First Semester',
    category: 'Holiday',
    description: 'University semester break prior to Second Semester resumption.',
  },
  {
    id: 'cal-7',
    title: 'SRMS Result Publication & Parent PDF Dispatch',
    date: '2027-01-15',
    session: '2025/2026',
    semester: 'First Semester',
    category: 'Examination',
    description: 'HOD approval of GPA sheets, student portal release, and parent email transcript dispatch.',
  },
];

export const INITIAL_BANK_ACCOUNTS: BankAccount[] = [
  {
    id: 'bank-jaiz',
    bankName: 'Jaiz Bank Plc',
    accountName: 'JSUMAHS Majia — Tuition & Bursary Revenue',
    accountNumber: '0014829301',
    purpose: 'Tuition & Academic Fees',
    branch: 'Dutse / Majia Branch, Jigawa State',
    isActive: true,
  },
  {
    id: 'bank-zenith',
    bankName: 'Zenith Bank Plc',
    accountName: 'JSUMAHS Majia — Exam & SRMS Processing',
    accountNumber: '1019482756',
    purpose: 'Examination & Result Processing Fee',
    branch: 'Hadejia Road Branch, Jigawa State',
    isActive: true,
  },
  {
    id: 'bank-firstbank',
    bankName: 'First Bank of Nigeria',
    accountName: 'JSUMAHS Majia — Computer Science Dept',
    accountNumber: '2038471920',
    purpose: 'Departmental Levy & Lab Dues',
    branch: 'Kiyawa / Dutse Main Branch',
    isActive: true,
  },
  {
    id: 'bank-access',
    bankName: 'Access Bank Plc',
    accountName: 'JSUMAHS Majia — Transcript & Clearance',
    accountNumber: '0783920145',
    purpose: 'Transcript & Clearance Fee',
    branch: 'Dutse Central Branch',
    isActive: true,
  },
  {
    id: 'bank-uba',
    bankName: 'United Bank for Africa (UBA)',
    accountName: 'JSUMAHS Majia — Remita / TSA Collection',
    accountNumber: '1029384751',
    purpose: 'All General Student Fees',
    branch: 'Dutse Treasury Branch',
    isActive: true,
  },
  {
    id: 'bank-gtb',
    bankName: 'Guaranty Trust Bank (GTBank)',
    accountName: 'JSUMAHS Majia — ICT & Portal Account',
    accountNumber: '0491827365',
    purpose: 'ICT Registration & Student ID Card Fee',
    branch: 'Kano / Jigawa Regional Desk',
    isActive: true,
  },
];

export const INITIAL_STAFF_ACCOUNTS: StaffUser[] = [
  {
    id: 'staff-hod',
    name: 'Dr. Alhassan Adamu',
    role: 'HOD',
    email: 'hod.csc@jsumahsm.edu.ng',
    department: 'Computer Science',
  },
  {
    id: 'staff-lec',
    name: 'Dr. Isah Muhammad',
    role: 'Lecturer',
    email: 'isah.muhammad@jsumahsm.edu.ng',
    department: 'Computer Science',
  },
];

export const INITIAL_CLASSES: StudentClass[] = [
  {
    id: 'cls-100-1',
    className: '100 Level',
    classSemester: 'First Semester',
    section: 'A',
    session: '2025/2026',
    createdAt: '2026-01-12',
  },
  {
    id: 'cls-200-1',
    className: '200 Level',
    classSemester: 'First Semester',
    section: 'A',
    session: '2025/2026',
    createdAt: '2026-01-12',
  },
  {
    id: 'cls-300-2',
    className: '300 Level',
    classSemester: 'Second Semester',
    section: 'A',
    session: '2025/2026',
    createdAt: '2026-01-14',
  },
  {
    id: 'cls-400-1',
    className: '400 Level',
    classSemester: 'First Semester',
    section: 'A',
    session: '2025/2026',
    createdAt: '2026-01-15',
  },
];

export const DEPARTMENTAL_LEVEL_REQUIREMENTS: DepartmentalLevelRequirement[] = [
  {
    level: '100 Level',
    minUnits: 12,
    maxUnits: 24,
    minElectiveCourses: 1,
    summary:
      'Foundational computing, mathematics, and compulsory General Studies (GST). All Core courses must be registered before adding electives.',
  },
  {
    level: '200 Level',
    minUnits: 12,
    maxUnits: 24,
    minElectiveCourses: 1,
    summary:
      'Intermediate programming, discrete mathematics, digital hardware, and statistics. Carryover courses from 100L take registration priority.',
  },
  {
    level: '300 Level',
    minUnits: 12,
    maxUnits: 24,
    minElectiveCourses: 1,
    summary:
      'Core systems engineering (Databases, Web/Django, OS, Data Structures) plus entrepreneurship and specialized computing electives.',
  },
  {
    level: '400 Level',
    minUnits: 12,
    maxUnits: 24,
    minElectiveCourses: 1,
    summary:
      'Final-year honours curriculum covering Software Engineering, AI, Security, Research Project/Seminar, and advanced technical electives.',
  },
];

export const INITIAL_SUBJECTS: Subject[] = [
  // 100 Level - First Semester
  {
    id: 'sub-csc101',
    subjectName: 'Introduction to Computer Science',
    subjectCode: 'CSC 101',
    creditUnits: 3,
    level: '100 Level',
    semester: 'First Semester',
    category: 'Core',
    creationDate: '2026-01-12',
    updateDate: '2026-02-01',
  },
  {
    id: 'sub-csc102',
    subjectName: 'Problem Solving & Algorithms',
    subjectCode: 'CSC 102',
    creditUnits: 3,
    level: '100 Level',
    semester: 'First Semester',
    category: 'Core',
    creationDate: '2026-01-12',
    updateDate: '2026-02-01',
  },
  {
    id: 'sub-mth101',
    subjectName: 'Elementary Mathematics I',
    subjectCode: 'MTH 101',
    creditUnits: 3,
    level: '100 Level',
    semester: 'First Semester',
    category: 'Required',
    creationDate: '2026-01-12',
    updateDate: '2026-02-01',
  },
  {
    id: 'sub-gst101',
    subjectName: 'Communication in English I',
    subjectCode: 'GST 101',
    creditUnits: 2,
    level: '100 Level',
    semester: 'First Semester',
    category: 'GST',
    creationDate: '2026-01-12',
    updateDate: '2026-02-01',
  },
  {
    id: 'sub-phy101',
    subjectName: 'General Physics for Computing',
    subjectCode: 'PHY 101',
    creditUnits: 3,
    level: '100 Level',
    semester: 'First Semester',
    category: 'Elective',
    creationDate: '2026-01-12',
    updateDate: '2026-02-01',
  },

  // 100 Level - Second Semester (Upcoming for 100L First Sem students)
  {
    id: 'sub-csc104',
    subjectName: 'Structured Programming Concepts',
    subjectCode: 'CSC 104',
    creditUnits: 3,
    level: '100 Level',
    semester: 'Second Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 102',
    creationDate: '2026-01-12',
    updateDate: '2026-02-01',
  },
  {
    id: 'sub-csc106',
    subjectName: 'Computer Hardware & Maintenance',
    subjectCode: 'CSC 106',
    creditUnits: 3,
    level: '100 Level',
    semester: 'Second Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 101',
    creationDate: '2026-01-12',
    updateDate: '2026-02-01',
  },
  {
    id: 'sub-mth102',
    subjectName: 'Elementary Mathematics II (Calculus)',
    subjectCode: 'MTH 102',
    creditUnits: 3,
    level: '100 Level',
    semester: 'Second Semester',
    category: 'Required',
    prerequisiteCode: 'MTH 101',
    creationDate: '2026-01-12',
    updateDate: '2026-02-01',
  },
  {
    id: 'sub-gst102',
    subjectName: 'Nigerian Peoples, Culture & Logic',
    subjectCode: 'GST 102',
    creditUnits: 2,
    level: '100 Level',
    semester: 'Second Semester',
    category: 'GST',
    creationDate: '2026-01-12',
    updateDate: '2026-02-01',
  },
  {
    id: 'sub-sta102',
    subjectName: 'Descriptive Statistics for Informatics',
    subjectCode: 'STA 102',
    creditUnits: 3,
    level: '100 Level',
    semester: 'Second Semester',
    category: 'Elective',
    creationDate: '2026-01-12',
    updateDate: '2026-02-01',
  },
  {
    id: 'sub-csc108',
    subjectName: 'Office Productivity & Cloud Tools',
    subjectCode: 'CSC 108',
    creditUnits: 2,
    level: '100 Level',
    semester: 'Second Semester',
    category: 'Elective',
    creationDate: '2026-01-12',
    updateDate: '2026-02-01',
  },

  // 200 Level - First Semester
  {
    id: 'sub-csc201',
    subjectName: 'Computer Programming I (Python)',
    subjectCode: 'CSC 201',
    creditUnits: 3,
    level: '200 Level',
    semester: 'First Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 102',
    creationDate: '2026-01-13',
    updateDate: '2026-02-04',
  },
  {
    id: 'sub-csc203',
    subjectName: 'Discrete Structures',
    subjectCode: 'CSC 203',
    creditUnits: 3,
    level: '200 Level',
    semester: 'First Semester',
    category: 'Core',
    prerequisiteCode: 'MTH 101',
    creationDate: '2026-01-13',
    updateDate: '2026-02-04',
  },
  {
    id: 'sub-csc205',
    subjectName: 'Digital Logic Design',
    subjectCode: 'CSC 205',
    creditUnits: 2,
    level: '200 Level',
    semester: 'First Semester',
    category: 'Core',
    creationDate: '2026-01-13',
    updateDate: '2026-02-04',
  },
  {
    id: 'sub-gst201',
    subjectName: 'Peace Studies & Conflict Resolution',
    subjectCode: 'GST 201',
    creditUnits: 2,
    level: '200 Level',
    semester: 'First Semester',
    category: 'GST',
    creationDate: '2026-01-13',
    updateDate: '2026-02-04',
  },

  // 200 Level - Second Semester (Upcoming for 200L First Sem students)
  {
    id: 'sub-csc202',
    subjectName: 'Object-Oriented Programming II (Python)',
    subjectCode: 'CSC 202',
    creditUnits: 3,
    level: '200 Level',
    semester: 'Second Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 201',
    creationDate: '2026-01-13',
    updateDate: '2026-02-04',
  },
  {
    id: 'sub-csc204',
    subjectName: 'Computer Architecture & Organization',
    subjectCode: 'CSC 204',
    creditUnits: 3,
    level: '200 Level',
    semester: 'Second Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 205',
    creationDate: '2026-01-13',
    updateDate: '2026-02-04',
  },
  {
    id: 'sub-csc206',
    subjectName: 'File Processing & Information Systems',
    subjectCode: 'CSC 206',
    creditUnits: 3,
    level: '200 Level',
    semester: 'Second Semester',
    category: 'Core',
    creationDate: '2026-01-13',
    updateDate: '2026-02-04',
  },
  {
    id: 'sub-sta202',
    subjectName: 'Probability & Inferential Statistics',
    subjectCode: 'STA 202',
    creditUnits: 3,
    level: '200 Level',
    semester: 'Second Semester',
    category: 'Required',
    creationDate: '2026-01-13',
    updateDate: '2026-02-04',
  },
  {
    id: 'sub-csc208',
    subjectName: 'Web Design & Frontend Fundamentals',
    subjectCode: 'CSC 208',
    creditUnits: 2,
    level: '200 Level',
    semester: 'Second Semester',
    category: 'Elective',
    creationDate: '2026-01-13',
    updateDate: '2026-02-04',
  },
  {
    id: 'sub-csc210',
    subjectName: 'Health Informatics Principles',
    subjectCode: 'CSC 210',
    creditUnits: 2,
    level: '200 Level',
    semester: 'Second Semester',
    category: 'Elective',
    creationDate: '2026-01-13',
    updateDate: '2026-02-04',
  },

  // 300 Level - First Semester
  {
    id: 'sub-csc303',
    subjectName: 'Systems Analysis & Design',
    subjectCode: 'CSC 303',
    creditUnits: 3,
    level: '300 Level',
    semester: 'First Semester',
    category: 'Core',
    creationDate: '2026-01-14',
    updateDate: '2026-02-08',
  },
  {
    id: 'sub-csc305',
    subjectName: 'Compiler Construction',
    subjectCode: 'CSC 305',
    creditUnits: 3,
    level: '300 Level',
    semester: 'First Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 203',
    creationDate: '2026-01-14',
    updateDate: '2026-02-08',
  },
  {
    id: 'sub-ent301',
    subjectName: 'Entrepreneurship & Digital Ventures',
    subjectCode: 'ENT 301',
    creditUnits: 2,
    level: '300 Level',
    semester: 'First Semester',
    category: 'GST',
    creationDate: '2026-01-14',
    updateDate: '2026-02-08',
  },

  // 300 Level - Second Semester
  {
    id: 'sub-csc301',
    subjectName: 'Data Structures & Analysis',
    subjectCode: 'CSC 301',
    creditUnits: 3,
    level: '300 Level',
    semester: 'Second Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 201',
    creationDate: '2026-01-14',
    updateDate: '2026-02-08',
  },
  {
    id: 'sub-csc304',
    subjectName: 'Database Management Systems (MySQL)',
    subjectCode: 'CSC 304',
    creditUnits: 3,
    level: '300 Level',
    semester: 'Second Semester',
    category: 'Core',
    creationDate: '2026-01-14',
    updateDate: '2026-02-08',
  },
  {
    id: 'sub-csc306',
    subjectName: 'Web Engineering & Django',
    subjectCode: 'CSC 306',
    creditUnits: 3,
    level: '300 Level',
    semester: 'Second Semester',
    category: 'Core',
    creationDate: '2026-01-14',
    updateDate: '2026-02-08',
  },
  {
    id: 'sub-csc308',
    subjectName: 'Operating Systems Architecture',
    subjectCode: 'CSC 308',
    creditUnits: 3,
    level: '300 Level',
    semester: 'Second Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 204',
    creationDate: '2026-01-14',
    updateDate: '2026-02-08',
  },
  {
    id: 'sub-csc310',
    subjectName: 'Human-Computer Interaction',
    subjectCode: 'CSC 310',
    creditUnits: 2,
    level: '300 Level',
    semester: 'Second Semester',
    category: 'Elective',
    creationDate: '2026-01-14',
    updateDate: '2026-02-08',
  },

  // 400 Level - First Semester
  {
    id: 'sub-csc401',
    subjectName: 'Software Engineering & Prototyping',
    subjectCode: 'CSC 401',
    creditUnits: 3,
    level: '400 Level',
    semester: 'First Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 306',
    creationDate: '2026-01-15',
    updateDate: '2026-02-10',
  },
  {
    id: 'sub-csc403',
    subjectName: 'Computer Networks & Security',
    subjectCode: 'CSC 403',
    creditUnits: 3,
    level: '400 Level',
    semester: 'First Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 308',
    creationDate: '2026-01-15',
    updateDate: '2026-02-10',
  },
  {
    id: 'sub-csc405',
    subjectName: 'Artificial Intelligence Foundations',
    subjectCode: 'CSC 405',
    creditUnits: 3,
    level: '400 Level',
    semester: 'First Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 301',
    creationDate: '2026-01-15',
    updateDate: '2026-02-10',
  },
  {
    id: 'sub-csc499',
    subjectName: 'Research Methodology & Seminar',
    subjectCode: 'CSC 499',
    creditUnits: 2,
    level: '400 Level',
    semester: 'First Semester',
    category: 'Required',
    creationDate: '2026-01-15',
    updateDate: '2026-02-10',
  },
  {
    id: 'sub-csc407',
    subjectName: 'Cloud Computing & Distributed Systems',
    subjectCode: 'CSC 407',
    creditUnits: 3,
    level: '400 Level',
    semester: 'First Semester',
    category: 'Elective',
    creationDate: '2026-01-15',
    updateDate: '2026-02-10',
  },
  {
    id: 'sub-csc409',
    subjectName: 'Medical Data Analytics & Imaging',
    subjectCode: 'CSC 409',
    creditUnits: 2,
    level: '400 Level',
    semester: 'First Semester',
    category: 'Elective',
    creationDate: '2026-01-15',
    updateDate: '2026-02-10',
  },

  // 400 Level - Second Semester (Upcoming for 400L First Sem students)
  {
    id: 'sub-csc402',
    subjectName: 'Cybersecurity, Cryptography & Audit',
    subjectCode: 'CSC 402',
    creditUnits: 3,
    level: '400 Level',
    semester: 'Second Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 403',
    creationDate: '2026-01-15',
    updateDate: '2026-02-10',
  },
  {
    id: 'sub-csc404',
    subjectName: 'Machine Learning & Clinical Decision Systems',
    subjectCode: 'CSC 404',
    creditUnits: 3,
    level: '400 Level',
    semester: 'Second Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 405',
    creationDate: '2026-01-15',
    updateDate: '2026-02-10',
  },
  {
    id: 'sub-csc406',
    subjectName: 'Database Administration & Query Optimization',
    subjectCode: 'CSC 406',
    creditUnits: 3,
    level: '400 Level',
    semester: 'Second Semester',
    category: 'Core',
    prerequisiteCode: 'CSC 304',
    creationDate: '2026-01-15',
    updateDate: '2026-02-10',
  },
  {
    id: 'sub-csc498',
    subjectName: 'Final Year B.Sc. Research Project',
    subjectCode: 'CSC 498',
    creditUnits: 6,
    level: '400 Level',
    semester: 'Second Semester',
    category: 'Required',
    prerequisiteCode: 'CSC 499',
    creationDate: '2026-01-15',
    updateDate: '2026-02-10',
  },
  {
    id: 'sub-csc408',
    subjectName: 'Mobile Application Engineering',
    subjectCode: 'CSC 408',
    creditUnits: 2,
    level: '400 Level',
    semester: 'Second Semester',
    category: 'Elective',
    creationDate: '2026-01-15',
    updateDate: '2026-02-10',
  },
  {
    id: 'sub-csc410',
    subjectName: 'IT Governance, Ethics & Digital Law',
    subjectCode: 'CSC 410',
    creditUnits: 2,
    level: '400 Level',
    semester: 'Second Semester',
    category: 'Elective',
    creationDate: '2026-01-15',
    updateDate: '2026-02-10',
  },
];

export const INITIAL_COMBINATIONS: SubjectCombination[] = [
  // 100 Level
  { id: 'comb-1', classId: 'cls-100-1', subjectId: 'sub-csc101' },
  { id: 'comb-2', classId: 'cls-100-1', subjectId: 'sub-csc102' },
  { id: 'comb-3', classId: 'cls-100-1', subjectId: 'sub-mth101' },
  // 200 Level
  { id: 'comb-4', classId: 'cls-200-1', subjectId: 'sub-csc201' },
  { id: 'comb-5', classId: 'cls-200-1', subjectId: 'sub-csc203' },
  { id: 'comb-6', classId: 'cls-200-1', subjectId: 'sub-csc205' },
  // 300 Level
  { id: 'comb-7', classId: 'cls-300-2', subjectId: 'sub-csc301' },
  { id: 'comb-8', classId: 'cls-300-2', subjectId: 'sub-csc304' },
  { id: 'comb-9', classId: 'cls-300-2', subjectId: 'sub-csc306' },
  { id: 'comb-10', classId: 'cls-300-2', subjectId: 'sub-csc308' },
  // 400 Level
  { id: 'comb-11', classId: 'cls-400-1', subjectId: 'sub-csc401' },
  { id: 'comb-12', classId: 'cls-400-1', subjectId: 'sub-csc403' },
  { id: 'comb-13', classId: 'cls-400-1', subjectId: 'sub-csc405' },
  { id: 'comb-14', classId: 'cls-400-1', subjectId: 'sub-csc499' },
];

export const INITIAL_STUDENTS: Student[] = [
  {
    id: 'stu-1',
    fullName: 'Abdurrahman Adamu',
    matricNo: '23/SCC/COM/0020',
    email: 'abdurrahman.adamu@jsumahsm.edu.ng',
    parentName: 'Mallam Adamu Ibrahim',
    parentEmail: 'adamu.ibrahim@familymail.ng',
    gender: 'Male',
    dob: '2003-04-18',
    classId: 'cls-400-1',
    regDate: '2026-01-16',
    portalPassword: 'student2026',
  },
  {
    id: 'stu-2',
    fullName: 'Okpako Evelyn',
    matricNo: '23/SCC/COM/0014',
    email: 'evelyn.okpako@jsumahsm.edu.ng',
    parentName: 'Mr. Godwin Okpako',
    parentEmail: 'godwin.okpako@familymail.ng',
    gender: 'Female',
    dob: '2004-07-09',
    classId: 'cls-300-2',
    regDate: '2026-01-16',
  },
  {
    id: 'stu-3',
    fullName: 'Okpako Emmanuel',
    matricNo: '24/SCC/COM/0008',
    email: 'emmanuel.okpako@jsumahsm.edu.ng',
    parentName: 'Mr. Godwin Okpako',
    parentEmail: 'godwin.okpako@familymail.ng',
    gender: 'Male',
    dob: '2005-02-22',
    classId: 'cls-200-1',
    regDate: '2026-01-17',
  },
  {
    id: 'stu-4',
    fullName: 'Zainab Babangida',
    matricNo: '23/SCC/COM/0031',
    email: 'zainab.babangida@jsumahsm.edu.ng',
    parentName: 'Dr. Ibrahim Babangida Babura',
    parentEmail: 'ibrahim.babura@familymail.ng',
    gender: 'Female',
    dob: '2003-11-05',
    classId: 'cls-300-2',
    regDate: '2026-01-17',
  },
  {
    id: 'stu-5',
    fullName: 'Precious Otaoghene',
    matricNo: '25/SCC/COM/0042',
    email: 'precious.otaoghene@jsumahsm.edu.ng',
    parentName: 'Mrs. Grace Otaoghene',
    parentEmail: 'grace.otaoghene@familymail.ng',
    gender: 'Female',
    dob: '2006-08-14',
    classId: 'cls-100-1',
    regDate: '2026-01-18',
  },
  {
    id: 'stu-6',
    fullName: 'Musa Abdullahi Suleiman',
    matricNo: '24/SCC/COM/0019',
    email: 'musa.suleiman@jsumahsm.edu.ng',
    parentName: 'Alh. Suleiman Musa',
    parentEmail: 'suleiman.musa@familymail.ng',
    gender: 'Male',
    dob: '2004-09-27',
    classId: 'cls-200-1',
    regDate: '2026-01-19',
  },
];

export const INITIAL_RESULTS: ResultRecord[] = [
  // Abdurrahman Adamu (Prior Semesters: 100L -> 200L -> 300L -> 400L = 4.33 -> 4.63 -> 4.75 -> 5.00)
  { id: 'res-hist-1', studentId: 'stu-1', classId: 'cls-100-1', subjectId: 'sub-csc101', caScore: 24, examScore: 49, postedDate: '2023-06-15', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-hist-2', studentId: 'stu-1', classId: 'cls-100-1', subjectId: 'sub-csc102', caScore: 22, examScore: 44, postedDate: '2023-06-15', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-3', studentId: 'stu-1', classId: 'cls-100-1', subjectId: 'sub-mth101', caScore: 21, examScore: 42, postedDate: '2023-06-15', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-4', studentId: 'stu-1', classId: 'cls-200-1', subjectId: 'sub-csc201', caScore: 25, examScore: 51, postedDate: '2024-06-18', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-5', studentId: 'stu-1', classId: 'cls-200-1', subjectId: 'sub-csc203', caScore: 23, examScore: 43, postedDate: '2024-06-18', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-hist-6', studentId: 'stu-1', classId: 'cls-200-1', subjectId: 'sub-csc205', caScore: 26, examScore: 50, postedDate: '2024-06-18', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-7', studentId: 'stu-1', classId: 'cls-300-2', subjectId: 'sub-csc301', caScore: 26, examScore: 52, postedDate: '2025-10-14', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-8', studentId: 'stu-1', classId: 'cls-300-2', subjectId: 'sub-csc304', caScore: 27, examScore: 53, postedDate: '2025-10-14', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-hist-9', studentId: 'stu-1', classId: 'cls-300-2', subjectId: 'sub-csc306', caScore: 21, examScore: 43, postedDate: '2025-10-14', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-10', studentId: 'stu-1', classId: 'cls-300-2', subjectId: 'sub-csc308', caScore: 25, examScore: 48, postedDate: '2025-10-14', updatedBy: 'Dr. Isah Muhammad' },

  // Abdurrahman Adamu (400L - First Class)
  { id: 'res-1', studentId: 'stu-1', classId: 'cls-400-1', subjectId: 'sub-csc401', caScore: 27, examScore: 59, postedDate: '2026-10-18', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-2', studentId: 'stu-1', classId: 'cls-400-1', subjectId: 'sub-csc403', caScore: 25, examScore: 54, postedDate: '2026-10-18', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-3', studentId: 'stu-1', classId: 'cls-400-1', subjectId: 'sub-csc405', caScore: 26, examScore: 48, postedDate: '2026-10-19', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-4', studentId: 'stu-1', classId: 'cls-400-1', subjectId: 'sub-csc499', caScore: 28, examScore: 60, postedDate: '2026-10-19', updatedBy: 'Dr. Alhassan Adamu' },

  // Okpako Evelyn (Prior Semesters: 100L -> 200L -> 300L = 3.67 -> 4.00 -> 4.25)
  { id: 'res-hist-11', studentId: 'stu-2', classId: 'cls-100-1', subjectId: 'sub-csc101', caScore: 22, examScore: 45, postedDate: '2024-06-10', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-hist-12', studentId: 'stu-2', classId: 'cls-100-1', subjectId: 'sub-csc102', caScore: 21, examScore: 42, postedDate: '2024-06-10', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-13', studentId: 'stu-2', classId: 'cls-100-1', subjectId: 'sub-mth101', caScore: 19, examScore: 39, postedDate: '2024-06-10', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-14', studentId: 'stu-2', classId: 'cls-200-1', subjectId: 'sub-csc201', caScore: 24, examScore: 47, postedDate: '2025-06-12', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-15', studentId: 'stu-2', classId: 'cls-200-1', subjectId: 'sub-csc203', caScore: 20, examScore: 39, postedDate: '2025-06-12', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-hist-16', studentId: 'stu-2', classId: 'cls-200-1', subjectId: 'sub-csc205', caScore: 22, examScore: 44, postedDate: '2025-06-12', updatedBy: 'Dr. Isah Muhammad' },

  // Okpako Evelyn (300L - Second Class Upper)
  { id: 'res-5', studentId: 'stu-2', classId: 'cls-300-2', subjectId: 'sub-csc301', caScore: 24, examScore: 49, postedDate: '2026-10-20', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-6', studentId: 'stu-2', classId: 'cls-300-2', subjectId: 'sub-csc304', caScore: 26, examScore: 52, postedDate: '2026-10-20', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-7', studentId: 'stu-2', classId: 'cls-300-2', subjectId: 'sub-csc306', caScore: 22, examScore: 44, postedDate: '2026-10-20', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-8', studentId: 'stu-2', classId: 'cls-300-2', subjectId: 'sub-csc308', caScore: 20, examScore: 39, postedDate: '2026-10-20', updatedBy: 'Dr. Isah Muhammad' },

  // Okpako Emmanuel (Prior 100L -> 200L = 3.67 -> 2.50)
  { id: 'res-hist-17', studentId: 'stu-3', classId: 'cls-100-1', subjectId: 'sub-csc101', caScore: 21, examScore: 44, postedDate: '2025-06-11', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-hist-18', studentId: 'stu-3', classId: 'cls-100-1', subjectId: 'sub-csc102', caScore: 22, examScore: 48, postedDate: '2025-06-11', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-19', studentId: 'stu-3', classId: 'cls-100-1', subjectId: 'sub-mth101', caScore: 18, examScore: 37, postedDate: '2025-06-11', updatedBy: 'Dr. Isah Muhammad' },

  // Okpako Emmanuel (200L - Includes 1 Carryover to show dual-coded Pass/Carryover clarity)
  { id: 'res-9', studentId: 'stu-3', classId: 'cls-200-1', subjectId: 'sub-csc201', caScore: 23, examScore: 45, postedDate: '2026-10-21', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-10', studentId: 'stu-3', classId: 'cls-200-1', subjectId: 'sub-csc203', caScore: 14, examScore: 21, postedDate: '2026-10-21', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-11', studentId: 'stu-3', classId: 'cls-200-1', subjectId: 'sub-csc205', caScore: 21, examScore: 41, postedDate: '2026-10-21', updatedBy: 'Dr. Isah Muhammad' },

  // Zainab Babangida (Prior 100L -> 200L -> 300L)
  { id: 'res-hist-20', studentId: 'stu-4', classId: 'cls-100-1', subjectId: 'sub-csc101', caScore: 25, examScore: 49, postedDate: '2024-06-14', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-hist-21', studentId: 'stu-4', classId: 'cls-100-1', subjectId: 'sub-csc102', caScore: 23, examScore: 45, postedDate: '2024-06-14', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-22', studentId: 'stu-4', classId: 'cls-100-1', subjectId: 'sub-mth101', caScore: 21, examScore: 42, postedDate: '2024-06-14', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-23', studentId: 'stu-4', classId: 'cls-200-1', subjectId: 'sub-csc201', caScore: 25, examScore: 50, postedDate: '2025-06-15', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-hist-24', studentId: 'stu-4', classId: 'cls-200-1', subjectId: 'sub-csc203', caScore: 23, examScore: 44, postedDate: '2025-06-15', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-hist-25', studentId: 'stu-4', classId: 'cls-200-1', subjectId: 'sub-csc205', caScore: 24, examScore: 47, postedDate: '2025-06-15', updatedBy: 'Dr. Isah Muhammad' },

  // Zainab Babangida (300L)
  { id: 'res-12', studentId: 'stu-4', classId: 'cls-300-2', subjectId: 'sub-csc301', caScore: 25, examScore: 56, postedDate: '2026-10-22', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-13', studentId: 'stu-4', classId: 'cls-300-2', subjectId: 'sub-csc304', caScore: 27, examScore: 55, postedDate: '2026-10-22', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-14', studentId: 'stu-4', classId: 'cls-300-2', subjectId: 'sub-csc306', caScore: 26, examScore: 50, postedDate: '2026-10-22', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-15', studentId: 'stu-4', classId: 'cls-300-2', subjectId: 'sub-csc308', caScore: 23, examScore: 47, postedDate: '2026-10-22', updatedBy: 'Dr. Isah Muhammad' },

  // Precious Otaoghene (100L)
  { id: 'res-16', studentId: 'stu-5', classId: 'cls-100-1', subjectId: 'sub-csc101', caScore: 26, examScore: 52, postedDate: '2026-10-23', updatedBy: 'Dr. Alhassan Adamu' },
  { id: 'res-17', studentId: 'stu-5', classId: 'cls-100-1', subjectId: 'sub-csc102', caScore: 22, examScore: 45, postedDate: '2026-10-23', updatedBy: 'Dr. Isah Muhammad' },
  { id: 'res-18', studentId: 'stu-5', classId: 'cls-100-1', subjectId: 'sub-mth101', caScore: 19, examScore: 37, postedDate: '2026-10-23', updatedBy: 'Dr. Isah Muhammad' },
];

export const INITIAL_DISPATCH_LOGS: ParentDispatchLog[] = [
  {
    id: 'disp-1',
    studentId: 'stu-1',
    matricNo: '23/SCC/COM/0020',
    parentEmail: 'adamu.ibrahim@familymail.ng',
    dispatchedAt: '2026-10-24 10:15',
    dispatchedBy: 'Dr. Alhassan Adamu (HOD)',
    gpa: '5.00',
  },
];

export const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    id: 'pay-1',
    studentId: 'stu-1',
    matricNo: '23/SCC/COM/0020',
    studentName: 'Abdurrahman Adamu',
    feeId: 'fee-tuition',
    feeTitle: 'Tuition & Academic Fee',
    session: '2025/2026',
    semester: 'First Semester',
    amountNaira: 185000,
    paymentMethod: 'Remita RRR',
    referenceCode: 'RRR-2026-884120',
    status: 'Verified',
    paidAt: '2026-01-20 09:42',
    verifiedBy: 'Website Owner',
  },
  {
    id: 'pay-2',
    studentId: 'stu-1',
    matricNo: '23/SCC/COM/0020',
    studentName: 'Abdurrahman Adamu',
    feeId: 'fee-exam',
    feeTitle: 'Examination & Result Processing Fee',
    session: '2025/2026',
    semester: 'First Semester',
    amountNaira: 15000,
    paymentMethod: 'Debit Card',
    referenceCode: 'JSUMAHS-PAY-449012',
    status: 'Verified',
    paidAt: '2026-01-22 14:18',
    verifiedBy: 'Auto-Gateway',
  },
  {
    id: 'pay-3',
    studentId: 'stu-2',
    matricNo: '23/SCC/COM/0014',
    studentName: 'Okpako Evelyn',
    feeId: 'fee-tuition',
    feeTitle: 'Tuition & Academic Fee',
    session: '2025/2026',
    semester: 'Second Semester',
    amountNaira: 185000,
    paymentMethod: 'Bank Transfer',
    referenceCode: 'TRF-2026-310942',
    status: 'Verified',
    paidAt: '2026-02-02 11:05',
    verifiedBy: 'Website Owner',
  },
  {
    id: 'pay-4',
    studentId: 'stu-3',
    matricNo: '24/SCC/COM/0008',
    studentName: 'Okpako Emmanuel',
    feeId: 'fee-exam',
    feeTitle: 'Examination & Result Processing Fee',
    session: '2025/2026',
    semester: 'First Semester',
    amountNaira: 15000,
    paymentMethod: 'University Bursary Teller',
    referenceCode: 'TLR-2026-109384',
    status: 'Pending Verification',
    paidAt: '2026-10-25 16:30',
  },
];

export const INITIAL_COURSE_REGISTRATIONS: CourseRegistrationRecord[] = [
  {
    id: 'creg-1',
    studentId: 'stu-1',
    matricNo: '23/SCC/COM/0020',
    studentName: 'Abdurrahman Adamu',
    targetLevel: '400 Level',
    session: '2025/2026',
    semester: 'First Semester',
    subjectIds: ['sub-csc401', 'sub-csc403', 'sub-csc405', 'sub-csc499', 'sub-csc407'],
    totalCredits: 14,
    status: 'Submitted',
    submittedAt: '2026-01-24 10:12',
  },
];

export interface ComparisonRow {
  feature: string;
  srms: boolean;
  fekara: boolean;
  schoolTime: boolean;
  fedena: boolean;
  ascendSms: boolean;
  schoolTool: boolean;
}

export const RELATED_SYSTEMS_COMPARISON: ComparisonRow[] = [
  {
    feature: 'Support Large System',
    srms: true,
    fekara: false,
    schoolTime: false,
    fedena: true,
    ascendSms: false,
    schoolTool: false,
  },
  {
    feature: 'Support Mobile Work',
    srms: true,
    fekara: true,
    schoolTime: true,
    fedena: false,
    ascendSms: true,
    schoolTool: true,
  },
  {
    feature: 'Cover Everything',
    srms: true,
    fekara: true,
    schoolTime: false,
    fedena: false,
    ascendSms: false,
    schoolTool: true,
  },
  {
    feature: 'Free Version',
    srms: true,
    fekara: true,
    schoolTime: true,
    fedena: true,
    ascendSms: true,
    schoolTool: false,
  },
];

export const RELATED_WORKS_DETAILS = [
  {
    name: 'FeKara',
    citation: 'Nikam, 2011',
    advantage: 'Clean modern school admin software covering exams, assignments, budgeting, internal staff messaging, and mobile tablet/smartphone access.',
    disadvantage: 'Free tier is strictly capped at 50 students with limited bandwidth and storage; upgrading costs $10/month with per-student pricing.',
  },
  {
    name: 'School Time',
    citation: 'Nikam, 2011',
    advantage: 'No financial obligations or credit card required for free plan; includes board management, grading, library, exam, transport, and dormitory modules.',
    disadvantage: 'Limited to 50 students or fewer in the free edition; scaling beyond 50 students requires upgrading to paid plans.',
  },
  {
    name: 'Fedena',
    citation: 'Simonsen, 2012',
    advantage: 'Open-source Ruby on Rails platform offering unlimited admin/student logins, unlimited courses/batches, HR, calendar, finance, and exam management.',
    disadvantage: 'Open-source edition omits inventory, custom reports, registration, and discipline modules available only in the commercial version.',
  },
  {
    name: 'Ascend SMS',
    citation: 'Simonsen, 2012',
    advantage: 'Free full-program package for Catholic and Independent schools including health management, parent mobile app, discipline, and ACR reporting.',
    disadvantage: 'Restricted exclusively to Catholic and Independent schools and caps the number of schools onboarded annually.',
  },
  {
    name: 'SchoolTool',
    citation: 'Simonsen, 2012',
    advantage: 'Python-based cloud open-source software built for developing-world schools with grade books, attendance, Google Calendar sync, and report card generator.',
    disadvantage: 'Focused primarily on teachers rather than heads of department; lacks integrated HR, institutional reporting, and financial management.',
  },
];

export const GTMETRIX_RULES: string[] = [
  'Make fewer HTTP requests',
  'Remove duplicate JavaScript and CSS',
  'Use a CDN',
  'Configure ETags',
  'Avoid empty src or href',
  'Make AJAX cacheable',
  'Add Expires headers',
  'Use GET for AJAX requests',
  'Compress components with GZip',
  'Reduce the number of DOM elements',
  'Put CSS at top',
  'Avoid HTTP 404 (Not Found) error',
  'Put JavaScript at bottom',
  'Reduce cookie size',
  'Avoid CSS expressions',
  'Use cookie-free domains',
  'Make JavaScript and CSS external',
  'Avoid AlphaImageLoader filter',
  'Reduce DNS lookups',
  'Do not scale images in HTML',
  'Minify JavaScript and CSS',
  'Make favicon small and cacheable',
  'Avoid URL redirects',
];

export const THESIS_REFERENCES = [
  'Añulika, E. A., Bala, E., & Nyap, C. D. (2014). Design and Implementation of Result Processing System for Public Secondary Schools in Nigeria. International Journal of Computer and Information Technology, 3(01), 120–127.',
  'Ghatge, M. S. T., & Bhoite, S. D. (2016). Improving College Working Efficiency Through Design and Development of A Computerized Information System (CIS). International Journal of Scientific Research, 4(7), 521–524.',
  'Bennett, K. H., & Rajlich, V. T. (2000, May). Software maintenance and evolution: a roadmap. In Proceedings of the Conference on the Future of Software Engineering (pp. 73–87). ACM.',
  'Keil, M., Cule, P. E., Lyytinen, K., & Schmidt, R. C. (1998). A framework for identifying software project risks. Communications of the ACM, 41(11), 76–83.',
  'Simonsen, J., & Robertson, T. (Eds.). (2012). Routledge International Handbook of Participatory Design. Routledge.',
  'Thomas, D., & Hunt, A. (2012). The Pragmatic Programmer: From Journeyman to Master (1st Edition).',
];

export const DJANGO_SOURCE_FILES: Record<string, { filename: string; module: string; code: string }> = {
  'models.py': {
    filename: 'subjects/models.py',
    module: 'Subject & SubjectCombination Data Models',
    code: `from django.db import models
from django.urls import reverse
from student_classes.models import StudentClass

class Subject(models.Model):
    subject_name = models.CharField(max_length=100)
    subject_code = models.CharField(max_length=100)
    subject_creation_date = models.DateTimeField(auto_now=False, auto_now_add=True)
    subject_update_date = models.DateTimeField(auto_now=True, auto_now_add=False)

    def __str__(self):
        return self.subject_name

    def get_absolute_url(self):
        return reverse('subjects:subject_list')


class SubjectCombination(models.Model):
    select_class = models.ForeignKey(StudentClass, on_delete=models.CASCADE)
    select_subject = models.ForeignKey(Subject, on_delete=models.CASCADE)

    def get_absolute_url(self):
        return reverse('subjects:subject_combination_list')

    def __str__(self):
        return '%s %s section-%s' % (
            self.select_class.class_name,
            self.select_class.class_semester,
            self.select_class.section,
        )`,
  },
  'views.py': {
    filename: 'subjects/views.py',
    module: 'Class-Based CRUD Views (LoginRequiredMixin)',
    code: `from django.shortcuts import render
from django.views.generic import CreateView, ListView, UpdateView, DeleteView
from django.contrib.auth.mixins import LoginRequiredMixin
from .models import Subject, SubjectCombination
from .forms import SubjectForm, SubjectCombinationForm
from django.urls import reverse_lazy


class SubjectCreateView(LoginRequiredMixin, CreateView):
    model = Subject
    form_class = SubjectForm

    def get_context_data(self, **kwargs):
        context = super(SubjectCreateView, self).get_context_data(**kwargs)
        context['main_page_title'] = 'Subject Creation'
        context['panel_name'] = 'Subjects'
        context['panel_title'] = 'Add Subject'
        return context


class SubjectListView(LoginRequiredMixin, ListView):
    model = Subject
    field_list = [
        'Subject Name', 'Subject Code', 'Creation Date', 'Last Updated'
    ]

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['main_page_title'] = 'Manage Subjects'
        context['panel_name'] = 'Subjects'
        context['panel_title'] = 'View Subjects Info'
        context['field_list'] = self.field_list
        return context


class SubjectUpdateView(LoginRequiredMixin, UpdateView):
    model = Subject
    template_name_suffix = '_form'
    form_class = SubjectForm
    success_url = reverse_lazy('subjects:subject_list')


class SubjectDeleteView(LoginRequiredMixin, DeleteView):
    model = Subject
    template_name_suffix = '_delete'
    success_url = reverse_lazy('subjects:subject_list')

    def get_context_data(self, **kwargs):
        context = super(SubjectDeleteView, self).get_context_data(**kwargs)
        context['main_page_title'] = 'Subject Delete Confirmation'
        context['panel_name'] = 'Subjects'
        context['panel_title'] = 'Delete Subject'
        return context


class SubjectCombinationCreateView(LoginRequiredMixin, CreateView):
    model = SubjectCombination
    form_class = SubjectCombinationForm
    template_name_suffix = '_form'

    def get_context_data(self, **kwargs):
        context = super(SubjectCombinationCreateView, self).get_context_data(**kwargs)
        context['main_page_title'] = 'SubjectCombination Creation'
        context['panel_name'] = 'SubjectCombinations'
        context['panel_title'] = 'Create SubjectCombination'
        return context


class SubjectCombinationListView(LoginRequiredMixin, ListView):
    model = SubjectCombination
    field_list = ['Class', 'Section', 'Subject']

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context['main_page_title'] = 'Manage SubjectCombinations'
        context['panel_name'] = 'SubjectCombinations'
        context['panel_title'] = 'View SubjectCombinations Info'
        context['field_list'] = self.field_list
        return context


class SubjectCombinationUpdateView(LoginRequiredMixin, UpdateView):
    model = SubjectCombination
    template_name_suffix = '_form'
    form_class = SubjectCombinationForm
    success_url = reverse_lazy('subjects:subject_combination_list')


class SubjectCombinationDeleteView(LoginRequiredMixin, DeleteView):
    model = SubjectCombination
    template_name_suffix = '_delete'
    success_url = reverse_lazy('subjects:subject_combination_list')`,
  },
  'forms.py': {
    filename: 'subjects/forms.py',
    module: 'ModelForms with Bootstrap/CSS Control Widgets',
    code: `from django.forms import ModelForm
from django import forms
from .models import Subject, SubjectCombination


class SubjectForm(ModelForm):
    class Meta:
        model = Subject
        fields = ['subject_name', 'subject_code']
        widgets = {
            'subject_name': forms.TextInput(attrs={'class': 'form-control'}),
            'subject_code': forms.TextInput(attrs={'class': 'form-control'}),
        }


class SubjectCombinationForm(ModelForm):
    class Meta:
        model = SubjectCombination
        fields = ['select_class', 'select_subject']
        widgets = {
            'select_class': forms.Select(attrs={'class': 'form-control'}),
            'select_subject': forms.Select(attrs={'class': 'form-control'}),
        }`,
  },
  'urls.py': {
    filename: 'subjects/urls.py',
    module: 'URL Routing Configuration',
    code: `from django.urls import path
from .views import (
    SubjectCreateView, SubjectListView, SubjectUpdateView, SubjectDeleteView,
    SubjectCombinationCreateView, SubjectCombinationListView,
    SubjectCombinationUpdateView, SubjectCombinationDeleteView
)

app_name = 'subjects'

urlpatterns = [
    path('', SubjectListView.as_view(), name='subject_list'),
    path('create/', SubjectCreateView.as_view(), name='create_subject'),
    path('update/<int:pk>/', SubjectUpdateView.as_view(), name='update_subject'),
    path('delete/<int:pk>/', SubjectDeleteView.as_view(), name='delete_subject'),

    # SubjectCombinations
    path('combination/create/', SubjectCombinationCreateView.as_view(), name='create_subject_combination'),
    path('combination/list/', SubjectCombinationListView.as_view(), name='subject_combination_list'),
    path('combination/update/<int:pk>', SubjectCombinationUpdateView.as_view(), name='subject_combination_update'),
    path('combination/delete/<int:pk>', SubjectCombinationDeleteView.as_view(), name='subject_combination_delete'),
]`,
  },
};
