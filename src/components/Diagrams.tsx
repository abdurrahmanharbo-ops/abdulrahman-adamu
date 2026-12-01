import { useState } from 'react';

export type DiagramId = 'prototype' | 'architecture' | 'usecase' | 'flowchart' | 'schema';

interface NodeDetail {
  title: string;
  description: string;
  meta: string;
}

const PROTOTYPE_PHASES: Array<{ id: string; label: string; detail: NodeDetail }> = [
  {
    id: 'req',
    label: '1. Requirements Gathering',
    detail: {
      title: 'Requirements Gathering & Problem Analysis',
      description:
        'Stakeholders (HOD, Lecturers, and Computer Science Students at Jigawa State University of Medical and Allied Health Science Majia) identify bottlenecks in paper sheets and standalone Excel spreadsheets.',
      meta: 'Phase 01 · Stakeholder Interviews & Data Flow Audit',
    },
  },
  {
    id: 'design',
    label: '2. Quick Design',
    detail: {
      title: 'Quick Conceptual & Logical Design',
      description:
        'Drafting the 5 modular components (User, Student, Subject, Course, Result) and mapping entity relationships before writing full backend persistence.',
      meta: 'Phase 02 · Screen Wireframes & Schema Sketch',
    },
  },
  {
    id: 'build',
    label: '3. Build Prototype',
    detail: {
      title: 'Build Working Prototype',
      description:
        'Constructing functional HTML5/CSS3/JS interfaces backed by Python 3.2, Django 4.4 views/forms, and MySQL tables for early hands-on inspection.',
      meta: 'Phase 03 · Rapid Django Implementation',
    },
  },
  {
    id: 'eval',
    label: '4. User Evaluation',
    detail: {
      title: 'University Stakeholder Evaluation',
      description:
        'HOD and lecturers test adding classes, assigning subject combinations, recording CA/Exam scores, and verifying student PDF result generation.',
      meta: 'Phase 04 · Quantifiable User Feedback',
    },
  },
  {
    id: 'refine',
    label: '5. Refine Prototype',
    detail: {
      title: 'Iterative Prototype Refinement',
      description:
        'Missing functionalities and confusing form flows are corrected early in the cycle based on HOD and student testing feedback.',
      meta: 'Phase 05 · Error Correction & Validation',
    },
  },
  {
    id: 'prod',
    label: '6. Engineer Product',
    detail: {
      title: 'Final Engineered System',
      description:
        'GTMetrix performance checks, functional CRUD verification, referential integrity enforcement, and deployment readiness.',
      meta: 'Phase 06 · Production Delivery',
    },
  },
];

const SCHEMA_TABLES: Array<{
  id: string;
  name: string;
  x: number;
  y: number;
  fields: string[];
  summary: string;
}> = [
  {
    id: 'tbl_admin',
    name: 'tbl_admin (User)',
    x: 30,
    y: 30,
    fields: ['PK id', 'username', 'password_hash', 'role (HOD / Lecturer)', 'updation_date'],
    summary: 'Authenticates Head of Department and Departmental Lecturers via Django LoginRequiredMixin.',
  },
  {
    id: 'tbl_classes',
    name: 'tbl_classes (StudentClass)',
    x: 300,
    y: 30,
    fields: ['PK id', 'class_name', 'class_semester', 'section', 'creation_date'],
    summary: 'Stores academic levels, semesters, and class sections (e.g., 300 Level Second Semester Section A).',
  },
  {
    id: 'tbl_subjects',
    name: 'tbl_subjects (Subject)',
    x: 570,
    y: 30,
    fields: ['PK id', 'subject_name', 'subject_code', 'subject_creation_date', 'subject_update_date'],
    summary: 'Catalog of departmental courses with unique codes and audit timestamps.',
  },
  {
    id: 'tbl_comb',
    name: 'tbl_subject_combination',
    x: 570,
    y: 230,
    fields: ['PK id', 'FK select_class_id', 'FK select_subject_id', 'status'],
    summary: 'Bridge table linking StudentClass and Subject with CASCADE referential integrity.',
  },
  {
    id: 'tbl_students',
    name: 'tbl_students (Student)',
    x: 30,
    y: 230,
    fields: ['PK id', 'student_name', 'matric_no (unique)', 'student_email', 'FK class_id', 'reg_date'],
    summary: 'Maintains student biodata, parent contact email, and assigned class section.',
  },
  {
    id: 'tbl_result',
    name: 'tbl_result (Result)',
    x: 300,
    y: 230,
    fields: ['PK id', 'FK student_id', 'FK class_id', 'FK subject_id', 'marks / ca+exam', 'posting_date'],
    summary: 'Stores individual course assessment and exam scores tied to student, class, and subject.',
  },
];

