import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Mail,
  RefreshCw,
  Search,
  Send,
  Settings2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  EmailAlertSettings,
  ResultEmailAlertLog,
  ResultRecord,
  SiteSettings,
  Student,
  StudentClass,
  Subject,
} from '../types/srms';
import {
  dispatchResultUploadEmailAlert,
  EmailAlertConfigStatus,
  fetchEmailAlertConfig,
} from '../utils/resultEmailAlerts';

interface StaffResultAlertsPanelProps {
  students: Student[];
  classes: StudentClass[];
  subjects: Subject[];
  results: ResultRecord[];
  siteSettings: SiteSettings;
  staffName: string;
  alerts: ResultEmailAlertLog[];
  settings: EmailAlertSettings;
  onUpdateSettings: (patch: Partial<EmailAlertSettings>) => void;
  onLogAlert: (record: ResultEmailAlertLog) => void;
}

export function StaffResultAlertsPanel({
  students,
  classes,
  subjects,
  results,
  siteSettings,
  staffName,
  alerts,
  settings,
  onUpdateSettings,
  onLogAlert,
}: StaffResultAlertsPanelProps) {
  const [configStatus, setConfigStatus] = useState<EmailAlertConfigStatus | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.id ?? '');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'sent' | 'queued' | 'issue'>('all');
  const [isSending, setIsSending] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [previewAlertId, setPreviewAlertId] = useState<string | null>(null);
  const [previewFormat, setPreviewFormat] = useState<'html' | 'text'>('html');

  useEffect(() => {
    let active = true;
    fetchEmailAlertConfig().then((cfg) => {
      if (active) setConfigStatus(cfg);
    });
    return () => {
      active = false;
    };
  }, []);

  const studentsWithResults = useMemo(() => {
    const ids = new Set(results.map((r) => r.studentId));
    return students.filter((s) => ids.has(s.id));
  }, [students, results]);

  const effectiveSelectedStudentId = useMemo(() => {
    if (studentsWithResults.some((s) => s.id === selectedStudentId)) {
      return selectedStudentId;
    }
    return studentsWithResults[0]?.id ?? '';
  }, [selectedStudentId, studentsWithResults]);

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter((item) => {
      const matchesQuery =
        !q ||
        item.studentName.toLowerCase().includes(q) ||
        item.matricNo.toLowerCase().includes(q) ||
        item.subjectSummary.toLowerCase().includes(q) ||
        item.outcomes.some((o) => o.recipientEmail.toLowerCase().includes(q));

      if (!matchesQuery) return false;

      if (statusFilter === 'all') return true;
      if (statusFilter === 'sent') {
        return item.outcomes.some((o) => o.status === 'Sent');
      }
      if (statusFilter === 'queued') {
        return item.outcomes.some((o) => o.status === 'Queued (Sandbox Outbox)');
      }
      return item.outcomes.some(
        (o) => o.status === 'Failed' || o.status === 'Skipped (Invalid Email)'
      );
    });
  }, [alerts, searchQuery, statusFilter]);

  const selectedPreviewAlert = useMemo(() => {
    if (previewAlertId) {
      return alerts.find((a) => a.id === previewAlertId) ?? filteredAlerts[0] ?? null;
    }
    return filteredAlerts[0] ?? null;
  }, [alerts, filteredAlerts, previewAlertId]);

  const handleManualDispatch = async (
    studentId: string,
    triggerType: 'manual-resend' = 'manual-resend'
  ) => {
    const student = students.find((s) => s.id === studentId);
    if (!student) return;

    const studentResults = results.filter((r) => r.studentId === student.id);
    const currentClassResults = studentResults.filter((r) => r.classId === student.classId);
    const targetEntries =
      currentClassResults.length > 0 ? currentClassResults : studentResults;

    if (targetEntries.length === 0) {
      setBannerMessage({
        type: 'error',
        text: `${student.fullName} does not have any uploaded results yet.`,
      });
      return;
    }

    if (!settings.notifyStudent && !settings.notifyParent) {
      setBannerMessage({
        type: 'error',
        text: 'Enable at least one recipient group (Student or Parent / Guardian) above before sending.',
      });
      return;
    }

    const stuClass =
      classes.find((c) => c.id === targetEntries[0].classId) ??
      classes.find((c) => c.id === student.classId);

    setIsSending(true);
    setBannerMessage(null);
    const result = await dispatchResultUploadEmailAlert({
      student,
      studentClass: stuClass,
      entries: targetEntries.map((r) => ({
        subjectId: r.subjectId,
        caScore: r.caScore,
        examScore: r.examScore,
      })),
      allStudentResults: studentResults,
      subjects,
      siteSettings,
      uploadedBy: staffName,
      triggerType,
      sendToStudent: settings.notifyStudent,
      sendToParent: settings.notifyParent,
    });
    setIsSending(false);

    if (!result.ok) {
      setBannerMessage({ type: 'error', text: result.error });
      return;
    }

    onLogAlert(result.record);
    setPreviewAlertId(result.record.id);
    const recipientSummary = result.record.outcomes
      .map((o) => `${o.role} (${o.recipientEmail}): ${o.status}`)
      .join(' · ');
    setBannerMessage({
      type: 'success',
      text: `Alert processed for ${student.fullName} — ${recipientSummary}`,
    });
  };

  const renderOutcomeStatus = (
    status: ResultEmailAlertLog['outcomes'][number]['status']
  ) => {
    if (status === 'Sent') {
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>Sent</span>
        </span>
      );
    }
    if (status === 'Queued (Sandbox Outbox)') {
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          <span>Queued (Outbox)</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-red-700">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span>{status}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Configuration & Manual Trigger Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Automation Rules & Transport Status */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-blue-700">
                <Settings2 className="h-3.5 w-3.5" />
                <span>Automated Result Alert Pipeline</span>
              </div>
              <h2 className="mt-1 font-sans text-base font-semibold text-slate-950">
                Student & Parent Email Notification Rules
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Automatically dispatches grade breakdowns and GPA summaries whenever lecturers upload or update exam scores.
              </p>
            </div>
            <div className="text-right text-xs">
              <div className="text-slate-500">Delivery Transport</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900">
                {configStatus?.transportMode === 'resend'
                  ? 'Resend API (Live)'
                  : configStatus?.transportMode === 'smtp'
                    ? 'SMTP Mailer (Live)'
                    : 'Sandbox Outbox Preview'}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Auto-send email alerts on result upload & edit
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  Triggers automatically when saving scores in Declare Results or updating published rows.
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoNotifyOnUpload}
                onChange={(e) => onUpdateSettings({ autoNotifyOnUpload: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-slate-200 p-3.5">
                <div>
                  <div className="text-xs font-semibold text-slate-900">Notify Student Email</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Sends course scores & Term GPA to the student's university email.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifyStudent}
                  onChange={(e) => onUpdateSettings({ notifyStudent: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                />
              </label>

              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-slate-200 p-3.5">
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Notify Parent / Guardian Email
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Sends official result alert & CGPA standing to the guardian on file.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifyParent}
                  onChange={(e) => onUpdateSettings({ notifyParent: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                />
              </label>
            </div>

            {configStatus && !configStatus.configured && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                Running in <strong className="text-slate-900">Sandbox Outbox Mode</strong>: every uploaded result generates and logs full HTML & plain-text email alerts below for instant inspection. To deliver external inbox emails, configure <code className="font-mono text-slate-900">RESEND_API_KEY</code> or <code className="font-mono text-slate-900">SMTP_HOST / SMTP_USER / SMTP_PASS</code> in server secrets.
              </div>
            )}
          </div>
        </div>

        {/* Manual / Immediate Dispatch Tool */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="border-b border-slate-200 pb-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
              <Send className="h-3.5 w-3.5" />
              <span>Immediate Dispatch</span>
            </div>
            <h2 className="mt-1 font-sans text-base font-semibold text-slate-950">
              Send / Resend Result Alert
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Trigger a result alert email immediately for any student with uploaded scores.
            </p>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="manual-alert-student"
                className="block text-xs font-medium text-slate-700"
              >
                Select Student
              </label>
              <select
                id="manual-alert-student"
                value={effectiveSelectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
              >
                {studentsWithResults.map((stu) => (
                  <option key={stu.id} value={stu.id}>
                    {stu.matricNo} — {stu.fullName}
                  </option>
                ))}
              </select>
            </div>

            {(() => {
              const target = students.find((s) => s.id === effectiveSelectedStudentId);
              if (!target) return null;
              return (
                <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Student Email</span>
                    <span className="font-mono font-medium text-slate-900 truncate">
                      {target.email}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Parent ({target.parentName})</span>
                    <span className="font-mono font-medium text-slate-900 truncate">
                      {target.parentEmail}
                    </span>
                  </div>
                </div>
              );
            })()}

            <button
              type="button"
              disabled={isSending || !effectiveSelectedStudentId}
              onClick={() => handleManualDispatch(effectiveSelectedStudentId, 'manual-resend')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-900 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Mail className="h-4 w-4" />
              <span>{isSending ? 'Dispatching Email Alerts...' : 'Send Result Alert Email'}</span>
            </button>

            {bannerMessage && (
              <div
                className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                  bannerMessage.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : 'border-red-200 bg-red-50 text-red-900'
                }`}
              >
                {bannerMessage.text}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Audit Log & Safe Sandboxed Email Preview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Outbox / Dispatch History */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-sans text-base font-semibold text-slate-950">
                Automated Alert Dispatch Log ({filteredAlerts.length})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Select any alert to inspect the rendered student/parent notification email.
              </p>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search matric, student, email..."
                className="w-full rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'all', label: 'All Dispatches' },
                { id: 'sent', label: 'Live Sent' },
                { id: 'queued', label: 'Outbox Queued' },
                { id: 'issue', label: 'Issues' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredAlerts.length === 0 ? (
            <div className="py-12 text-center">
              <Mail className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-900">
                No result email alerts logged yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Upload or update scores in the Results Manager tab—or trigger an immediate dispatch above—to send and preview automated alerts.
              </p>
            </div>
          ) : (
            <div className="mt-4 max-h-[480px] divide-y divide-slate-100 overflow-y-auto">
              {filteredAlerts.map((alert) => {
                const isSelected = selectedPreviewAlert?.id === alert.id;
                return (
                  <div
                    key={alert.id}
                    onClick={() => setPreviewAlertId(alert.id)}
                    className={`cursor-pointer rounded-lg px-3 py-3.5 transition-colors ${
                      isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-slate-950">
                        <span>{alert.studentName}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {alert.matricNo}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {alert.createdAt}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                      <span className="font-mono font-semibold text-slate-800">
                        {alert.subjectSummary}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-emerald-800 tabular-nums">
                        GPA {alert.gpa}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {alert.triggerType === 'bulk-upload'
                          ? 'Auto (Result Upload)'
                          : alert.triggerType === 'single-update'
                            ? 'Auto (Score Edit)'
                            : 'Manual Dispatch'}
                      </span>
                    </div>

                    <div className="mt-2 space-y-1 text-[11px]">
                      {alert.outcomes.map((out, idx) => (
                        <div
                          key={`${alert.id}-${out.role}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-2 text-slate-600"
                        >
                          <span className="truncate">
                            {out.role}: <span className="font-mono">{out.recipientEmail}</span>
                          </span>
                          {renderOutcomeStatus(out.status)}
                        </div>
                      ))}
                    </div>

                    <div className="mt-2.5 flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewAlertId(alert.id);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview Email</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleManualDispatch(alert.studentId, 'manual-resend');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-950 whitespace-nowrap shrink-0"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Resend</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sandboxed Email Content Preview */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-sans text-base font-semibold text-slate-950">
                Email Message Preview
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {selectedPreviewAlert
                  ? selectedPreviewAlert.subjectLine
                  : 'Select an alert record to inspect the rendered HTML and plain-text email.'}
              </p>
            </div>

            {selectedPreviewAlert && (
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setPreviewFormat('html')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    previewFormat === 'html'
                      ? 'bg-slate-950 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  HTML View
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewFormat('text')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    previewFormat === 'text'
                      ? 'bg-slate-950 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Plain Text
                </button>
              </div>
            )}
          </div>

          {!selectedPreviewAlert ? (
            <div className="flex h-[440px] flex-col items-center justify-center text-center text-xs text-slate-500">
              <Mail className="h-8 w-8 text-slate-300" />
              <p className="mt-2 font-medium text-slate-700">No email preview selected</p>
            </div>
          ) : previewFormat === 'html' ? (
            <iframe
              title={`Email preview for ${selectedPreviewAlert.studentName}`}
              srcDoc={selectedPreviewAlert.htmlPreview}
              sandbox=""
              className="mt-4 h-[460px] w-full rounded-lg border border-slate-200 bg-slate-50"
            />
          ) : (
            <pre className="mt-4 h-[460px] overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 whitespace-pre-wrap">
              {selectedPreviewAlert.textPreview}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
