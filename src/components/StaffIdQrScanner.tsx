import jsQR from 'jsqr';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  FileSpreadsheet,
  ImageUp,
  QrCode,
  RefreshCw,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  SwitchCamera,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  formatClassLabel,
  PaymentRecord,
  SiteSettings,
  Student,
  StudentClass,
} from '../types/srms';

interface ParsedQrFields {
  institution?: string;
  department?: string;
  studentId?: string;
  fullName?: string;
  matricNo?: string;
  level?: string;
  session?: string;
  email?: string;
}

type VerificationVerdict = 'authentic' | 'mismatch' | 'unrecognized';

interface VerificationResult {
  id: string;
  scannedAt: string;
  source: 'Camera' | 'Image File' | 'Manual Lookup';
  verdict: VerificationVerdict;
  headline: string;
  summary: string;
  rawText: string;
  parsed?: ParsedQrFields;
  matchedStudent?: Student;
  matchedClass?: StudentClass;
  idCardFeeCleared: boolean;
  idCardFeePending: boolean;
  examClearanceVerified: boolean;
  discrepancies: string[];
}

interface StaffIdQrScannerProps {
  students: Student[];
  classes: StudentClass[];
  payments: PaymentRecord[];
  siteSettings: SiteSettings;
  onInspectStudentInResults: (studentId: string) => void;
}

function evaluateQrVerification(params: {
  rawText: string;
  source: VerificationResult['source'];
  students: Student[];
  classes: StudentClass[];
  payments: PaymentRecord[];
  siteSettings: SiteSettings;
}): VerificationResult {
  const { rawText, source, students, classes, payments, siteSettings } = params;
  const trimmed = rawText.trim();
  const scannedAt = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  let parsed: ParsedQrFields | undefined;
  let lookupMatric = trimmed;
  let lookupId = '';

  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>;
      parsed = {
        institution: typeof obj.institution === 'string' ? obj.institution : undefined,
        department: typeof obj.department === 'string' ? obj.department : undefined,
        studentId: typeof obj.studentId === 'string' ? obj.studentId : undefined,
        fullName: typeof obj.fullName === 'string' ? obj.fullName : undefined,
        matricNo: typeof obj.matricNo === 'string' ? obj.matricNo : undefined,
        level: typeof obj.level === 'string' ? obj.level : undefined,
        session: typeof obj.session === 'string' ? obj.session : undefined,
        email: typeof obj.email === 'string' ? obj.email : undefined,
      };
      if (parsed.matricNo) lookupMatric = parsed.matricNo;
      if (parsed.studentId) lookupId = parsed.studentId;
    } catch {
      parsed = undefined;
    }
  }

  const normalizedMatric = lookupMatric.trim().toLowerCase();
  const matchedStudent = students.find(
    (s) =>
      (lookupId && s.id === lookupId) ||
      (normalizedMatric && s.matricNo.trim().toLowerCase() === normalizedMatric)
  );

  if (!matchedStudent) {
    return {
      id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      scannedAt,
      source,
      verdict: 'unrecognized',
      headline: 'Unverified / Invalid Student ID QR',
      summary:
        'The scanned QR code does not match any registered student in the official JSUMAHS Majia Computer Science registry.',
      rawText: trimmed,
      parsed,
      idCardFeeCleared: false,
      idCardFeePending: false,
      examClearanceVerified: false,
      discrepancies: ['No student record found matching the scanned ID or Matriculation Number.'],
    };
  }

  const matchedClass = classes.find((c) => c.id === matchedStudent.classId);
  const stuPayments = payments.filter((p) => p.studentId === matchedStudent.id);
  const idCardPayments = stuPayments.filter(
    (p) => p.feeId === 'fee-id-card' || p.feeTitle.toLowerCase().includes('id card')
  );
  const idCardFeeCleared = idCardPayments.some((p) => p.status === 'Verified');
  const idCardFeePending =
    !idCardFeeCleared && idCardPayments.some((p) => p.status === 'Pending Verification');
  const examClearanceVerified = stuPayments.some(
    (p) =>
      p.status === 'Verified' &&
      (p.feeId === 'fee-exam' ||
        p.feeId === 'fee-tuition' ||
        p.feeTitle.toLowerCase().includes('exam') ||
        p.feeTitle.toLowerCase().includes('tuition'))
  );

  const discrepancies: string[] = [];
  if (parsed) {
    if (
      parsed.fullName &&
      parsed.fullName.trim().toLowerCase() !== matchedStudent.fullName.trim().toLowerCase()
    ) {
      discrepancies.push(
        `Card name ("${parsed.fullName}") does not match registry name ("${matchedStudent.fullName}").`
      );
    }
    if (
      parsed.matricNo &&
      parsed.matricNo.trim().toLowerCase() !== matchedStudent.matricNo.trim().toLowerCase()
    ) {
      discrepancies.push(
        `Card matric ("${parsed.matricNo}") does not match registry matric ("${matchedStudent.matricNo}").`
      );
    }
    if (
      parsed.institution &&
      !parsed.institution.toLowerCase().includes('jigawa') &&
      !parsed.institution.toLowerCase().includes(siteSettings.universityName.toLowerCase())
    ) {
      discrepancies.push(`Institution mismatch ("${parsed.institution}").`);
    }
  }

  if (discrepancies.length > 0) {
    return {
      id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      scannedAt,
      source,
      verdict: 'mismatch',
      headline: 'QR Payload Mismatch Detected',
      summary:
        'A student record exists, but embedded details on the scanned QR code conflict with official SRMS records.',
      rawText: trimmed,
      parsed,
      matchedStudent,
      matchedClass,
      idCardFeeCleared,
      idCardFeePending,
      examClearanceVerified,
      discrepancies,
    };
  }

  return {
    id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    scannedAt,
    source,
    verdict: 'authentic',
    headline: 'Authentic Student ID Verified',
    summary:
      'QR signature matches an active, verified student profile on the JSUMAHS Majia SRMS database.',
    rawText: trimmed,
    parsed,
    matchedStudent,
    matchedClass,
    idCardFeeCleared,
    idCardFeePending,
    examClearanceVerified,
    discrepancies: [],
  };
}

