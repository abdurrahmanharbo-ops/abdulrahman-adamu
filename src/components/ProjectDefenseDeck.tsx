import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Database,
  FileText,
  GraduationCap,
  Layers,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  Play,
  Presentation,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PROJECT_METADATA, RELATED_SYSTEMS_COMPARISON } from '../data/initialData';
import { AppView } from '../types/srms';
import { DiagramId, Diagrams } from './Diagrams';

interface ProjectDefenseDeckProps {
  studentsCount: number;
  classesCount: number;
  subjectsCount: number;
  resultsCount: number;
  bankAccountsCount: number;
  onNavigate: (view: AppView) => void;
}

interface DefenseSlideMeta {
  id: number;
  shortTitle: string;
  chapterTag: string;
  speakerNotesEn: string;
  speakerNotesHa: string;
}

const SLIDES: DefenseSlideMeta[] = [
  {
    id: 1,
    shortTitle: 'Title & Intro',
    chapterTag: 'Opening · Slide 01',
    speakerNotesEn:
      'Greet the Chairman and Panelists. State your full name (Abdurrahman Adamu), Matric No (23/SCC/COM/0020), Supervisor (Dr. Alhassan Adamu), and read the full project title clearly.',
    speakerNotesHa:
      'Fara da gaisuwa ga Shugaban Kwamiti da Malamai. Faɗi sunanka (Abdurrahman Adamu), lambar rajista (23/SCC/COM/0020), sunan Supervisor (Dr. Alhassan Adamu), da cikakken taken aikin.',
  },
  {
    id: 2,
    shortTitle: 'Problem Statement',
    chapterTag: 'Chapter 1 · Slide 02',
    speakerNotesEn:
      'Explain the 4 major problems observed at the Department: scattered Excel files, physical paper damage/loss, students calling lecturers for results, and zero parent visibility.',
    speakerNotesHa:
      'Bayyana matsalolin tsohon tsari: yawan fayilolin Excel masu rikitarwa, haɗarin ɓacewa ko ƙonewar takardu, rashin ganin sakamako daga nesa, da rashin hanyar sanar da iyaye.',
  },
  {
    id: 3,
    shortTitle: 'Aim & Objectives',
    chapterTag: 'Chapter 1 · Slide 03',
    speakerNotesEn:
      'Highlight the core aim and 5 measurable objectives: centralized relational database, automated GPA/CGPA computation, student ID card payment clearance, and parent-ready PDF slips.',
    speakerNotesHa:
      'Faɗi babban burin tsarin da manufofi guda 5: tattara bayanai a wuri guda, lissafin GPA da CGPA kai tsaye, katin shaida bayan biyan kuɗi, da fitar da PDF ga iyaye.',
  },
  {
    id: 4,
    shortTitle: 'Architecture & Stack',
    chapterTag: 'Chapter 3 · Slide 04',
    speakerNotesEn:
      'Walk through the 3-tier architecture (Frontend UI, Business/Security Rules, Relational Schema) and the 5 foundational modules plus university fee/ID card modules.',
    speakerNotesHa:
      'Nuna tsarin hawa 3 (Fuskar mai amfani, Dokokin tsaro da lissafi, da Database mai teburi 6) tare da sassa 5 na asali da sabbin sassa na biyan kuɗi da katin ID.',
  },
  {
    id: 5,
    shortTitle: 'UML & Schema',
    chapterTag: 'Chapters 3 & 4 · Slide 05',
    speakerNotesEn:
      'Click the tabs on the projector to show the Prototyping SDLC, Use Case Diagram, System Flowchart, and 6-Table Database Schema live to the panel.',
    speakerNotesHa:
      'Danna maballin da ke kan zane don nuna Prototyping SDLC, Use Case, Flowchart, da Database Schema mai teburi 6 kai tsaye a kan projector.',
  },
  {
    id: 6,
    shortTitle: 'Live Demo Script',
    chapterTag: 'Chapter 4 · Slide 06',
    speakerNotesEn:
      'Follow the 4-step live demonstration order: 1) Login security lock, 2) Student Dashboard (CGPA, Trend Chart, Course Reg, ID Card), 3) HOD Grading, 4) Owner Portal verification.',
    speakerNotesHa:
      'Bi matakai 4 na gwada manhajar kai tsaye: 1) Kullewar Login, 2) Dashboard ɗin ɗalibi (CGPA, Chart, Course Reg, ID Card), 3) Shigar da maki na HOD, 4) Tabbatar da biya a Owner Portal.',
  },
  {
    id: 7,
    shortTitle: 'System Comparison',
    chapterTag: 'Chapter 2 · Slide 07',
    speakerNotesEn:
      'Compare the legacy manual/Excel workflow against our automated SRMS across accuracy, remote access, PDF transcript speed, and data integrity.',
    speakerNotesHa:
      'Kwatanta tsohon tsarin takarda/Excel da wannan sabon tsarin SRMS ta fuskar gudu, daidaito, tsaro, da sauƙin samun sakamako a waya ko kwamfuta.',
  },
  {
    id: 8,
    shortTitle: 'Security & Testing',
    chapterTag: 'Chapter 4 · Slide 08',
    speakerNotesEn:
      'Emphasize strict role isolation (unauthenticated users locked to Login), strong password validation, 10 MB passport photo optimization, and payment-gated ID card printing.',
    speakerNotesHa:
      'Jaddada tsaron tsarin: babu wanda zai ga bayanan wani ba tare da Login ba, binciken ƙarfin password, iyakar hoto 10 MB, da hana buga ID Card sai an biya kuɗi.',
  },
  {
    id: 9,
    shortTitle: 'Conclusion & Q&A',
    chapterTag: 'Chapter 5 · Slide 09',
    speakerNotesEn:
      'Summarize the impact of the project, state future recommendations (cloud backup & SMS alerts), and review the 5 likely panel questions below.',
    speakerNotesHa:
      'Kammala bayanin da nasarorin aikin, shawarwari na gaba, sannan ka shirya amsa tambayoyin kwamiti guda 5 da ke ƙasa.',
  },
];

