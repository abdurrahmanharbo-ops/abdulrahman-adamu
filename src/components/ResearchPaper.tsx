import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import {
  DJANGO_SOURCE_FILES,
  GTMETRIX_RULES,
  PROJECT_METADATA,
  RELATED_SYSTEMS_COMPARISON,
  RELATED_WORKS_DETAILS,
  THESIS_REFERENCES,
} from '../data/initialData';
import { DiagramId, Diagrams } from './Diagrams';

export function ResearchPaper() {
  const [activeDiagram, setActiveDiagram] = useState<DiagramId>('prototype');
  const [activeCodeFile, setActiveCodeFile] = useState<string>('models.py');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  const handleCopyCode = async (fileKey: string) => {
    try {
      await navigator.clipboard.writeText(DJANGO_SOURCE_FILES[fileKey].code);
      setCopiedFile(fileKey);
      setTimeout(() => setCopiedFile(null), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const sections = [
    { id: 'front-matter', label: 'Abstract & Front Matter' },
    { id: 'chapter-1', label: 'Chapter 1: Introduction' },
    { id: 'chapter-2', label: 'Chapter 2: Literature & Comparison' },
    { id: 'chapter-3', label: 'Chapter 3: Methodology & Diagrams' },
    { id: 'chapter-4', label: 'Chapter 4: Implementation & Testing' },
    { id: 'chapter-5', label: 'Chapter 5: Conclusion & References' },
    { id: 'source-code', label: 'Django Source Code' },
  ];

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-10 lg:px-10">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Sticky Chapter Navigator */}
        <aside className="lg:col-span-3">
          <div className="sticky top-24 rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-semibold text-emerald-800">Project Research Work</div>
            <div className="mt-1 text-sm font-semibold text-slate-900">Table of Contents</div>
            <nav className="mt-4 space-y-1">
              {sections.map((sec) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="block rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950"
                >
                  {sec.label}
                </a>
              ))}
            </nav>

            <div className="mt-5 border-t border-slate-200 pt-4 text-xs text-slate-500 space-y-1">
              <div className="font-semibold text-slate-800">{PROJECT_METADATA.author}</div>
              <div className="font-mono tabular-nums">{PROJECT_METADATA.matricNo}</div>
              <div>Supervisor: {PROJECT_METADATA.supervisor}</div>
              <div>{PROJECT_METADATA.date}</div>
            </div>
          </div>
        </aside>

        {/* Main Academic Paper Content */}
        <div className="space-y-12 lg:col-span-9">
          {/* Front Matter & Abstract */}
          <section id="front-matter" className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-8">
            <div className="text-xs font-medium text-emerald-800">
              {PROJECT_METADATA.institution} · {PROJECT_METADATA.department}
            </div>
            <h1 className="mt-2 font-display text-3xl font-semibold text-slate-950 [text-wrap:balance]">
              {PROJECT_METADATA.title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <span>Author: <strong className="text-slate-900">{PROJECT_METADATA.author}</strong></span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{PROJECT_METADATA.matricNo}</span>
              <span aria-hidden="true">·</span>
              <span>Supervisor: <strong className="text-slate-900">{PROJECT_METADATA.supervisor}</strong></span>
              <span aria-hidden="true">·</span>
              <span>{PROJECT_METADATA.date}</span>
            </div>

            <div className="mt-8 border-t border-slate-200 pt-6">
              <h2 className="font-sans text-base font-semibold text-slate-900">Abstract</h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                In this project, an automated platform for managing results of all categories of students in a seamless and interactive manner is presented. The system was developed using Python, Django, CSS, HTML, and MySQL and hosted locally using the Django web server. The software development methodology adopted is a Prototyping Model. The data used were obtained from the Department of Computer Science, Jigawa State University of Medical and Allied Health Science Majia. Functional decomposition of the system and its key modules are provided alongside a use case diagram showing the different categories of system users and their associated functionalities.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Dedication</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Dedicated to God Almighty for the strength, aspiration, love, and grace given throughout the period of this project research work.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Acknowledgement</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Gratitude to Dr. Alhassan Adamu (Project Supervisor), Dr. Isah Muhammad, parents (Dr. Isah Muhammad & Dr. Ibrahim Babangida Babura), brothers (Okpako Emmanuel, Apst. Godwin Otaoghene), sisters (Okpako Evelyn, Okpako Precious), and the Computer Science PGD/Undergraduate cohort at Jigawa State University of Medical and Allied Health Science Majia.
                </p>
              </div>
            </div>
          </section>

          {/* Chapter 1 */}
          <section id="chapter-1" className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-8 space-y-6">
            <div>
              <div className="text-xs font-medium text-emerald-800">Chapter One</div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-slate-950">
                Introduction & Problem Definition
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">1.2 Statement of the Problem</h3>
                <ul className="mt-2 space-y-2 text-sm text-slate-600 list-disc pl-5">
                  <li>Manual exam record keeping and standalone Microsoft Excel spreadsheets are time-consuming and redundant for HODs and lecturers.</li>
                  <li>Physical paper records risk accidental loss, misplacement, or fire damage.</li>
                  <li>Students cannot check results remotely and must call lecturers, HODs, or course representatives.</li>
                  <li>Parents lack direct visibility into children’s academic performance or a messaging/PDF channel with lecturers.</li>
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">1.3 Aim, Objectives & 5 Core Modules</h3>
                <ul className="mt-2 space-y-2 text-sm text-slate-600 list-disc pl-5">
                  <li>Design and implement a web-based Student Result Management System for Jigawa State University of Medical and Allied Health Science Majia.</li>
                  <li>Enable HODs and lecturers to manage student records, classes, subjects, and exam scores centrally.</li>
                  <li>Allow students to look up results via Matriculation Number and print or save PDF result sheets.</li>
                  <li>Facilitate sending student result PDFs directly to parents.</li>
                </ul>
                <div className="mt-4 text-xs text-slate-500">
                  Modules: <span className="font-medium text-slate-800">User · Student · Subject · Course · Result</span>
                </div>
              </div>
            </div>
          </section>

          {/* Chapter 2 */}
          <section id="chapter-2" className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-8 space-y-6">
            <div>
              <div className="text-xs font-medium text-emerald-800">Chapter Two</div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-slate-950">
                Literature Review & Comparative Evaluation
              </h2>
            </div>

            {/* Table 2.1 */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Table 2.1: Comparison Between SRMS and Related Systems
              </h3>
              <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                      <th className="px-4 py-3 font-semibold">Features</th>
                      <th className="px-4 py-3 text-center font-semibold text-emerald-900">SRMS (Ours)</th>
                      <th className="px-4 py-3 text-center font-semibold">FeKara</th>
                      <th className="px-4 py-3 text-center font-semibold">School Time</th>
                      <th className="px-4 py-3 text-center font-semibold">Fedena</th>
                      <th className="px-4 py-3 text-center font-semibold">Ascend SMS</th>
                      <th className="px-4 py-3 text-center font-semibold">SchoolTool</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {RELATED_SYSTEMS_COMPARISON.map((row) => (
                      <tr key={row.feature} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">{row.feature}</td>
                        {[row.srms, row.fekara, row.schoolTime, row.fedena, row.ascendSms, row.schoolTool].map(
                          (supported, idx) => (
                            <td key={idx} className="px-4 py-3 text-center font-mono font-semibold">
                              {supported ? (
                                <span className="text-emerald-700">Yes</span>
                              ) : (
                                <span className="text-slate-400">No</span>
                              )}
                            </td>
                          )
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Related Works Breakdown */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {RELATED_WORKS_DETAILS.map((work) => (
                <div key={work.name} className="rounded-lg border border-slate-200 p-4">
                  <div className="flex items-baseline justify-between">
                    <h4 className="text-sm font-semibold text-slate-900">{work.name}</h4>
                    <span className="text-xs text-slate-500">{work.citation}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-700">
                    <strong className="text-emerald-800">Advantage:</strong> {work.advantage}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-600">
                    <strong className="text-slate-800">Limitation:</strong> {work.disadvantage}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Chapter 3 & Interactive Diagrams */}
          <section id="chapter-3" className="scroll-mt-24 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4">
              <div className="text-xs font-medium text-emerald-800">Chapter Three</div>
              <h2 className="font-display text-2xl font-semibold text-slate-950">
                System Analysis, Prototyping SDLC & Architecture
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                The Prototyping Model reduces technical risk and development cost by delivering an early functional system for HOD, lecturer, and student evaluation. System design progresses through Conceptual, Logical, and Physical design stages alongside minimum hardware (Pentium III 630MHz, 4GB+ RAM, 350GB+ disk) and software specifications (Windows 10+, Python 3.2, Django 4.4, MySQL 8.2).
              </p>
            </div>

            <Diagrams activeDiagram={activeDiagram} onSelectDiagram={setActiveDiagram} />
          </section>

          {/* Chapter 4: Testing & GTMetrix */}
          <section id="chapter-4" className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-8 space-y-6">
            <div>
              <div className="text-xs font-medium text-emerald-800">Chapter Four</div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-slate-950">
                Implementation & GTMetrix Performance Rules (Table 4.1)
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Both functionality testing (database connection, CRUD forms, deletion, and query integrity) and browser performance evaluation via GTMetrix on Mozilla Firefox were conducted against 23 optimization rules:
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {GTMETRIX_RULES.map((rule, idx) => (
                <div
                  key={rule}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800"
                >
                  <span className="font-mono font-semibold text-emerald-800 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{rule}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Chapter 5: Summary, Conclusion & References */}
          <section id="chapter-5" className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-8 space-y-6">
            <div>
              <div className="text-xs font-medium text-emerald-800">Chapter Five</div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-slate-950">
                Summary, Conclusion & References
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                The Jigawa State University of Medical and Allied Health Science Majia Student Result Management System successfully eliminates paper-based grading bottlenecks, maintains referential integrity across student, class, subject, and result records, and empowers both students and parents with instant web and PDF access.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <h3 className="text-sm font-semibold text-slate-900">Academic References</h3>
              <ol className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 list-decimal pl-5">
                {THESIS_REFERENCES.map((ref) => (
                  <li key={ref}>{ref}</li>
                ))}
              </ol>
            </div>
          </section>

          {/* Django Source Code Browser */}
          <section id="source-code" className="scroll-mt-24 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="font-sans text-base font-semibold text-slate-900">
                  Django Backend Source Code (Subjects Module)
                </h2>
                <p className="text-xs text-slate-500">
                  {DJANGO_SOURCE_FILES[activeCodeFile].filename} — {DJANGO_SOURCE_FILES[activeCodeFile].module}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
                {Object.keys(DJANGO_SOURCE_FILES).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveCodeFile(key)}
                    className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                      activeCodeFile === key
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative bg-slate-950 p-6 text-slate-100">
              <button
                type="button"
                onClick={() => handleCopyCode(activeCodeFile)}
                className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                {copiedFile === activeCodeFile ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <pre className="overflow-x-auto font-mono text-xs leading-relaxed">
                <code>{DJANGO_SOURCE_FILES[activeCodeFile].code}</code>
              </pre>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
