import { ExternalLink, FileCheck2, FileX2, X } from 'lucide-react';
import { Student } from '../types/srms';
import {
  isSafeDocumentUrl,
  STUDENT_DOCUMENT_SPECS,
} from '../utils/firebaseStorageUpload';

interface StudentDocumentsModalProps {
  student: Student | null;
  onClose: () => void;
}

export function StudentDocumentsModal({ student, onClose }: StudentDocumentsModalProps) {
  if (!student) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Admission documents for ${student.fullName}`}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="font-mono text-xs font-semibold text-emerald-800 tabular-nums">
              {student.matricNo}
            </div>
            <h3 className="mt-0.5 font-display text-lg font-semibold text-slate-950">
              {student.fullName} — Admission & Identity Documents
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Registered {student.regDate} · {student.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document inspector"
            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {STUDENT_DOCUMENT_SPECS.map((spec) => {
            const docItem = student.documents?.[spec.docType];
            const fallbackPassport =
              spec.docType === 'passport' && !docItem && student.passportPhoto
                ? {
                    fileName: 'passport_photo.jpg',
                    sizeLabel: student.passportSizeLabel || 'Stored',
                    downloadUrl: student.passportPhoto,
                    storageProvider: 'local-session' as const,
                    mimeType: 'image/jpeg',
                  }
                : null;

            const activeUrl = docItem?.downloadUrl || fallbackPassport?.downloadUrl;
            const safeUrl = isSafeDocumentUrl(activeUrl);
            const isImage =
              Boolean(activeUrl) &&
              (docItem?.mimeType.startsWith('image/') || spec.docType === 'passport');

            return (
              <div
                key={spec.docType}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {spec.label}
                    </span>
                    {docItem || fallbackPassport ? (
                      <FileCheck2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <FileX2 className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                  </div>

                  {docItem || fallbackPassport ? (
                    <div className="mt-3 space-y-2">
                      {isImage && safeUrl && activeUrl && (
                        <img
                          src={activeUrl}
                          alt={spec.label}
                          className="h-32 w-full rounded-md border border-slate-200 bg-white object-contain"
                        />
                      )}
                      <div className="truncate font-mono text-[11px] font-medium text-slate-800">
                        {docItem?.fileName || fallbackPassport?.fileName}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-mono tabular-nums">
                          {docItem?.sizeLabel || fallbackPassport?.sizeLabel}
                        </span>
                        <span
                          className={`font-semibold ${
                            docItem?.storageProvider === 'firebase-storage'
                              ? 'text-emerald-700'
                              : 'text-blue-700'
                          }`}
                        >
                          {docItem?.storageProvider === 'firebase-storage'
                            ? 'Firebase Storage'
                            : 'Session Storage'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-500">
                      No file uploaded for this slot.
                    </p>
                  )}
                </div>

                {safeUrl && activeUrl && (
                  <div className="mt-3 border-t border-slate-200 pt-2.5">
                    <a
                      href={activeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open Document</span>
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