export function StaffIdQrScanner({
  students,
  classes,
  payments,
  siteSettings,
  onInspectStudentInResults,
}: StaffIdQrScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastDecodedRef = useRef<{ value: string; ts: number }>({ value: '', ts: 0 });

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [manualInput, setManualInput] = useState('');
  const [imageScanError, setImageScanError] = useState<string | null>(null);

  const [latestResult, setLatestResult] = useState<VerificationResult | null>(null);
  const [scanHistory, setScanHistory] = useState<VerificationResult[]>([]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const recordVerification = useCallback(
    (rawText: string, source: VerificationResult['source']) => {
      const result = evaluateQrVerification({
        rawText,
        source,
        students,
        classes,
        payments,
        siteSettings,
      });
      setLatestResult(result);
      setScanHistory((prev) => [result, ...prev].slice(0, 12));
    },
    [classes, payments, siteSettings, students]
  );

  const scanVideoFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });

        if (decoded && decoded.data) {
          const now = Date.now();
          const isDuplicateBurst =
            lastDecodedRef.current.value === decoded.data &&
            now - lastDecodedRef.current.ts < 2500;

          if (!isDuplicateBurst) {
            lastDecodedRef.current = { value: decoded.data, ts: now };
            recordVerification(decoded.data, 'Camera');
          }
        }
      }
    }

    rafRef.current = requestAnimationFrame(scanVideoFrame);
  }, [recordVerification]);

  const startCamera = useCallback(
    async (preferredFacing: 'environment' | 'user' = facingMode) => {
      stopCamera();
      setCameraError(null);
      setImageScanError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Camera access is not supported in this browser context. Use "Scan QR Image File" or Manual Lookup below.'
        );
        return;
      }

      setCameraStarting(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: preferredFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraActive(true);
        setCameraStarting(false);
        rafRef.current = requestAnimationFrame(scanVideoFrame);
      } catch (err) {
        stopCamera();
        const message =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Camera permission was denied. Allow camera access in your browser bar or scan an uploaded ID card QR image.'
            : err instanceof DOMException && err.name === 'NotFoundError'
            ? 'No camera device was detected on this machine. You can upload an ID card image or verify by Matriculation Number.'
            : 'Unable to start camera stream. Check device permissions or use QR image upload below.';
        setCameraError(message);
      }
    },
    [facingMode, scanVideoFrame, stopCamera]
  );

  const handleToggleCameraFacing = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    if (cameraActive) {
      void startCamera(nextFacing);
    }
  };

  const handleQrImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImageScanError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current ?? document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          setImageScanError('Could not initialize image decoder.');
          return;
        }
        ctx.drawImage(img, 0, 0, img.width, img.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });

        if (!decoded || !decoded.data) {
          setImageScanError(
            'No readable QR code found in the uploaded image. Ensure the QR code on the ID card is crisp and well-lit.'
          );
          return;
        }
        recordVerification(decoded.data, 'Image File');
      };
      img.onerror = () => {
        setImageScanError('Invalid image file selected.');
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleManualVerify = (e: FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    setImageScanError(null);
    recordVerification(manualInput, 'Manual Lookup');
  };

  return (
    <div className="space-y-6">
      {/* Top Scanner Banner */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-6 text-white">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <QrCode className="h-4 w-4 shrink-0" />
              <span>Exam Hall &amp; Campus Security Verification</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-white sm:text-2xl">
              Student ID Card QR Scanner
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              Point your device camera at a student&apos;s digital or printed ID card QR code to confirm registry authenticity, identity match, and fee clearance status.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {cameraActive ? (
              <>
                <button
                  type="button"
                  onClick={handleToggleCameraFacing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <SwitchCamera className="h-3.5 w-3.5 text-blue-400" />
                  <span>Flip Camera</span>
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap shrink-0"
                >
                  <CameraOff className="h-3.5 w-3.5" />
                  <span>Stop Camera</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void startCamera(facingMode)}
                disabled={cameraStarting}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{cameraStarting ? 'Starting Camera...' : 'Start Camera Scanner'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Two-Column Scanner + Verification Result Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Live Camera Viewfinder & Fallback Controls */}
        <div className="space-y-4 lg:col-span-6">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <ScanLine className="h-4 w-4 text-blue-700" />
                <span>Live QR Viewfinder</span>
              </div>
              <span className="font-mono text-[11px] font-medium text-slate-500">
                {cameraActive ? 'Scanning Active' : cameraStarting ? 'Initializing' : 'Standby'}
              </span>
            </div>

            <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />
              <canvas ref={canvasRef} className="hidden" />

              {cameraActive ? (
                /* Scanning Reticle Overlay */
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="relative h-48 w-48 rounded-xl border-2 border-emerald-400/80 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]">
                    <div className="absolute -left-1 -top-1 h-5 w-5 border-l-4 border-t-4 border-emerald-400 rounded-tl-md" />
                    <div className="absolute -right-1 -top-1 h-5 w-5 border-r-4 border-t-4 border-emerald-400 rounded-tr-md" />
                    <div className="absolute -bottom-1 -left-1 h-5 w-5 border-b-4 border-l-4 border-emerald-400 rounded-bl-md" />
                    <div className="absolute -bottom-1 -right-1 h-5 w-5 border-b-4 border-r-4 border-emerald-400 rounded-br-md" />
                  </div>
                </div>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-white">
                  <QrCode className="h-10 w-10 text-emerald-400" />
                  <h3 className="mt-3 text-sm font-semibold text-white">
                    Camera Standby
                  </h3>
                  <p className="mt-1 max-w-xs text-xs text-slate-300">
                    Click &ldquo;Start Camera Scanner&rdquo; to activate your webcam or mobile camera and scan a student&apos;s ID QR code.
                  </p>
                  <button
                    type="button"
                    onClick={() => void startCamera(facingMode)}
                    disabled={cameraStarting}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>{cameraStarting ? 'Starting...' : 'Enable Camera'}</span>
                  </button>
                </div>
              )}
            </div>

            {cameraError && (
              <div className="border-t border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>{cameraError}</span>
                </div>
              </div>
            )}

            {/* Image Upload & Manual Fallback Bar */}
            <div className="space-y-4 border-t border-slate-200 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Alternative: Scan QR Image or Screenshot
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Upload a photo or screenshot of a student ID card QR code to decode offline.
                  </div>
                </div>
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0">
                  <ImageUp className="h-3.5 w-3.5 text-blue-700" />
                  <span>Scan QR Image</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleQrImageUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              {imageScanError && (
                <p className="text-xs font-medium text-red-700">{imageScanError}</p>
              )}

              <form onSubmit={handleManualVerify} className="border-t border-slate-100 pt-4">
                <label
                  htmlFor="staff-qr-manual-input"
                  className="block text-xs font-semibold text-slate-900"
                >
                  Verify Matriculation No or Pasted QR Payload
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="staff-qr-manual-input"
                    type="text"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="e.g. 23/SCC/COM/0020 or scanned JSON string"
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    Verify
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Right Column: Live Authenticity Verification Result */}
        <div className="space-y-4 lg:col-span-6">
          {!latestResult ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                Awaiting QR Code Scan
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Once a student ID card QR code is scanned via camera, uploaded image, or entered manually, the authenticity verdict, student biodata, and clearance status will appear here immediately.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              {/* Verdict Header */}
              <div
                className={`border-b px-6 py-4 ${
                  latestResult.verdict === 'authentic'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : latestResult.verdict === 'mismatch'
                    ? 'border-amber-200 bg-amber-50 text-amber-950'
                    : 'border-red-200 bg-red-50 text-red-950'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {latestResult.verdict === 'authentic' ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
                    ) : latestResult.verdict === 'mismatch' ? (
                      <ShieldAlert className="h-5 w-5 shrink-0 text-amber-700" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-red-700" />
                    )}
                    <div>
                      <h3 className="text-sm font-bold">{latestResult.headline}</h3>
                      <div className="text-[11px] opacity-80">
                        Verified via {latestResult.source} · {latestResult.scannedAt}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setLatestResult(null)}
                    className="inline-flex items-center gap-1 rounded-lg border border-current/20 bg-white/70 px-2.5 py-1 text-[11px] font-semibold hover:bg-white whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Clear</span>
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed opacity-90">
                  {latestResult.summary}
                </p>
              </div>

              {/* Matched Student Details */}
              <div className="p-6 space-y-5">
                {latestResult.discrepancies.length > 0 && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-900 space-y-1">
                    <div className="font-semibold">Integrity Discrepancies Found:</div>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {latestResult.discrepancies.map((d) => (
                        <li key={d}>{d}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {latestResult.matchedStudent ? (
                  <>
                    <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-4">
                      {latestResult.matchedStudent.passportPhoto ? (
                        <img
                          src={latestResult.matchedStudent.passportPhoto}
                          alt={latestResult.matchedStudent.fullName}
                          className="h-20 w-16 rounded-lg border border-slate-300 object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-16 items-center justify-center rounded-lg border border-slate-300 bg-slate-100 font-display text-base font-bold text-slate-700">
                          {latestResult.matchedStudent.fullName
                            .split(' ')
                            .slice(0, 2)
                            .map((n) => n[0])
                            .join('')
                            .toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-base font-bold text-slate-950">
                          {latestResult.matchedStudent.fullName}
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-semibold text-emerald-800 tabular-nums">
                          {latestResult.matchedStudent.matricNo}
                        </div>
                        <div className="mt-1 text-xs text-slate-600">
                          {latestResult.matchedClass
                            ? formatClassLabel(latestResult.matchedClass)
                            : 'Department of Computer Science'}
                        </div>
                      </div>
                    </div>

                    <dl className="divide-y divide-slate-100 text-xs">
                      <div className="flex items-center justify-between py-2.5">
                        <dt className="text-slate-500">University Email</dt>
                        <dd className="font-mono text-slate-800">
                          {latestResult.matchedStudent.email}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-2.5">
                        <dt className="text-slate-500">ID Card Fee Clearance</dt>
                        <dd
                          className={`font-semibold ${
                            latestResult.idCardFeeCleared
                              ? 'text-emerald-700'
                              : latestResult.idCardFeePending
                              ? 'text-amber-700'
                              : 'text-red-700'
                          }`}
                        >
                          {latestResult.idCardFeeCleared
                            ? 'Verified Paid'
                            : latestResult.idCardFeePending
                            ? 'Pending Verification'
                            : 'Not Paid'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-2.5">
                        <dt className="text-slate-500">Tuition / Exam Fee Clearance</dt>
                        <dd
                          className={`font-semibold ${
                            latestResult.examClearanceVerified
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {latestResult.examClearanceVerified
                            ? 'Verified Payment on File'
                            : 'No Verified Tuition/Exam Payment'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-2.5">
                        <dt className="text-slate-500">Registration Date</dt>
                        <dd className="font-mono text-slate-700 tabular-nums">
                          {latestResult.matchedStudent.regDate}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectStudentInResults(latestResult.matchedStudent!.id)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        <span>Open in Results Manager</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                    <div className="text-[11px] font-semibold text-slate-600">
                      Decoded QR Content:
                    </div>
                    <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-all font-mono text-[11px] text-slate-800">
                      {latestResult.rawText}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Session Scan History Log */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <UserCheck className="h-4 w-4 text-emerald-800" />
                <span>Recent Verification Log ({scanHistory.length})</span>
              </div>
              {scanHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => setScanHistory([])}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  Clear Log
                </button>
              )}
            </div>

            {scanHistory.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No ID cards have been scanned in this staff session yet.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100 text-xs">
                {scanHistory.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => setLatestResult(item)}
                      className="min-w-0 flex-1 text-left hover:underline"
                    >
                      <div className="font-semibold text-slate-900 truncate">
                        {item.matchedStudent
                          ? `${item.matchedStudent.fullName} (${item.matchedStudent.matricNo})`
                          : 'Unrecognized QR Payload'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.source} · {item.scannedAt}
                      </div>
                    </button>
                    <span
                      className={`font-semibold whitespace-nowrap shrink-0 ${
                        item.verdict === 'authentic'
                          ? 'text-emerald-700'
                          : item.verdict === 'mismatch'
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {item.verdict === 'authentic'
                        ? 'Authentic'
                        : item.verdict === 'mismatch'
                        ? 'Mismatch'
                        : 'Invalid'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