export function ProjectDefenseDeck({
  studentsCount,
  classesCount,
  subjectsCount,
  resultsCount,
  bankAccountsCount,
  onNavigate,
}: ProjectDefenseDeckProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeDiagram, setActiveDiagram] = useState<DiagramId>('schema');
  const [showNotes, setShowNotes] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const currentSlide = SLIDES[slideIndex];

  const goNext = useCallback(() => {
    setSlideIndex((prev) => Math.min(SLIDES.length - 1, prev + 1));
  }, []);

  const goPrev = useCallback(() => {
    setSlideIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen errors if blocked by iframe/browser policy
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setShowNotes((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goNext, goPrev, toggleFullscreen]);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-[calc(100vh-120px)] bg-slate-950 text-white">
      <div className="mx-auto max-w-[1440px] px-5 py-6 lg:px-10">
        {/* Presenter Control Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
              <Presentation className="h-4 w-4" />
              <span>Projector Defense Deck</span>
            </div>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="font-mono text-xs text-slate-300 tabular-nums">
              Slide {slideIndex + 1} / {SLIDES.length}
            </span>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
            <span className="hidden sm:inline text-xs font-medium text-blue-400">
              {currentSlide.chapterTag}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Rehearsal / Defense Timer */}
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5">
              <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
                {formatTimer(elapsedSeconds)}
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((prev) => !prev)}
                aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
                className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setElapsedSeconds(0);
                }}
                aria-label="Reset timer"
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowNotes((prev) => !prev)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                showNotes
                  ? 'border-blue-600 bg-blue-700 text-white'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {showNotes ? 'Hide Speaker Notes (N)' : 'Show Speaker Notes (N)'}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap shrink-0"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>Exit Fullscreen (F)</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Projector Fullscreen (F)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('owner-portal')}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Owner Portal
            </button>
          </div>
        </div>

        {/* Slide Index Jump Strip */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
          {SLIDES.map((s, idx) => {
            const isActive = idx === slideIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlideIndex(idx)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-800 bg-slate-900 text-slate-300 hover:border-blue-600 hover:text-white'
                }`}
              >
                {String(idx + 1).padStart(2, '0')}. {s.shortTitle}
              </button>
            );
          })}
        </div>

        {/* Main 16:9 High-Contrast Projector Stage */}
        <div className="mt-4 rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-7 shadow-2xl lg:min-h-[540px] lg:p-12">
          {/* SLIDE 1: TITLE & OPENING */}
          {slideIndex === 0 && (
            <div className="flex h-full flex-col justify-between gap-10">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-emerald-400">
                  <GraduationCap className="h-5 w-5" />
                  <span>{PROJECT_METADATA.institution}</span>
                </div>
                <div className="font-mono text-sm font-medium text-blue-400">
                  {PROJECT_METADATA.department} · {PROJECT_METADATA.date}
                </div>
              </div>

              <div className="space-y-6 py-2">
                <div className="text-xs font-semibold uppercase tracking-widest text-blue-400">
                  Final Project Defense Presentation
                </div>
                <h1 className="max-w-5xl font-display text-3xl font-semibold leading-tight text-white sm:text-4xl lg:text-5xl [text-wrap:balance]">
                  {PROJECT_METADATA.title}
                </h1>
                <p className="max-w-3xl text-base leading-relaxed text-slate-300 lg:text-lg">
                  An automated, role-isolated web platform replacing manual paper grading and standalone Excel spreadsheets with centralized relational academic records, automated GPA/CGPA analytics, fee-cleared Student ID cards, and parent-ready PDF transcripts.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-slate-800 pt-6 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                  <div className="text-xs text-slate-400">Presented By</div>
                  <div className="mt-1 text-lg font-semibold text-white">{PROJECT_METADATA.author}</div>
                  <div className="font-mono text-sm text-emerald-400">{PROJECT_METADATA.matricNo}</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                  <div className="text-xs text-slate-400">Project Supervisor</div>
                  <div className="mt-1 text-lg font-semibold text-white">{PROJECT_METADATA.supervisor}</div>
                  <div className="text-sm text-blue-400">{PROJECT_METADATA.department}</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                  <div className="text-xs text-slate-400">Projector Controls</div>
                  <div className="mt-1 text-sm font-semibold text-white">
                    Press <span className="font-mono text-emerald-400">→</span> / <span className="font-mono text-emerald-400">←</span> to navigate
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    Press <span className="font-mono text-blue-400">F</span> for Fullscreen · <span className="font-mono text-blue-400">N</span> for Notes
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 2: PROBLEM STATEMENT */}
          {slideIndex === 1 && (
            <div className="space-y-8">
              <div className="border-b border-slate-800 pb-4">
                <div className="text-xs font-semibold uppercase tracking-widest text-blue-400">
                  Chapter 1 · Statement of the Problem
                </div>
                <h2 className="mt-2 font-display text-3xl font-semibold text-white lg:text-4xl">
                  Why the Manual & Excel Result Workflow Fails
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {[
                  {
                    num: '01',
                    title: 'Fragmented Excel & Paper Ledgers',
                    desc: 'Lecturers maintain separate, unlinked Microsoft Excel sheets and paper scorebooks, creating duplicate data entry and formula errors during semester compilation.',
                    accent: 'border-emerald-700/70',
                  },
                  {
                    num: '02',
                    title: 'Risk of Physical Record Loss',
                    desc: 'Paper result files and local spreadsheet copies face permanent loss from misplacement, physical wear, unauthorized edits, or hardware failure.',
                    accent: 'border-blue-700/70',
                  },
                  {
                    num: '03',
                    title: 'Zero Remote Student Result Access',
                    desc: 'Students cannot verify grades online from home and must queue at departmental noticeboards or repeatedly call lecturers and course representatives.',
                    accent: 'border-blue-700/70',
                  },
                  {
                    num: '04',
                    title: 'No Parent Visibility or Clearance Integration',
                    desc: 'Parents lack official PDF academic transcripts, and manual verification of fee receipts before ID card issuance delays exam clearance.',
                    accent: 'border-emerald-700/70',
                  },
                ].map((item) => (
                  <div
                    key={item.num}
                    className={`rounded-xl border ${item.accent} bg-slate-900/80 p-6`}
                  >
                    <div className="font-mono text-sm font-semibold text-emerald-400">
                      Problem {item.num}
                    </div>
                    <h3 className="mt-2 text-xl font-semibold text-white">{item.title}</h3>
                    <p className="mt-2 text-base leading-relaxed text-slate-300">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 3: AIM & OBJECTIVES */}
          {slideIndex === 2 && (
            <div className="space-y-8">
              <div className="border-b border-slate-800 pb-4">
                <div className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                  Chapter 1 · Aim & Specific Objectives
                </div>
                <h2 className="mt-2 font-display text-3xl font-semibold text-white lg:text-4xl">
                  Research Aim & System Objectives
                </h2>
              </div>

              <div className="rounded-xl border border-blue-700/70 bg-blue-950/30 p-6">
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                  Primary Aim
                </div>
                <p className="mt-2 text-lg leading-relaxed text-white lg:text-xl">
                  To design and implement an automated, secure, web-based Student Result Management System for the Department of Computer Science, Jigawa State University of Medical and Allied Health Science Majia.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    title: '1. Centralized Relational Storage',
                    body: 'Replace scattered spreadsheets with a normalized 6-table relational schema enforcing foreign-key consistency.',
                  },
                  {
                    title: '2. Automated GPA & CGPA Engine',
                    body: 'Compute semester GPA, cumulative CGPA, carryover detection, and Recharts longitudinal performance trends instantly.',
                  },
                  {
                    title: '3. Course Registration & Validation',
                    body: 'Allow students to register semester courses against departmental level unit limits and download printable course forms.',
                  },
                  {
                    title: '4. Fee-Gated Student ID Card',
                    body: 'Integrate multi-bank payment registration and Owner verification before unlocking official ID card printing.',
                  },
                  {
                    title: '5. Official PDF Transcripts & Parent Dispatch',
                    body: 'Generate crisp A4 PDF transcripts and log parent academic report dispatches with a single click.',
                  },
                  {
                    title: '6. Strict Role-Based Access Lock',
                    body: 'Lock all unauthenticated traffic to Login/Sign In and strictly separate Student, Staff, and Owner consoles.',
                  },
                ].map((obj) => (
                  <div
                    key={obj.title}
                    className="rounded-xl border border-slate-800 bg-slate-900/75 p-5"
                  >
                    <div className="text-base font-semibold text-emerald-400">{obj.title}</div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">{obj.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 4: ARCHITECTURE & STACK */}
          {slideIndex === 3 && (
            <div className="space-y-8">
              <div className="border-b border-slate-800 pb-4">
                <div className="text-xs font-semibold uppercase tracking-widest text-blue-400">
                  Chapter 3 · Architecture & Modules
                </div>
                <h2 className="mt-2 font-display text-3xl font-semibold text-white lg:text-4xl">
                  System Architecture & Technology Stack
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-xl border border-blue-700/70 bg-slate-900/80 p-6">
                  <div className="flex items-center gap-2 text-sm font-semibold text-blue-400">
                    <Monitor className="h-4 w-4" />
                    <span>Layer 1 · Presentation Tier</span>
                  </div>
                  <h3 className="mt-3 text-xl font-semibold text-white">Role-Scoped Web UI</h3>
                  <ul className="mt-3 space-y-2 text-sm text-slate-300 list-disc pl-5">
                    <li>Interactive Student, HOD/Lecturer, and Owner interfaces</li>
                    <li>Responsive desktop & mobile layout (HTML5, CSS3, Tailwind, TypeScript)</li>
                    <li>Recharts GPA trend visualization & jsPDF A4 export</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-emerald-700/70 bg-slate-900/80 p-6">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                    <Layers className="h-4 w-4" />
                    <span>Layer 2 · Core Application Logic</span>
                  </div>
                  <h3 className="mt-3 text-xl font-semibold text-white">5 Core + 4 Extended Modules</h3>
                  <ul className="mt-3 space-y-2 text-sm text-slate-300 list-disc pl-5">
                    <li>Core: User Auth, Student, Subject, Class/Course, Result</li>
                    <li>Extended: Course Registration, Fee & Bank Accounts, ID Card Clearance, Academic Calendar</li>
                    <li>5.0 University Grade Point engine (CA 30 + Exam 70)</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-700 bg-slate-900/80 p-6">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                    <Database className="h-4 w-4" />
                    <span>Layer 3 · Relational Persistence</span>
                  </div>
                  <h3 className="mt-3 text-xl font-semibold text-white">6-Table Schema & Django Stack</h3>
                  <ul className="mt-3 space-y-2 text-sm text-slate-300 list-disc pl-5">
                    <li>Python 3.2 / Django 4.4 / MySQL 8.2 production blueprint</li>
                    <li>Foreign-key integrity across Student, Class, Subject & Result</li>
                    <li>Prototyping SDLC methodology for rapid stakeholder refinement</li>
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Project Stack Summary
                </div>
                <div className="mt-3 flex flex-wrap gap-3">
                  {PROJECT_METADATA.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 font-mono text-sm font-semibold text-emerald-400"
                    >
                      {tech}
                    </span>
                  ))}
                  <span className="rounded-lg border border-blue-800 bg-blue-950/60 px-4 py-2 font-mono text-sm font-semibold text-blue-300">
                    {PROJECT_METADATA.methodology}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 5: INTERACTIVE DIAGRAMS */}
          {slideIndex === 4 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                    Chapters 3 & 4 · Interactive Diagrams
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-white lg:text-3xl">
                    SDLC, Use Case, Flowchart & 6-Table Database Schema
                  </h2>
                </div>
                <div className="text-xs text-slate-400">
                  Click any figure tab or diagram node below during presentation
                </div>
              </div>

              <div className="text-slate-900">
                <Diagrams activeDiagram={activeDiagram} onSelectDiagram={setActiveDiagram} />
              </div>
            </div>
          )}

          {/* SLIDE 6: LIVE SYSTEM METRICS & DEMO WALKTHROUGH */}
          {slideIndex === 5 && (
            <div className="space-y-8">
              <div className="border-b border-slate-800 pb-4">
                <div className="text-xs font-semibold uppercase tracking-widest text-blue-400">
                  Chapter 4 · Live Software Walkthrough
                </div>
                <h2 className="mt-2 font-display text-3xl font-semibold text-white lg:text-4xl">
                  Live System Metrics & Projector Demo Sequence
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                {[
                  { label: 'Registered Students', value: studentsCount, color: 'text-emerald-400' },
                  { label: 'Active Classes', value: classesCount, color: 'text-blue-400' },
                  { label: 'Departmental Courses', value: subjectsCount, color: 'text-white' },
                  { label: 'Published Exam Results', value: resultsCount, color: 'text-emerald-400' },
                  { label: 'Bank Accounts', value: bankAccountsCount, color: 'text-blue-400' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-800 bg-slate-900/80 p-5"
                  >
                    <div className="text-xs text-slate-400">{stat.label}</div>
                    <div className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${stat.color}`}>
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  {
                    step: 'Step 1 · Security & Registration Gate',
                    detail:
                      'Show that unauthenticated visitors are strictly locked to Login/Sign In with real-time password strength checks and 10 MB passport upload during registration.',
                  },
                  {
                    step: 'Step 2 · Student Portal Capabilities',
                    detail:
                      'Sign in as a student to demonstrate CGPA calculation, Recharts GPA trend chart, semester Course Registration, Academic Calendar, and downloadable PDF transcripts.',
                  },
                  {
                    step: 'Step 3 · HOD & Lecturer Grading Console',
                    detail:
                      'Open the Staff Console to add courses/classes, enter CA (30) + Exam (70) scores, and publish student grades with automatic GPA updates.',
                  },
                  {
                    step: 'Step 4 · Owner Control Center (Abdurrahman Adamu)',
                    detail:
                      'Demonstrate payment verification across multiple university bank accounts unlocking the student’s printable Digital ID Card.',
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="rounded-xl border border-slate-800 bg-slate-900/75 p-5"
                  >
                    <div className="text-base font-semibold text-emerald-400">{item.step}</div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{item.detail}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('staff-dashboard')}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600 whitespace-nowrap shrink-0"
                >
                  <Users className="h-4 w-4" />
                  <span>Open HOD / Staff Console Live</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('owner-portal')}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600 whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Open Owner Portal Live</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('research-paper')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Open Full Thesis & Code</span>
                </button>
              </div>
            </div>
          )}

          {/* SLIDE 7: EXISTING VS PROPOSED COMPARISON */}
          {slideIndex === 6 && (
            <div className="space-y-6">
              <div className="border-b border-slate-800 pb-4">
                <div className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                  Chapter 2 · Comparative Evaluation
                </div>
                <h2 className="mt-2 font-display text-3xl font-semibold text-white lg:text-4xl">
                  Existing Manual Workflow vs Proposed JSUMAHS Majia SRMS
                </h2>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/70">
                <table className="w-full text-left text-sm lg:text-base">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950 text-xs uppercase tracking-wider text-slate-400">
                      <th className="px-5 py-3.5">Evaluation Criterion</th>
                      <th className="px-5 py-3.5">Legacy Paper & Excel</th>
                      <th className="px-5 py-3.5 text-emerald-400">Proposed SRMS Platform</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {[
                      {
                        criterion: 'Result Computation & GPA',
                        existing: 'Manual calculator & error-prone Excel sheets',
                        proposed: 'Automated 5.0 GPA / CGPA & carryover tracking',
                      },
                      {
                        criterion: 'Student & Parent Access',
                        existing: 'Physical noticeboards or phone calls to lecturers',
                        proposed: 'Instant private dashboard & parent PDF dispatch',
                      },
                      {
                        criterion: 'ID Card & Fee Clearance',
                        existing: 'Manual paper receipt checking at bursary',
                        proposed: 'Multi-bank payment tracking with ID Card print lock',
                      },
                      {
                        criterion: 'Data Security & Integrity',
                        existing: 'Exposed local spreadsheets & risk of file loss',
                        proposed: 'Strict login lock, role isolation & 6-table relational integrity',
                      },
                    ].map((row) => (
                      <tr key={row.criterion} className="hover:bg-slate-800/40">
                        <td className="px-5 py-3.5 font-semibold text-white">{row.criterion}</td>
                        <td className="px-5 py-3.5 text-slate-400">{row.existing}</td>
                        <td className="px-5 py-3.5 font-medium text-emerald-300">{row.proposed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/50">
                <div className="border-b border-slate-800 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-blue-400">
                  Table 2.1 · Benchmark vs Existing School Management Systems
                </div>
                <table className="w-full text-left text-xs lg:text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950 text-slate-400">
                      <th className="px-4 py-2.5">Feature</th>
                      <th className="px-4 py-2.5 text-emerald-400">Our SRMS</th>
                      <th className="px-4 py-2.5">Fekara</th>
                      <th className="px-4 py-2.5">SchoolTime</th>
                      <th className="px-4 py-2.5">Fedena</th>
                      <th className="px-4 py-2.5">AscendSMS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {RELATED_SYSTEMS_COMPARISON.map((row) => (
                      <tr key={row.feature}>
                        <td className="px-4 py-2 font-medium text-white">{row.feature}</td>
                        <td className="px-4 py-2 font-semibold text-emerald-400">{row.srms ? 'Yes' : 'No'}</td>
                        <td className="px-4 py-2 text-slate-400">{row.fekara ? 'Yes' : 'No'}</td>
                        <td className="px-4 py-2 text-slate-400">{row.schoolTime ? 'Yes' : 'No'}</td>
                        <td className="px-4 py-2 text-slate-400">{row.fedena ? 'Yes' : 'No'}</td>
                        <td className="px-4 py-2 text-slate-400">{row.ascendSms ? 'Yes' : 'No'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SLIDE 8: SECURITY & TESTING */}
          {slideIndex === 7 && (
            <div className="space-y-8">
              <div className="border-b border-slate-800 pb-4">
                <div className="text-xs font-semibold uppercase tracking-widest text-blue-400">
                  Chapter 4 · Verification, Security & Quality Assurance
                </div>
                <h2 className="mt-2 font-display text-3xl font-semibold text-white lg:text-4xl">
                  Access Control, Validation & Functional Testing
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {[
                  {
                    title: 'Strict Unauthenticated Route Lock',
                    desc: 'Visitors cannot view any student scores, dashboards, or staff records via UI links or URL manipulation; every unauthenticated route locks to Login / Sign In.',
                  },
                  {
                    title: 'Real-Time Password Strength & Reset Flow',
                    desc: 'Registration enforces 8+ character strong passwords with uppercase, lowercase, number, and symbol checks, alongside a 2-step Forgot Password verification flow.',
                  },
                  {
                    title: 'Payment-Cleared Digital Student ID Card',
                    desc: 'Passport uploads support up to 10 MB images, and printable Student ID cards remain locked until the ₦2,500 ID Card Fee is verified by the Owner.',
                  },
                  {
                    title: 'Automated Functional & Build Verification',
                    desc: 'Strict TypeScript type safety, relational CRUD verification, GTmetrix optimization guidelines, and A4 PDF generation tested for zero layout breakage.',
                  },
                ].map((card) => (
                  <div
                    key={card.title}
                    className="flex items-start gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-6"
                  >
                    <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-emerald-400" />
                    <div>
                      <h3 className="text-lg font-semibold text-white">{card.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-300">{card.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 9: CONCLUSION & Q&A PREP */}
          {slideIndex === 8 && (
            <div className="space-y-7">
              <div className="border-b border-slate-800 pb-4">
                <div className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                  Chapter 5 · Conclusion & Defense Q&A Preparation
                </div>
                <h2 className="mt-2 font-display text-3xl font-semibold text-white lg:text-4xl">
                  Conclusion, Recommendations & Panel Q&A Guide
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="space-y-4 rounded-xl border border-emerald-700/60 bg-slate-900/80 p-6 lg:col-span-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                    <Award className="h-4 w-4" />
                    <span>Summary & Future Recommendations</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-300">
                    The automated SRMS successfully eliminates manual grading delays, secures student data behind strict role authentication, and empowers students, lecturers, and university administrators at JSUMAHS Majia.
                  </p>
                  <ul className="space-y-2 text-sm text-slate-300 list-disc pl-5">
                    <li>Deploy centrally on university cloud/intranet server with daily automated backups.</li>
                    <li>Add live SMS/email gateway integration for instant parent transcript notifications.</li>
                    <li>Extend module support to additional faculties across JSUMAHS Majia.</li>
                  </ul>
                </div>

                <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/80 p-6 lg:col-span-7">
                  <div className="flex items-center gap-2 text-sm font-semibold text-blue-400">
                    <Sparkles className="h-4 w-4" />
                    <span>5 Likely Panel Questions & Crisp Answers</span>
                  </div>
                  <div className="divide-y divide-slate-800 text-sm">
                    {[
                      {
                        q: '1. Why did you choose the Prototyping SDLC Model?',
                        a: 'It allows early evaluation by HODs and lecturers so grading workflows and missing features are refined before final deployment.',
                      },
                      {
                        q: '2. How do you prevent unauthorized users from viewing results?',
                        a: 'All unauthenticated requests are locked to Login/Sign In, and each role (Student, Staff, Owner) is isolated to its own authorized dashboard.',
                      },
                      {
                        q: '3. How is CGPA computed across multiple semesters?',
                        a: 'Total Quality Points (Grade Point × Credit Units) divided by Total Credit Units across all recorded semesters on the 5.0 scale.',
                      },
                      {
                        q: '4. How do you prevent duplicate student registration?',
                        a: 'Matriculation Numbers are validated for uniqueness on registration; duplicate entries are rejected with a prompt to sign in.',
                      },
                      {
                        q: '5. Why lock Student ID Card printing behind fee verification?',
                        a: 'To enforce financial clearance so only students whose ₦2,500 ID Card Fee is verified by the Owner can print official cards.',
                      },
                    ].map((qa) => (
                      <div key={qa.q} className="py-2.5">
                        <div className="font-semibold text-white">{qa.q}</div>
                        <div className="mt-0.5 text-xs leading-relaxed text-slate-300">{qa.a}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Slide Controls + Optional Bilingual Speaker Notes */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={goPrev}
            disabled={slideIndex === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Previous Slide</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-400">
            <FileText className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              {PROJECT_METADATA.author} ({PROJECT_METADATA.matricNo}) · {PROJECT_METADATA.institution}
            </span>
          </div>

          <button
            type="button"
            onClick={goNext}
            disabled={slideIndex === SLIDES.length - 1}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <span>Next Slide</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {showNotes && (
          <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-900/90 p-5 md:grid-cols-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Speaker Guide (Hausa)
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {currentSlide.speakerNotesHa}
              </p>
            </div>
            <div className="border-t border-slate-800 pt-3 md:border-t-0 md:border-l md:pl-5 md:pt-0">
              <div className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                Speaking Cue (English)
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {currentSlide.speakerNotesEn}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
