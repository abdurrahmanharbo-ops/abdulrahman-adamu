import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, db, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  StudentDocumentRecord,
  StudentDocumentType,
  SystemAuditLogEntry,
} from '../types/srms';
import { formatFileSize, processPassportUpload } from './imageUpload';

export const MAX_STUDENT_DOC_BYTES = 10 * 1024 * 1024; // 10 MB

export interface StudentDocumentSpec {
  docType: StudentDocumentType;
  label: string;
  shortLabel: string;
  accept: string;
  helperText: string;
  imageOnly?: boolean;
}

export const STUDENT_DOCUMENT_SPECS: ReadonlyArray<StudentDocumentSpec> = [
  {
    docType: 'primary_certificate',
    label: 'Primary School Certificate',
    shortLabel: 'Primary Certificate',
    accept: 'application/pdf,image/jpeg,image/png,image/webp',
    helperText: 'First School Leaving Certificate (PDF, JPG, PNG, WebP · Max 10 MB)',
  },
  {
    docType: 'ssce_certificate',
    label: 'SSCE Certificate (WAEC / NECO / NABTEB)',
    shortLabel: 'SSCE Certificate',
    accept: 'application/pdf,image/jpeg,image/png,image/webp',
    helperText: 'O-Level result certificate or statement of result (PDF, JPG, PNG, WebP · Max 10 MB)',
  },
  {
    docType: 'passport',
    label: 'Passport Photograph',
    shortLabel: 'Passport Photo',
    accept: 'image/jpeg,image/png,image/webp',
    helperText: 'Clear portrait photo (JPG, PNG, WebP · Max 10 MB) for Student ID Card',
    imageOnly: true,
  },
  {
    docType: 'national_id',
    label: 'National ID Card / NIN Slip',
    shortLabel: 'National ID Card',
    accept: 'application/pdf,image/jpeg,image/png,image/webp',
    helperText: 'NIMC National ID Card or official NIN Slip (PDF, JPG, PNG, WebP · Max 10 MB)',
  },
];

const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

function inferMimeType(file: File): string {
  const rawType = file.type.trim().toLowerCase();
  if (rawType) return rawType;
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith('.pdf')) return 'application/pdf';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  return '';
}

export function sanitizeIdSegment(value: string, maxLen = 64): string {
  const cleaned = value.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return (cleaned || 'student').slice(0, maxLen);
}

export function sanitizeFileName(value: string): string {
  const cleaned = value.trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  return (cleaned || 'document').slice(0, 140);
}

export function isSafeDocumentUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('https://')) return true;
  if (trimmed.startsWith('blob:')) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed)) return true;
  if (/^data:application\/pdf;base64,/i.test(trimmed)) return true;
  return false;
}

export function validateStudentDocumentFile(
  file: File,
  docType: StudentDocumentType
): { ok: true; mimeType: string } | { ok: false; error: string } {
  const spec = STUDENT_DOCUMENT_SPECS.find((s) => s.docType === docType);
  const mimeType = inferMimeType(file);

  if (file.size <= 0) {
    return { ok: false, error: 'Selected file is empty. Please choose a valid document.' };
  }
  if (file.size > MAX_STUDENT_DOC_BYTES) {
    return {
      ok: false,
      error: `${spec?.shortLabel || 'Document'} (${formatFileSize(file.size)}) exceeds the 10 MB upload limit.`,
    };
  }

  if (spec?.imageOnly) {
    if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
      return {
        ok: false,
        error: 'Passport photograph must be a JPG, PNG, or WebP image file.',
      };
    }
  } else if (!ALLOWED_DOC_MIMES.has(mimeType)) {
    return {
      ok: false,
      error: `${spec?.shortLabel || 'Document'} must be a PDF, JPG, PNG, or WebP file.`,
    };
  }

  return { ok: true, mimeType };
}

function readFileAsBoundedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export interface UploadStudentDocResult {
  ok: true;
  record: StudentDocumentRecord;
  passportPreviewDataUrl?: string;
  notice?: string;
}

