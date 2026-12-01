import { onAuthStateChanged, User } from 'firebase/auth';
import {
  CheckCircle2,
  Cloud,
  ExternalLink,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { ChangeEvent, useEffect, useState } from 'react';
import {
  auth,
  signInWithGoogleForFirebase,
  signOutFirebaseGoogle,
} from '../firebase';
import {
  StudentDocumentRecord,
  StudentDocumentsMap,
  StudentDocumentType,
} from '../types/srms';
import {
  isSafeDocumentUrl,
  STUDENT_DOCUMENT_SPECS,
  uploadStudentDocumentToFirebase,
} from '../utils/firebaseStorageUpload';

interface StudentDocumentUploadGridProps {
  matricNo: string;
  studentName: string;
  documents: StudentDocumentsMap;
  onChangeDocument: (
    docType: StudentDocumentType,
    record: StudentDocumentRecord | null,
    passportPreviewDataUrl?: string
  ) => void;
}

export function StudentDocumentUploadGrid({
  matricNo,
  studentName,
  documents,
  onChangeDocument,
}: StudentDocumentUploadGridProps) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(auth.currentUser);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [progressMap, setProgressMap] = useState<Partial<Record<StudentDocumentType, number>>>({});
  const [uploadingMap, setUploadingMap] = useState<Partial<Record<StudentDocumentType, boolean>>>({});
  const [errorMap, setErrorMap] = useState<Partial<Record<StudentDocumentType, string>>>({});
  const [noticeMap, setNoticeMap] = useState<Partial<Record<StudentDocumentType, string>>>({});

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user?.email?.toLowerCase() === 'mailalletech@gmail.com') {
        void signOutFirebaseGoogle();
        setFirebaseUser(null);
        return;
      }
      setFirebaseUser(user);
    });
    return () => unsub();
  }, []);

  const uploadedCount = STUDENT_DOCUMENT_SPECS.filter((spec) =>
    Boolean(documents[spec.docType])
  ).length;

  const handleConnectGoogle = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithGoogleForFirebase();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in popup was closed or blocked.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSwitchGoogle = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOutFirebaseGoogle();
      await signInWithGoogleForFirebase();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Could not switch Google account.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOutGoogle = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOutFirebaseGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Could not sign out from Cloud Auth.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleFilePick = async (
    docType: StudentDocumentType,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMap((prev) => ({ ...prev, [docType]: undefined }));
    setNoticeMap((prev) => ({ ...prev, [docType]: undefined }));
    setUploadingMap((prev) => ({ ...prev, [docType]: true }));
    setProgressMap((prev) => ({ ...prev, [docType]: 8 }));

    const result = await uploadStudentDocumentToFirebase({
      file,
      docType,
      matricNo: matricNo.trim() || 'NEW_STUDENT',
      studentName: studentName.trim() || 'Student Applicant',
      onProgress: (pct) => {
        setProgressMap((prev) => ({ ...prev, [docType]: pct }));
      },
    });

    setUploadingMap((prev) => ({ ...prev, [docType]: false }));

    if (!result.ok) {
      setProgressMap((prev) => ({ ...prev, [docType]: undefined }));
      setErrorMap((prev) => ({ ...prev, [docType]: result.error }));
      return;
    }

    setNoticeMap((prev) => ({ ...prev, [docType]: result.notice }));
    onChangeDocument(docType, result.record, result.passportPreviewDataUrl);
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/90 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
            <Cloud className="h-4 w-4 text-blue-700" />
            <span>Required Registration Documents (Firebase Storage)</span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-600">
            Upload your Primary Certificate, SSCE Certificate, Passport Photograph, and National ID Card before submitting registration.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-emerald-800 tabular-nums">
            {uploadedCount} / {STUDENT_DOCUMENT_SPECS.length} Ready
          </span>
          {firebaseUser ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Cloud Auth: {firebaseUser.email}</span>
              </span>
              <button
                type="button"
                onClick={() => void handleSwitchGoogle()}
                disabled={authBusy}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Switch</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSignOutGoogle()}
                disabled={authBusy}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <LogOut className="h-3 w-3" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleConnectGoogle()}
              disabled={authBusy}
              className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <Cloud className="h-3 w-3" />
              <span>{authBusy ? 'Connecting...' : 'Sign in with Google (Cloud Bucket)'}</span>
            </button>
          )}
        </div>
      </div>

      {authError && <p className="text-[11px] font-medium text-red-700">{authError}</p>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {STUDENT_DOCUMENT_SPECS.map((spec) => {
          const uploaded = documents[spec.docType];
          const isUploading = Boolean(uploadingMap[spec.docType]);
          const progress = progressMap[spec.docType] ?? 0;
          const err = errorMap[spec.docType];
          const notice = noticeMap[spec.docType];
          const isImage = Boolean(
            uploaded &&
              (uploaded.mimeType.startsWith('image/') ||
                uploaded.docType === 'passport') &&
              isSafeDocumentUrl(uploaded.downloadUrl)
          );

          return (
            <div
              key={spec.docType}
              className={`flex flex-col justify-between rounded-lg border p-3 transition-colors ${
                uploaded
                  ? 'border-emerald-300 bg-white'
                  : 'border-dashed border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                      {uploaded ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      ) : spec.imageOnly ? (
                        <ImageIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      ) : (
                        <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}
                      <span className="truncate">{spec.shortLabel}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                      {spec.helperText}
                    </p>
                  </div>
                </div>

                {isUploading && (
                  <div className="mt-2.5 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-blue-700">
                      <span>Uploading to Firebase Storage...</span>
                      <span className="font-mono tabular-nums">{progress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full bg-blue-700 transition-all duration-150"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {uploaded && !isUploading && (
                  <div className="mt-2.5 flex items-center gap-2.5 rounded-md border border-slate-200 bg-slate-50 p-2">
                    {isImage ? (
                      <img
                        src={uploaded.downloadUrl}
                        alt={spec.label}
                        className="h-10 w-10 shrink-0 rounded border border-slate-300 object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-slate-300 bg-white text-emerald-700">
                        <FileCheck2 className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11px] font-semibold text-slate-900">
                        {uploaded.fileName}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px]">
                        <span className="font-mono text-slate-500 tabular-nums">
                          {uploaded.sizeLabel}
                        </span>
                        <span
                          className={`font-semibold ${
                            uploaded.storageProvider === 'firebase-storage'
                              ? 'text-emerald-700'
                              : 'text-blue-700'
                          }`}
                        >
                          {uploaded.storageProvider === 'firebase-storage'
                            ? 'Firebase Storage'
                            : 'Validated Upload'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {err && <p className="mt-2 text-[11px] font-medium text-red-700">{err}</p>}
                {!err && notice && (
                  <p className="mt-1.5 text-[10px] leading-snug text-slate-500">{notice}</p>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0">
                  <Upload className="h-3 w-3" />
                  <span>
                    {isUploading
                      ? 'Uploading...'
                      : uploaded
                      ? 'Replace File'
                      : `Upload ${spec.shortLabel}`}
                  </span>
                  <input
                    type="file"
                    accept={spec.accept}
                    disabled={isUploading}
                    onChange={(e) => void handleFilePick(spec.docType, e)}
                    className="sr-only"
                  />
                </label>

                {uploaded && !isUploading && (
                  <div className="flex items-center gap-2">
                    {isSafeDocumentUrl(uploaded.downloadUrl) && (
                      <a
                        href={uploaded.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>View</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setNoticeMap((prev) => ({ ...prev, [spec.docType]: undefined }));
                        onChangeDocument(spec.docType, null);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-red-700 hover:underline"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