export function Diagrams({ activeDiagram, onSelectDiagram }: { activeDiagram: DiagramId; onSelectDiagram: (id: DiagramId) => void }) {
  const [selectedPhase, setSelectedPhase] = useState<string>('build');
  const [selectedTable, setSelectedTable] = useState<string>('tbl_result');
  const [selectedActor, setSelectedActor] = useState<string>('HOD / Lecturer');

  const tabs: Array<{ id: DiagramId; label: string }> = [
    { id: 'prototype', label: 'Fig 3.1 Prototyping SDLC' },
    { id: 'architecture', label: 'Fig 3.2 System Design' },
    { id: 'usecase', label: 'Fig 3.3 Use Case UML' },
    { id: 'flowchart', label: 'Fig 3.4 System Flowchart' },
    { id: 'schema', label: 'Fig 4.1 Database Schema' },
  ];

  const activePhase = PROTOTYPE_PHASES.find((p) => p.id === selectedPhase) ?? PROTOTYPE_PHASES[0];
  const activeTable = SCHEMA_TABLES.find((t) => t.id === selectedTable) ?? SCHEMA_TABLES[5];

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Interactive System Diagrams & Schema
          </h3>
          <p className="text-xs text-slate-500">
            Select a figure from Chapters 3 & 4 and click any node to inspect its architectural role.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectDiagram(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeDiagram === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        {activeDiagram === 'prototype' && (
          <div className="space-y-6">
            <svg
              viewBox="0 0 820 220"
              className="w-full h-auto rounded-lg border border-slate-200 bg-slate-50 p-2"
              role="img"
              aria-label="Figure 3.1 Prototype Model Process"
            >
              <defs>
                <marker id="arrow-emerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#065f46" />
                </marker>
              </defs>
              {/* Iterative loop arc */}
              <path
                d="M 470 72 C 470 18, 210 18, 210 72"
                fill="none"
                stroke="#b45309"
                strokeWidth="1.75"
                strokeDasharray="4 4"
                markerEnd="url(#arrow-emerald)"
              />
              <text x="340" y="28" textAnchor="middle" className="fill-amber-800 text-[11px] font-medium">
                Iterative Stakeholder Feedback Loop
              </text>

              {PROTOTYPE_PHASES.map((phase, idx) => {
                const x = 22 + idx * 132;
                const y = 78;
                const isSelected = phase.id === selectedPhase;
                return (
                  <g
                    key={phase.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedPhase(phase.id)}
                  >
                    {idx < PROTOTYPE_PHASES.length - 1 && (
                      <line
                        x1={x + 114}
                        y1={y + 34}
                        x2={x + 130}
                        y2={y + 34}
                        stroke="#065f46"
                        strokeWidth="1.75"
                        markerEnd="url(#arrow-emerald)"
                      />
                    )}
                    <rect
                      x={x}
                      y={y}
                      width="114"
                      height="68"
                      rx="8"
                      fill={isSelected ? '#065f46' : '#ffffff'}
                      stroke={isSelected ? '#065f46' : '#cbd5e1'}
                      strokeWidth="1.5"
                    />
                    <text
                      x={x + 57}
                      y={y + 30}
                      textAnchor="middle"
                      className={`text-[11px] font-semibold ${isSelected ? 'fill-white' : 'fill-slate-900'}`}
                    >
                      {phase.label.split(' ').slice(0, 2).join(' ')}
                    </text>
                    <text
                      x={x + 57}
                      y={y + 46}
                      textAnchor="middle"
                      className={`text-[10px] ${isSelected ? 'fill-emerald-100' : 'fill-slate-500'}`}
                    >
                      {phase.label.split(' ').slice(2).join(' ')}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-5 py-4">
              <div className="text-xs font-medium text-emerald-800">{activePhase.detail.meta}</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{activePhase.detail.title}</div>
              <p className="mt-1 text-sm text-slate-600 leading-relaxed">{activePhase.detail.description}</p>
            </div>
          </div>
        )}

        {activeDiagram === 'architecture' && (
          <div className="space-y-4">
            <svg
              viewBox="0 0 820 300"
              className="w-full h-auto rounded-lg border border-slate-200 bg-slate-50 p-2"
              role="img"
              aria-label="Figure 3.2 Proposed System Design Architecture"
            >
              {/* 3-Tier Horizontal Architecture */}
              <rect x="28" y="32" width="215" height="236" rx="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="135" y="60" textAnchor="middle" className="fill-slate-900 text-[13px] font-bold">
                1. Presentation Layer
              </text>
              <text x="135" y="78" textAnchor="middle" className="fill-slate-500 text-[11px]">
                HTML5 · CSS3 · JavaScript · jQuery
              </text>
              <rect x="48" y="98" width="175" height="42" rx="6" fill="#f8fafc" stroke="#cbd5e1" />
              <text x="135" y="123" textAnchor="middle" className="fill-slate-800 text-[11px] font-medium">
                HOD & Lecturer Dashboard
              </text>
              <rect x="48" y="152" width="175" height="42" rx="6" fill="#f8fafc" stroke="#cbd5e1" />
              <text x="135" y="177" textAnchor="middle" className="fill-slate-800 text-[11px] font-medium">
                Student Matric Result Portal
              </text>
              <rect x="48" y="206" width="175" height="42" rx="6" fill="#f8fafc" stroke="#cbd5e1" />
              <text x="135" y="231" textAnchor="middle" className="fill-slate-800 text-[11px] font-medium">
                Parent PDF Result Delivery
              </text>

              {/* Connectors */}
              <line x1="243" y1="150" x2="296" y2="150" stroke="#065f46" strokeWidth="2" />
              <text x="270" y="140" textAnchor="middle" className="fill-emerald-800 text-[10px] font-mono">
                HTTP
              </text>

              <rect x="298" y="32" width="225" height="236" rx="10" fill="#065f46" stroke="#065f46" strokeWidth="1.5" />
              <text x="410" y="60" textAnchor="middle" className="fill-white text-[13px] font-bold">
                2. Application Layer
              </text>
              <text x="410" y="78" textAnchor="middle" className="fill-emerald-100 text-[11px]">
                Python 3.2 · Django 4.4 MVT
              </text>
              <rect x="318" y="98" width="185" height="34" rx="6" fill="#047857" />
              <text x="410" y="119" textAnchor="middle" className="fill-white text-[11px] font-medium">
                User Auth Module (LoginRequired)
              </text>
              <rect x="318" y="140" width="185" height="34" rx="6" fill="#047857" />
              <text x="410" y="161" textAnchor="middle" className="fill-white text-[11px] font-medium">
                Student & Class Modules
              </text>
              <rect x="318" y="182" width="185" height="34" rx="6" fill="#047857" />
              <text x="410" y="203" textAnchor="middle" className="fill-white text-[11px] font-medium">
                Subject & Combination Views
              </text>
              <rect x="318" y="224" width="185" height="34" rx="6" fill="#047857" />
              <text x="410" y="245" textAnchor="middle" className="fill-white text-[11px] font-medium">
                Result & PDF Generator Module
              </text>

              <line x1="523" y1="150" x2="576" y2="150" stroke="#065f46" strokeWidth="2" />
              <text x="550" y="140" textAnchor="middle" className="fill-emerald-800 text-[10px] font-mono">
                ORM
              </text>

              <rect x="578" y="32" width="214" height="236" rx="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="685" y="60" textAnchor="middle" className="fill-slate-900 text-[13px] font-bold">
                3. Database Layer
              </text>
              <text x="685" y="78" textAnchor="middle" className="fill-slate-500 text-[11px]">
                MySQL 8.2 DBMS
              </text>
              <rect x="598" y="102" width="174" height="142" rx="6" fill="#f8fafc" stroke="#cbd5e1" />
              <text x="685" y="128" textAnchor="middle" className="fill-slate-900 text-[11px] font-semibold">
                6 Relational Tables
              </text>
              <text x="685" y="150" textAnchor="middle" className="fill-slate-600 text-[10px] font-mono">
                tbl_admin · tbl_classes
              </text>
              <text x="685" y="170" textAnchor="middle" className="fill-slate-600 text-[10px] font-mono">
                tbl_subjects · tbl_students
              </text>
              <text x="685" y="190" textAnchor="middle" className="fill-slate-600 text-[10px] font-mono">
                tbl_subject_combination
              </text>
              <text x="685" y="210" textAnchor="middle" className="fill-slate-600 text-[10px] font-mono">
                tbl_result (FK Cascade)
              </text>
            </svg>
            <p className="text-xs text-slate-600">
              Figure 3.2 illustrates the three-tier web architecture separating browser presentation, Django MVT business logic across 5 modules, and normalized MySQL storage.
            </p>
          </div>
        )}

        {activeDiagram === 'usecase' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Highlight Actor:</span>
              {['HOD / Lecturer', 'Student', 'Parent'].map((actor) => (
                <button
                  key={actor}
                  type="button"
                  onClick={() => setSelectedActor(actor)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    selectedActor === actor
                      ? 'bg-emerald-800 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {actor}
                </button>
              ))}
            </div>

            <svg
              viewBox="0 0 820 340"
              className="w-full h-auto rounded-lg border border-slate-200 bg-slate-50 p-2"
              role="img"
              aria-label="Figure 3.3 Use Case Diagram"
            >
              {/* System Boundary */}
              <rect x="200" y="20" width="420" height="300" rx="12" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="6 4" />
              <text x="410" y="42" textAnchor="middle" className="fill-slate-900 text-[12px] font-bold">
                JSUMAHS Majia SRMS System Boundary
              </text>

              {/* Left Actors: HOD & Lecturer */}
              <g className="cursor-pointer" onClick={() => setSelectedActor('HOD / Lecturer')}>
                <circle cx="80" cy="110" r="14" fill={selectedActor === 'HOD / Lecturer' ? '#065f46' : '#ffffff'} stroke="#065f46" strokeWidth="2" />
                <line x1="80" y1="124" x2="80" y2="165" stroke="#065f46" strokeWidth="2" />
                <line x1="56" y1="140" x2="104" y2="140" stroke="#065f46" strokeWidth="2" />
                <line x1="80" y1="165" x2="62" y2="195" stroke="#065f46" strokeWidth="2" />
                <line x1="80" y1="165" x2="98" y2="195" stroke="#065f46" strokeWidth="2" />
                <text x="80" y="216" textAnchor="middle" className="fill-slate-900 text-[12px] font-semibold">
                  HOD & Lecturer
                </text>
                <text x="80" y="232" textAnchor="middle" className="fill-slate-500 text-[10px]">
                  Read · Write · Edit
                </text>
              </g>

              {/* Right Actors: Student & Parent */}
              <g className="cursor-pointer" onClick={() => setSelectedActor('Student')}>
                <circle cx="740" cy="88" r="13" fill={selectedActor === 'Student' ? '#065f46' : '#ffffff'} stroke="#065f46" strokeWidth="2" />
                <line x1="740" y1="101" x2="740" y2="132" stroke="#065f46" strokeWidth="2" />
                <line x1="720" y1="114" x2="760" y2="114" stroke="#065f46" strokeWidth="2" />
                <line x1="740" y1="132" x2="725" y2="154" stroke="#065f46" strokeWidth="2" />
                <line x1="740" y1="132" x2="755" y2="154" stroke="#065f46" strokeWidth="2" />
                <text x="740" y="172" textAnchor="middle" className="fill-slate-900 text-[12px] font-semibold">
                  Student (Read Only)
                </text>
              </g>

              <g className="cursor-pointer" onClick={() => setSelectedActor('Parent')}>
                <circle cx="740" cy="222" r="13" fill={selectedActor === 'Parent' ? '#065f46' : '#ffffff'} stroke="#065f46" strokeWidth="2" />
                <line x1="740" y1="235" x2="740" y2="266" stroke="#065f46" strokeWidth="2" />
                <line x1="720" y1="248" x2="760" y2="248" stroke="#065f46" strokeWidth="2" />
                <line x1="740" y1="266" x2="725" y2="288" stroke="#065f46" strokeWidth="2" />
                <line x1="740" y1="266" x2="755" y2="288" stroke="#065f46" strokeWidth="2" />
                <text x="740" y="306" textAnchor="middle" className="fill-slate-900 text-[12px] font-semibold">
                  Parent (PDF & View)
                </text>
              </g>

              {/* Use Case Ovals */}
              {[
                { label: 'Login & Authenticate', y: 74, actors: ['HOD / Lecturer'] },
                { label: 'Add & Manage Classes', y: 120, actors: ['HOD / Lecturer'] },
                { label: 'Manage Subjects & Combos', y: 166, actors: ['HOD / Lecturer'] },
                { label: 'Register & Edit Students', y: 212, actors: ['HOD / Lecturer'] },
                { label: 'Enter & Update Exam Scores', y: 258, actors: ['HOD / Lecturer'] },
                { label: 'Search Result by Matric No', y: 100, x: 500, actors: ['Student', 'Parent'] },
                { label: 'View Result Sheet & GPA', y: 166, x: 500, actors: ['Student', 'Parent', 'HOD / Lecturer'] },
                { label: 'Print / Send PDF to Parent', y: 238, x: 500, actors: ['Student', 'Parent', 'HOD / Lecturer'] },
              ].map((uc, idx) => {
                const cx = uc.x ?? 315;
                const cy = uc.y;
                const highlighted = uc.actors.includes(selectedActor);
                return (
                  <g key={idx}>
                    {uc.actors.includes('HOD / Lecturer') && (
                      <line
                        x1="108"
                        y1="145"
                        x2={cx - 86}
                        y2={cy}
                        stroke={selectedActor === 'HOD / Lecturer' ? '#065f46' : '#cbd5e1'}
                        strokeWidth={selectedActor === 'HOD / Lecturer' ? '1.75' : '1'}
                      />
                    )}
                    {uc.actors.includes('Student') && (
                      <line
                        x1="715"
                        y1="116"
                        x2={cx + 86}
                        y2={cy}
                        stroke={selectedActor === 'Student' ? '#065f46' : '#cbd5e1'}
                        strokeWidth={selectedActor === 'Student' ? '1.75' : '1'}
                      />
                    )}
                    {uc.actors.includes('Parent') && (
                      <line
                        x1="715"
                        y1="248"
                        x2={cx + 86}
                        y2={cy}
                        stroke={selectedActor === 'Parent' ? '#065f46' : '#cbd5e1'}
                        strokeWidth={selectedActor === 'Parent' ? '1.75' : '1'}
                      />
                    )}
                    <ellipse
                      cx={cx}
                      cy={cy}
                      rx="86"
                      ry="18"
                      fill={highlighted ? '#ecfdf5' : '#f8fafc'}
                      stroke={highlighted ? '#065f46' : '#cbd5e1'}
                      strokeWidth="1.5"
                    />
                    <text
                      x={cx}
                      y={cy + 4}
                      textAnchor="middle"
                      className={`text-[10px] font-medium ${highlighted ? 'fill-emerald-950' : 'fill-slate-500'}`}
                    >
                      {uc.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {activeDiagram === 'flowchart' && (
          <div className="space-y-4">
            <svg
              viewBox="0 0 820 270"
              className="w-full h-auto rounded-lg border border-slate-200 bg-slate-50 p-2"
              role="img"
              aria-label="Figure 3.4 System Flowchart"
            >
              {/* Start */}
              <rect x="26" y="108" width="90" height="44" rx="22" fill="#065f46" />
              <text x="71" y="134" textAnchor="middle" className="fill-white text-[11px] font-semibold">
                Start / Home
              </text>
              <line x1="116" y1="130" x2="158" y2="130" stroke="#0f172a" strokeWidth="1.5" />

              {/* Decision Diamond: Role */}
              <polygon points="225,84 292,130 225,176 158,130" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
              <text x="225" y="127" textAnchor="middle" className="fill-slate-900 text-[10px] font-semibold">
                HOD or
              </text>
              <text x="225" y="140" textAnchor="middle" className="fill-slate-900 text-[10px] font-semibold">
                Lecturer?
              </text>

              {/* Top Branch: Staff */}
              <line x1="225" y1="84" x2="225" y2="48" stroke="#0f172a" strokeWidth="1.5" />
              <line x1="225" y1="48" x2="325" y2="48" stroke="#0f172a" strokeWidth="1.5" />
              <text x="272" y="40" textAnchor="middle" className="fill-emerald-800 text-[10px] font-semibold">
                Yes (Staff)
              </text>

              <rect x="325" y="26" width="132" height="44" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="391" y="52" textAnchor="middle" className="fill-slate-900 text-[11px] font-medium">
                Admin Login Auth
              </text>
              <line x1="457" y1="48" x2="496" y2="48" stroke="#0f172a" strokeWidth="1.5" />

              <rect x="496" y="22" width="166" height="52" rx="6" fill="#ecfdf5" stroke="#065f46" strokeWidth="1.5" />
              <text x="579" y="44" textAnchor="middle" className="fill-emerald-950 text-[11px] font-semibold">
                Manage Classes, Subjects,
              </text>
              <text x="579" y="60" textAnchor="middle" className="fill-emerald-950 text-[11px] font-semibold">
                Students & Exam Results
              </text>

              {/* Bottom Branch: Student/Parent */}
              <line x1="225" y1="176" x2="225" y2="212" stroke="#0f172a" strokeWidth="1.5" />
              <line x1="225" y1="212" x2="325" y2="212" stroke="#0f172a" strokeWidth="1.5" />
              <text x="272" y="204" textAnchor="middle" className="fill-slate-600 text-[10px] font-semibold">
                No (Student)
              </text>

              <rect x="325" y="190" width="132" height="44" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="391" y="216" textAnchor="middle" className="fill-slate-900 text-[11px] font-medium">
                Enter Matric No
              </text>
              <line x1="457" y1="212" x2="496" y2="212" stroke="#0f172a" strokeWidth="1.5" />

              <rect x="496" y="186" width="166" height="52" rx="6" fill="#ffffff" stroke="#065f46" strokeWidth="1.5" />
              <text x="579" y="208" textAnchor="middle" className="fill-slate-900 text-[11px] font-semibold">
                Query MySQL Result Sheet
              </text>
              <text x="579" y="224" textAnchor="middle" className="fill-slate-600 text-[10px]">
                View & Download PDF Copy
              </text>

              {/* End node */}
              <line x1="662" y1="48" x2="700" y2="48" stroke="#0f172a" strokeWidth="1.5" />
              <line x1="700" y1="48" x2="700" y2="108" stroke="#0f172a" strokeWidth="1.5" />
              <line x1="662" y1="212" x2="700" y2="212" stroke="#0f172a" strokeWidth="1.5" />
              <line x1="700" y1="212" x2="700" y2="152" stroke="#0f172a" strokeWidth="1.5" />

              <rect x="676" y="108" width="120" height="44" rx="22" fill="#0f172a" />
              <text x="736" y="134" textAnchor="middle" className="fill-white text-[11px] font-semibold">
                Save / Logout
              </text>
            </svg>
            <p className="text-xs text-slate-600">
              Figure 3.4 maps the runtime control flow from the homepage entry point into either authenticated HOD/Lecturer CRUD operations or read-only Student/Parent result retrieval.
            </p>
          </div>
        )}

        {activeDiagram === 'schema' && (
          <div className="space-y-4">
            <svg
              viewBox="0 0 820 390"
              className="w-full h-auto rounded-lg border border-slate-200 bg-slate-50 p-2"
              role="img"
              aria-label="Figure 4.1 6-Table Database Schema"
            >
              {/* Relation connectors */}
              <line x1="410" y1="168" x2="410" y2="230" stroke="#065f46" strokeWidth="1.5" strokeDasharray="4 3" />
              <line x1="520" y1="100" x2="570" y2="100" stroke="#065f46" strokeWidth="1.5" />
              <line x1="680" y1="168" x2="680" y2="230" stroke="#065f46" strokeWidth="1.5" />
              <line x1="520" y1="150" x2="570" y2="260" stroke="#065f46" strokeWidth="1.5" />
              <line x1="250" y1="295" x2="300" y2="295" stroke="#065f46" strokeWidth="1.5" />
              <line x1="250" y1="120" x2="300" y2="255" stroke="#94a3b8" strokeWidth="1.25" strokeDasharray="3 3" />

              {SCHEMA_TABLES.map((tbl) => {
                const isSelected = tbl.id === selectedTable;
                return (
                  <g
                    key={tbl.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedTable(tbl.id)}
                  >
                    <rect
                      x={tbl.x}
                      y={tbl.y}
                      width="220"
                      height="138"
                      rx="8"
                      fill="#ffffff"
                      stroke={isSelected ? '#065f46' : '#cbd5e1'}
                      strokeWidth={isSelected ? '2' : '1.25'}
                    />
                    <rect
                      x={tbl.x}
                      y={tbl.y}
                      width="220"
                      height="28"
                      rx="8"
                      fill={isSelected ? '#065f46' : '#0f172a'}
                    />
                    <rect x={tbl.x} y={tbl.y + 18} width="220" height="10" fill={isSelected ? '#065f46' : '#0f172a'} />
                    <text x={tbl.x + 12} y={tbl.y + 18} className="fill-white text-[11px] font-semibold font-mono">
                      {tbl.name}
                    </text>
                    {tbl.fields.map((field, fIdx) => (
                      <text
                        key={field}
                        x={tbl.x + 12}
                        y={tbl.y + 48 + fIdx * 18}
                        className="fill-slate-700 text-[10px] font-mono"
                      >
                        {field}
                      </text>
                    ))}
                  </g>
                );
              })}
            </svg>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-5 py-4">
              <div className="font-mono text-xs font-semibold text-emerald-800">{activeTable.name}</div>
              <p className="mt-1 text-sm text-slate-700">{activeTable.summary}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