export async function uploadStudentDocumentToFirebase(params: {
  file: File;
  docType: StudentDocumentType;
  matricNo: string;
  studentName: string;
  studentId?: string;
  onProgress?: (pct: number) => void;
}): Promise<UploadStudentDocResult | { ok: false; error: string }> {
  const { file, docType, matricNo, studentName, studentId = 'pending_registration', onProgress } = params;
  const spec = STUDENT_DOCUMENT_SPECS.find((s) => s.docType === docType);
  const validation = validateStudentDocumentFile(file, docType);
  if (!validation.ok) {
    return validation;
  }

  const mimeType = validation.mimeType;
  const safeName = sanitizeFileName(file.name);
  const matricSlug = sanitizeIdSegment(matricNo || 'new_applicant', 48);
  const ownerUid = sanitizeIdSegment(auth.currentUser?.uid || 'guest_applicant', 120);
  const storagePath = `student-documents/${ownerUid}/${matricSlug}/${docType}_${Date.now()}_${safeName}`;
  const sizeLabel = formatFileSize(file.size);
  const uploadedAt = new Date().toISOString();

  // Always prepare a crisp local passport thumbnail when uploading passport
  let passportPreviewDataUrl: string | undefined;
  if (docType === 'passport') {
    const passportRes = await processPassportUpload(file);
    if (passportRes.ok) {
      passportPreviewDataUrl = passportRes.dataUrl;
    }
  }

  onProgress?.(10);

  // Attempt Firebase Storage upload first
  try {
    const storageRef = ref(storage, storagePath);
    const task = uploadBytesResumable(storageRef, file, {
      contentType: mimeType,
      customMetadata: {
        docType,
        matricNo: matricNo.slice(0, 64),
        originalFileName: safeName,
      },
    });

    const downloadUrl = await new Promise<string>((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        task.cancel();
        reject(new Error('storage/timeout'));
      }, 15000);

      task.on(
        'state_changed',
        (snapshot) => {
          const pct = snapshot.totalBytes
            ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 90) + 10
            : 50;
          onProgress?.(Math.min(98, pct));
        },
        (err) => {
          clearTimeout(timeoutId);
          reject(err);
        },
        async () => {
          clearTimeout(timeoutId);
          try {
            const url = await getDownloadURL(task.snapshot.ref);
            resolve(url);
          } catch (urlErr) {
            reject(urlErr);
          }
        }
      );
    });

    onProgress?.(100);

    const record: StudentDocumentRecord = {
      docType,
      label: spec?.label || docType,
      fileName: safeName,
      mimeType,
      sizeBytes: file.size,
      sizeLabel,
      storagePath,
      downloadUrl,
      storageProvider: 'firebase-storage',
      uploadedAt,
    };

    // Persist metadata to Firestore when authenticated with a verified Google account
    if (auth.currentUser && auth.currentUser.emailVerified) {
      const docId = sanitizeIdSegment(`${studentId}_${docType}`, 128);
      try {
        await setDoc(doc(db, 'studentDocuments', docId), {
          studentId: sanitizeIdSegment(studentId, 128),
          matricNo: (matricNo || 'PENDING').slice(0, 64),
          studentName: (studentName || 'Student Applicant').slice(0, 160),
          docType,
          fileName: safeName.slice(0, 255),
          mimeType: mimeType.slice(0, 120),
          sizeBytes: Math.min(MAX_STUDENT_DOC_BYTES, Math.max(1, Math.round(file.size))),
          storagePath: storagePath.slice(0, 512),
          downloadUrl: downloadUrl.slice(0, 2048),
          ownerUid: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        });
      } catch (fsErr) {
        try {
          handleFirestoreError(fsErr, OperationType.CREATE, `studentDocuments/${docId}`);
        } catch {
          // Structured error logged in handleFirestoreError; keep Firebase Storage upload intact
        }
      }
    }

    return {
      ok: true,
      record,
      passportPreviewDataUrl,
      notice: 'Uploaded securely to Firebase Storage bucket.',
    };
  } catch (err) {
    // Fallback when unauthenticated in Firebase Storage or offline preview:
    // keep validated preview URL so registration completes smoothly and clearly disclose storage mode.
    onProgress?.(100);
    let fallbackUrl = passportPreviewDataUrl || '';
    if (!fallbackUrl) {
      if (file.size <= 1.8 * 1024 * 1024) {
        fallbackUrl = await readFileAsBoundedDataUrl(file).catch(() => '');
      }
      if (!fallbackUrl) {
        fallbackUrl = URL.createObjectURL(file);
      }
    }

    const reason =
      err instanceof Error && (err.message.includes('unauthorized') || err.message.includes('storage/'))
        ? 'Firebase Storage requires verified Google sign-in or bucket rules; saved in validated session storage.'
        : 'Saved in validated session storage (sign in with Google to sync directly to Firebase Cloud Bucket).';

    return {
      ok: true,
      record: {
        docType,
        label: spec?.label || docType,
        fileName: safeName,
        mimeType,
        sizeBytes: file.size,
        sizeLabel,
        storagePath,
        downloadUrl: fallbackUrl,
        storageProvider: 'local-session',
        uploadedAt,
      },
      passportPreviewDataUrl,
      notice: reason,
    };
  }
}

