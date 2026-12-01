import {
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Presentation,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SiteSettings, Student, Subject } from '../types/srms';
import {
  buildStudyMaterialsForCourses,
  downloadStudyMaterialPdf,
  generateStudyMaterialPreview,
  StudyMaterialItem,
  StudyMaterialType,
} from '../utils/studyMaterialsPdf';

interface StudyMaterialsPanelProps {
  student: Student;
  registeredCourses: Subject[];
  siteSettings: SiteSettings;
}

export function StudyMaterialsPanel({
  student,
  registeredCourses,
  siteSettings,
}: StudyMaterialsPanelProps) {
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'All' | StudyMaterialType>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<{
    material: StudyMaterialItem;
    blobUrl: string;
    fileName: string;
  } | null>(null);
  const [previewViewMode, setPreviewViewMode] = useState<'pdf' | 'outline'>('pdf');

  const allMaterials = useMemo(
    () => buildStudyMaterialsForCourses(registeredCourses),
    [registeredCourses]
  );

  useEffect(() => {
    return () => {
      if (previewItem?.blobUrl) {
        URL.revokeObjectURL(previewItem.blobUrl);
      }
    };
  }, [previewItem]);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allMaterials.filter((item) => {
      const matchesCourse = courseFilter === 'all' || item.subjectId === courseFilter;
      const matchesType = typeFilter === 'All' || item.materialType === typeFilter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.courseCode.toLowerCase().includes(q) ||
        item.courseTitle.toLowerCase().includes(q) ||
        item.lecturer.toLowerCase().includes(q) ||
        item.keyTopics.some((t) => t.toLowerCase().includes(q));
      return matchesCourse && matchesType && matchesQuery;
    });
  }, [allMaterials, courseFilter, typeFilter, searchQuery]);

  const handleOpenPreview = (material: StudyMaterialItem) => {
    const { blobUrl, fileName } = generateStudyMaterialPreview({
      material,
      student,
      siteSettings,
    });
    setPreviewItem((prev) => {
      if (prev?.blobUrl) {
        URL.revokeObjectURL(prev.blobUrl);
      }
      return { material, blobUrl, fileName };
    });
    setPreviewViewMode('pdf');
  };

  const handleClosePreview = () => {
    setPreviewItem((prev) => {
      if (prev?.blobUrl) {
        URL.revokeObjectURL(prev.blobUrl);
      }
      return null;
    });
  };

  const handleDownload = (material: StudyMaterialItem) => {
    const file = downloadStudyMaterialPdf({
      material,
      student,
      siteSettings,
    });
    setNotice(`Downloaded ${material.materialType} PDF: ${file}`);
  };

  return (
    <div className="no-print space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-emerald-400">
              {siteSettings.departmentName} · {siteSettings.currentSession}
            </div>
            <h2 className="mt-1 font-display text-2xl font-semibold text-white">
              Course Study Materials & Lecture Slides (PDF)
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              View online or download official PDF lecture slides, study guides, and past question workbooks for your {registeredCourses.length} registered courses.
            </p>
          </div>
          <div className="text-left sm:text-right text-xs">
            <div className="text-slate-400">Available Course Resources</div>
            <div className="mt-0.5 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
              {allMaterials.length} PDFs
            </div>
          </div>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{notice}</span>
        </div>
      )}

      {/* Embedded PDF & Slide Outline Preview Viewer */}
      {previewItem && (
        <section
          aria-label="Study Material PDF Preview"
          className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
            <div>
              <div className="text-xs font-medium text-blue-400">
                {previewItem.material.courseCode} · {previewItem.material.materialType} ·{' '}
                {previewItem.material.moduleRange}
              </div>
              <h3 className="mt-0.5 font-display text-lg font-semibold text-white">
                {previewItem.material.title}
              </h3>
              <div className="mt-0.5 text-[11px] text-slate-400">
                Prepared by {previewItem.material.lecturer} · {previewItem.material.pageCount} pages
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => setPreviewViewMode('pdf')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                    previewViewMode === 'pdf'
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  PDF Viewer
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewMode('outline')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                    previewViewMode === 'outline'
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Slide Topics
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleDownload(previewItem.material)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PDF</span>
              </button>

              <button
                type="button"
                onClick={handleClosePreview}
                aria-label="Close material preview"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <X className="h-3.5 w-3.5" />
                <span>Close</span>
              </button>
            </div>
          </div>

          {previewViewMode === 'pdf' ? (
            <div className="bg-slate-900 p-4 sm:p-6">
              <iframe
                src={previewItem.blobUrl}
                title={`${previewItem.material.courseCode} ${previewItem.material.title}`}
                className="h-[600px] w-full rounded-xl border border-slate-700 bg-white"
              />
            </div>
          ) : (
            <div className="bg-slate-50 p-6 text-slate-900">
              <div className="mx-auto max-w-4xl space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                <p className="text-xs leading-relaxed text-slate-700">
                  {previewItem.material.summary}
                </p>
                <div className="divide-y divide-slate-100">
                  {previewItem.material.keyTopics.map((topic, i) => (
                    <div key={topic} className="flex items-start gap-3 py-3 text-xs">
                      <span className="font-mono font-bold text-blue-700 tabular-nums">
                        0{i + 1}
                      </span>
                      <span className="font-medium text-slate-900">{topic}</span>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                  <strong>Study Task:</strong> {previewItem.material.practicePrompt}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              ['All', 'Lecture Slides', 'Study Guide', 'Lab Manual & Past Questions'] as const
            ).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  typeFilter === t
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter by registered course"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
            >
              <option value="all">
                All Registered Courses ({registeredCourses.length})
              </option>
              {registeredCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.subjectCode} — {c.subjectName}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search slides or topic..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Study Materials List */}
        {registeredCourses.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No registered courses found on your account yet. Complete Course Registration first to unlock your course PDF study materials and lecture slides.
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            No study materials match your current course or search filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="px-3 py-2.5 font-medium">Course</th>
                  <th className="px-3 py-2.5 font-medium">Study Material / Slide Deck</th>
                  <th className="px-3 py-2.5 font-medium">Type</th>
                  <th className="px-3 py-2.5 font-medium">Lecturer</th>
                  <th className="px-3 py-2.5 text-right font-medium">Size</th>
                  <th className="px-3 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMaterials.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-3.5 align-top whitespace-nowrap">
                      <div className="font-mono font-semibold text-emerald-800">
                        {item.courseCode}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{item.moduleRange}</div>
                    </td>
                    <td className="px-3 py-3.5 align-top">
                      <div className="font-semibold text-slate-950">{item.title}</div>
                      <div className="mt-0.5 text-[11px] text-slate-600 max-w-xl">
                        {item.summary}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 align-top whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                        {item.materialType === 'Lecture Slides' ? (
                          <Presentation className="h-3.5 w-3.5 text-blue-700" />
                        ) : item.materialType === 'Study Guide' ? (
                          <BookOpen className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <FileText className="h-3.5 w-3.5 text-slate-700" />
                        )}
                        <span>{item.materialType}</span>
                      </span>
                    </td>
                    <td className="px-3 py-3.5 align-top text-slate-700 whitespace-nowrap">
                      <div>{item.lecturer}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                        {item.updatedAt}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 align-top text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      <div>{item.fileSizeLabel}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {item.pageCount} pages
                      </div>
                    </td>
                    <td className="px-3 py-3.5 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenPreview(item)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(item)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