export async function syncStudentDocumentsToFirestore(params: {
  studentId: string;
  matricNo: string;
  studentName: string;
  documents: Partial<Record<StudentDocumentType, StudentDocumentRecord>>;
}): Promise<void> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) return;

  const entries = Object.values(params.documents).filter(
    (docItem): docItem is StudentDocumentRecord =>
      Boolean(docItem && docItem.downloadUrl.startsWith('https://'))
  );

  for (const docItem of entries) {
    const docId = sanitizeIdSegment(`${params.studentId}_${docItem.docType}`, 128);
    try {
      await setDoc(doc(db, 'studentDocuments', docId), {
        studentId: sanitizeIdSegment(params.studentId, 128),
        matricNo: params.matricNo.slice(0, 64),
        studentName: params.studentName.slice(0, 160),
        docType: docItem.docType,
        fileName: docItem.fileName.slice(0, 255),
        mimeType: docItem.mimeType.slice(0, 120),
        sizeBytes: Math.min(MAX_STUDENT_DOC_BYTES, Math.max(1, Math.round(docItem.sizeBytes))),
        storagePath: docItem.storagePath.slice(0, 512),
        downloadUrl: docItem.downloadUrl.slice(0, 2048),
        ownerUid: auth.currentUser.uid,
        createdAt: serverTimestamp(),
      });
    } catch (fsErr) {
      try {
        handleFirestoreError(fsErr, OperationType.CREATE, `studentDocuments/${docId}`);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  }
}

export async function syncAuditLogToFirestore(entry: SystemAuditLogEntry): Promise<boolean> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    return false;
  }

  const safeId = sanitizeIdSegment(entry.id, 128);
  try {
    await setDoc(doc(db, 'auditLogs', safeId), {
      id: safeId,
      timestamp: entry.timestamp.slice(0, 64),
      actorRole: entry.actorRole,
      actorName: (entry.actorName || 'Portal User').slice(0, 160),
      actorIdentifier: (entry.actorIdentifier || 'system').slice(0, 160),
      actionType: (entry.actionType || 'SYSTEM_EVENT').slice(0, 80),
      category: entry.category,
      targetLabel: (entry.targetLabel || 'Portal').slice(0, 200),
      details: (entry.details || 'Action recorded.').slice(0, 600),
      severity: entry.severity,
      ownerUid: auth.currentUser.uid,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (fsErr) {
    try {
      handleFirestoreError(fsErr, OperationType.CREATE, `auditLogs/${safeId}`);
    } catch {
      // Structured Firestore error emitted in console
    }
    return false;
  }
}
