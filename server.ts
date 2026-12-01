import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

type DeliveryMode = 'resend' | 'smtp' | 'sandbox-outbox';

interface CourseEntryPayload {
  subjectCode: string;
  subjectName: string;
  creditUnits: number;
  caScore: number;
  examScore: number;
}

interface ResultAlertRequestBody {
  studentId: string;
  studentName: string;
  matricNo: string;
  studentEmail: string;
  parentName: string;
  parentEmail: string;
  classLabel: string;
  session: string;
  semester: string;
  universityName: string;
  departmentName: string;
  uploadedBy: string;
  triggerType: 'bulk-upload' | 'single-update' | 'manual-resend';
  sendToStudent: boolean;
  sendToParent: boolean;
  gpa: string;
  cgpa?: string;
  standing?: string;
  entries: CourseEntryPayload[];
}

interface RecipientDispatchOutcome {
  role: 'Student' | 'Parent / Guardian';
  recipientName: string;
  recipientEmail: string;
  status: 'Sent' | 'Queued (Sandbox Outbox)' | 'Skipped (Invalid Email)' | 'Failed';
  messageId?: string;
  error?: string;
}

interface OutboxEmailRecord {
  id: string;
  createdAt: string;
  studentId: string;
  studentName: string;
  matricNo: string;
  classLabel: string;
  subjectSummary: string;
  gpa: string;
  uploadedBy: string;
  triggerType: 'bulk-upload' | 'single-update' | 'manual-resend';
  deliveryMode: DeliveryMode;
  subjectLine: string;
  htmlPreview: string;
  textPreview: string;
  outcomes: RecipientDispatchOutcome[];
}

const serverOutbox: OutboxEmailRecord[] = [];
const rateLimitBuckets = new Map<string, number[]>();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clampScore(value: unknown, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function computeServerGrade(totalScore: number): {
  grade: string;
  point: number;
  remark: string;
  passed: boolean;
} {
  const score = Math.max(0, Math.min(100, Math.round(totalScore)));
  if (score >= 70) return { grade: 'A', point: 5.0, remark: 'Distinction', passed: true };
  if (score >= 60) return { grade: 'B', point: 4.0, remark: 'Credit', passed: true };
  if (score >= 50) return { grade: 'C', point: 3.0, remark: 'Merit', passed: true };
  if (score >= 45) return { grade: 'D', point: 2.0, remark: 'Pass', passed: true };
  if (score >= 40) return { grade: 'E', point: 1.0, remark: 'Marginal Pass', passed: true };
  return { grade: 'F', point: 0.0, remark: 'Carryover', passed: false };
}

function resolveTransportMode(): DeliveryMode {
  if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim().length > 0) {
    return 'resend';
  }
  if (
    process.env.SMTP_HOST &&
    process.env.SMTP_HOST.trim().length > 0 &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  ) {
    return 'smtp';
  }
  return 'sandbox-outbox';
}

function getSenderAddress(): string {
  const configured = process.env.SMTP_FROM?.trim();
  if (configured) return configured;
  return 'JSUMAHS Majia SRMS <noreply@jsumahsm.edu.ng>';
}

function buildResultEmailContent(params: {
  recipientRole: 'Student' | 'Parent / Guardian';
  recipientName: string;
  body: ResultAlertRequestBody;
  portalUrl: string;
}): { subject: string; html: string; text: string } {
  const { recipientRole, recipientName, body, portalUrl } = params;
  const safeUni = escapeHtml(body.universityName);
  const safeDept = escapeHtml(body.departmentName);
  const safeRecipientName = escapeHtml(recipientName);
  const safeStudentName = escapeHtml(body.studentName);
  const safeMatric = escapeHtml(body.matricNo);
  const safeClass = escapeHtml(body.classLabel);
  const safeSession = escapeHtml(body.session);
  const safeSemester = escapeHtml(body.semester);
  const safeUploadedBy = escapeHtml(body.uploadedBy);
  const safeGpa = escapeHtml(body.gpa);
  const safeCgpa = body.cgpa ? escapeHtml(body.cgpa) : null;
  const safeStanding = body.standing ? escapeHtml(body.standing) : null;

  const subject = `[SRMS Alert] New Exam Result Uploaded — ${body.studentName} (${body.matricNo}) · ${body.classLabel}`;

  const introLine =
    recipientRole === 'Student'
      ? `Dear ${safeRecipientName}, new continuous assessment and examination scores have been published to your SRMS portal record.`
      : `Dear ${safeRecipientName}, this is an automated academic notification that new examination results for your ward, <strong>${safeStudentName}</strong> (Matric No: <strong>${safeMatric}</strong>), have been uploaded to the ${safeUni} SRMS Portal.`;

  const courseRowsHtml = body.entries
    .map((entry) => {
      const ca = clampScore(entry.caScore, 0, 30);
      const exam = clampScore(entry.examScore, 0, 70);
      const total = ca + exam;
      const g = computeServerGrade(total);
      const statusColor = g.passed ? '#047857' : '#b91c1c';
      return `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;color:#0f172a;">${escapeHtml(entry.subjectCode)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#1e293b;">${escapeHtml(entry.subjectName)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:'IBM Plex Mono',monospace;font-size:12px;color:#334155;">${ca}/30</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:'IBM Plex Mono',monospace;font-size:12px;color:#334155;">${exam}/70</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:'IBM Plex Mono',monospace;font-size:13px;font-weight:700;color:#020617;">${total}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:700;color:${statusColor};">${g.grade} (${g.passed ? 'Pass' : 'Carryover'})</td>
        </tr>
      `;
    })
    .join('');

  const safePortalHref = /^https?:\/\//i.test(portalUrl) ? escapeHtml(portalUrl) : '#';

  const html = `
<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background-color:#f8fafc;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#0f172a;">
    <div style="max-width:640px;margin:0 auto;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background-color:#020617;padding:20px 24px;color:#ffffff;">
        <div style="font-size:11px;font-weight:600;color:#34d399;letter-spacing:0.04em;">${safeUni}</div>
        <div style="margin-top:4px;font-size:18px;font-weight:700;">Automated Result Publication Alert</div>
        <div style="margin-top:2px;font-size:12px;color:#94a3b8;">${safeDept} · ${safeSession} (${safeSemester})</div>
      </div>

      <div style="padding:24px;">
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">${introLine}</p>

        <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px 16px;margin-bottom:20px;">
          <table style="width:100%;border-collapse:collapse;font-size:12px;">
            <tr>
              <td style="padding:3px 0;color:#64748b;">Student Name</td>
              <td style="padding:3px 0;font-weight:600;color:#0f172a;text-align:right;">${safeStudentName}</td>
            </tr>
            <tr>
              <td style="padding:3px 0;color:#64748b;">Matriculation No</td>
              <td style="padding:3px 0;font-family:monospace;font-weight:600;color:#0f172a;text-align:right;">${safeMatric}</td>
            </tr>
            <tr>
              <td style="padding:3px 0;color:#64748b;">Class / Level</td>
              <td style="padding:3px 0;font-weight:600;color:#0f172a;text-align:right;">${safeClass}</td>
            </tr>
            <tr>
              <td style="padding:3px 0;color:#64748b;">Term GPA${safeCgpa ? ' / Cumulative CGPA' : ''}</td>
              <td style="padding:3px 0;font-family:monospace;font-weight:700;color:#047857;text-align:right;">${safeGpa}${safeCgpa ? ` / ${safeCgpa}` : ''}${safeStanding ? ` · ${safeStanding}` : ''}</td>
            </tr>
            <tr>
              <td style="padding:3px 0;color:#64748b;">Uploaded By</td>
              <td style="padding:3px 0;color:#334155;text-align:right;">${safeUploadedBy}</td>
            </tr>
          </table>
        </div>

        <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
          <thead>
            <tr style="background-color:#f1f5f9;">
              <th style="padding:10px 12px;text-align:left;font-size:11px;color:#475569;border-bottom:1px solid #cbd5e1;">Code</th>
              <th style="padding:10px 12px;text-align:left;font-size:11px;color:#475569;border-bottom:1px solid #cbd5e1;">Course Title</th>
              <th style="padding:10px 12px;text-align:right;font-size:11px;color:#475569;border-bottom:1px solid #cbd5e1;">CA</th>
              <th style="padding:10px 12px;text-align:right;font-size:11px;color:#475569;border-bottom:1px solid #cbd5e1;">Exam</th>
              <th style="padding:10px 12px;text-align:right;font-size:11px;color:#475569;border-bottom:1px solid #cbd5e1;">Total</th>
              <th style="padding:10px 12px;text-align:right;font-size:11px;color:#475569;border-bottom:1px solid #cbd5e1;">Grade</th>
            </tr>
          </thead>
          <tbody>
            ${courseRowsHtml}
          </tbody>
        </table>

        <div style="margin-top:20px;text-align:center;">
          <a href="${safePortalHref}" style="display:inline-block;background-color:#1d4ed8;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;padding:10px 20px;border-radius:8px;">
            Open Student Result Portal
          </a>
        </div>
      </div>

      <div style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:14px 24px;font-size:11px;color:#64748b;">
        Automated notification from ${safeUni} (${safeDept}) SRMS Portal.
      </div>
    </div>
  </body>
</html>
  `.trim();

  const textLines = [
    `${body.universityName} — ${body.departmentName}`,
    `Automated Result Publication Alert (${body.session} · ${body.semester})`,
    '',
    recipientRole === 'Student'
      ? `Dear ${recipientName}, new exam scores have been uploaded to your SRMS portal account.`
      : `Dear ${recipientName}, new exam scores for your ward ${body.studentName} (${body.matricNo}) have been uploaded.`,
    '',
    `Class: ${body.classLabel}`,
    `Term GPA: ${body.gpa}${body.cgpa ? ` · Cumulative CGPA: ${body.cgpa}` : ''}`,
    `Uploaded By: ${body.uploadedBy}`,
    '',
    'Uploaded Course Scores:',
    ...body.entries.map((entry) => {
      const ca = clampScore(entry.caScore, 0, 30);
      const exam = clampScore(entry.examScore, 0, 70);
      const total = ca + exam;
      const g = computeServerGrade(total);
      return `- ${entry.subjectCode} (${entry.subjectName}): CA ${ca}/30, Exam ${exam}/70, Total ${total}/100, Grade ${g.grade} (${g.passed ? 'Pass' : 'Carryover'})`;
    }),
    '',
    `Portal Link: ${portalUrl}`,
  ];

  return {
    subject,
    html,
    text: textLines.join('\n'),
  };
}

async function sendViaResend(params: {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ messageId: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not configured.');
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: params.from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      text: params.text,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!response.ok) {
    throw new Error(payload.message || `Resend returned HTTP ${response.status}`);
  }
  return { messageId: payload.id || `resend-${Date.now()}` };
}

async function sendViaSmtp(params: {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ messageId: string }> {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error('SMTP credentials are not configured.');
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const info = await transporter.sendMail({
    from: params.from,
    to: params.to,
    subject: params.subject,
    html: params.html,
    text: params.text,
  });

  return { messageId: info.messageId || `smtp-${Date.now()}` };
}

function checkRateLimit(req: Request): boolean {
  const clientIp = req.ip || req.socket.remoteAddress || 'local';
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 30;
  const timestamps = (rateLimitBuckets.get(clientIp) || []).filter((ts) => now - ts < windowMs);
  if (timestamps.length >= maxRequests) {
    return false;
  }
  timestamps.push(now);
  rateLimitBuckets.set(clientIp, timestamps);
  return true;
}

function verifySameOriginOrAjax(req: Request, res: Response, next: NextFunction) {
  const origin = req.get('origin');
  const host = req.get('x-forwarded-host') || req.get('host');
  const ajaxHeader = req.get('x-requested-with');

  if (origin && host) {
    try {
      const parsedOrigin = new URL(origin);
      if (parsedOrigin.host !== host) {
        res.status(403).json({ ok: false, error: 'Cross-origin alert requests are forbidden.' });
        return;
      }
    } catch {
      res.status(403).json({ ok: false, error: 'Invalid request origin.' });
      return;
    }
  } else if (!ajaxHeader) {
    res.status(403).json({ ok: false, error: 'Missing required X-Requested-With header.' });
    return;
  }

  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Non-secret email transport capability endpoint
  app.get('/api/alerts/config', (_req: Request, res: Response) => {
    const transportMode = resolveTransportMode();
    res.json({
      transportMode,
      configured: transportMode !== 'sandbox-outbox',
      senderAddress: getSenderAddress(),
    });
  });

  // Recent server-side email outbox audit trail
  app.get('/api/alerts/outbox', (_req: Request, res: Response) => {
    res.json({
      items: serverOutbox,
    });
  });

  // Trigger automated student + parent email alerts upon result upload
  app.post('/api/alerts/result-upload', verifySameOriginOrAjax, async (req: Request, res: Response) => {
    if (!checkRateLimit(req)) {
      res.status(429).json({
        ok: false,
        error: 'Too many result alert requests in one minute. Please wait briefly before retrying.',
      });
      return;
    }

    const body = req.body as Partial<ResultAlertRequestBody> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ ok: false, error: 'Invalid JSON request payload.' });
      return;
    }

    if (
      !body.studentName ||
      !body.matricNo ||
      !Array.isArray(body.entries) ||
      body.entries.length === 0 ||
      body.entries.length > 30
    ) {
      res.status(400).json({
        ok: false,
        error: 'Missing student details or valid course score entries (1–30 courses required).',
      });
      return;
    }

    const sanitizedBody: ResultAlertRequestBody = {
      studentId: String(body.studentId || '').slice(0, 80),
      studentName: String(body.studentName).trim().slice(0, 140),
      matricNo: String(body.matricNo).trim().slice(0, 60),
      studentEmail: String(body.studentEmail || '').trim().slice(0, 180),
      parentName: String(body.parentName || 'Parent / Guardian').trim().slice(0, 140),
      parentEmail: String(body.parentEmail || '').trim().slice(0, 180),
      classLabel: String(body.classLabel || 'Departmental Class').trim().slice(0, 140),
      session: String(body.session || '2025/2026').trim().slice(0, 40),
      semester: String(body.semester || 'First Semester').trim().slice(0, 60),
      universityName: String(
        body.universityName || 'Jigawa State University of Medical and Allied Health Science Majia'
      )
        .trim()
        .slice(0, 180),
      departmentName: String(body.departmentName || 'Department of Computer Science')
        .trim()
        .slice(0, 140),
      uploadedBy: String(body.uploadedBy || 'Departmental Lecturer').trim().slice(0, 120),
      triggerType:
        body.triggerType === 'single-update' || body.triggerType === 'manual-resend'
          ? body.triggerType
          : 'bulk-upload',
      sendToStudent: body.sendToStudent !== false,
      sendToParent: body.sendToParent !== false,
      gpa: String(body.gpa || '0.00').trim().slice(0, 16),
      cgpa: body.cgpa ? String(body.cgpa).trim().slice(0, 16) : undefined,
      standing: body.standing ? String(body.standing).trim().slice(0, 80) : undefined,
      entries: body.entries.map((e) => ({
        subjectCode: String(e.subjectCode || 'COURSE').trim().slice(0, 24),
        subjectName: String(e.subjectName || 'Untitled Course').trim().slice(0, 140),
        creditUnits: clampScore(e.creditUnits, 1, 12),
        caScore: clampScore(e.caScore, 0, 30),
        examScore: clampScore(e.examScore, 0, 70),
      })),
    };

    const transportMode = resolveTransportMode();
    const sender = getSenderAddress();
    const portalUrl =
      process.env.APP_URL && /^https?:\/\//i.test(process.env.APP_URL)
        ? process.env.APP_URL
        : `${req.protocol}://${req.get('x-forwarded-host') || req.get('host') || 'localhost:3000'}`;

    const targets: Array<{
      role: 'Student' | 'Parent / Guardian';
      name: string;
      email: string;
    }> = [];

    if (sanitizedBody.sendToStudent) {
      targets.push({
        role: 'Student',
        name: sanitizedBody.studentName,
        email: sanitizedBody.studentEmail,
      });
    }
    if (sanitizedBody.sendToParent) {
      targets.push({
        role: 'Parent / Guardian',
        name: sanitizedBody.parentName,
        email: sanitizedBody.parentEmail,
      });
    }

    const outcomes: RecipientDispatchOutcome[] = [];
    let primarySubjectLine = '';
    let primaryHtmlPreview = '';
    let primaryTextPreview = '';

    for (const target of targets) {
      if (!EMAIL_REGEX.test(target.email)) {
        outcomes.push({
          role: target.role,
          recipientName: target.name,
          recipientEmail: target.email || 'Not provided',
          status: 'Skipped (Invalid Email)',
          error: 'Recipient email address is missing or malformed.',
        });
        continue;
      }

      const rendered = buildResultEmailContent({
        recipientRole: target.role,
        recipientName: target.name,
        body: sanitizedBody,
        portalUrl,
      });

      if (!primaryHtmlPreview) {
        primarySubjectLine = rendered.subject;
        primaryHtmlPreview = rendered.html;
        primaryTextPreview = rendered.text;
      }

      if (transportMode === 'resend') {
        try {
          const sent = await sendViaResend({
            from: sender,
            to: target.email,
            subject: rendered.subject,
            html: rendered.html,
            text: rendered.text,
          });
          outcomes.push({
            role: target.role,
            recipientName: target.name,
            recipientEmail: target.email,
            status: 'Sent',
            messageId: sent.messageId,
          });
        } catch (err) {
          outcomes.push({
            role: target.role,
            recipientName: target.name,
            recipientEmail: target.email,
            status: 'Failed',
            error: err instanceof Error ? err.message : 'Resend delivery failed',
          });
        }
      } else if (transportMode === 'smtp') {
        try {
          const sent = await sendViaSmtp({
            from: sender,
            to: target.email,
            subject: rendered.subject,
            html: rendered.html,
            text: rendered.text,
          });
          outcomes.push({
            role: target.role,
            recipientName: target.name,
            recipientEmail: target.email,
            status: 'Sent',
            messageId: sent.messageId,
          });
        } catch (err) {
          outcomes.push({
            role: target.role,
            recipientName: target.name,
            recipientEmail: target.email,
            status: 'Failed',
            error: err instanceof Error ? err.message : 'SMTP delivery failed',
          });
        }
      } else {
        outcomes.push({
          role: target.role,
          recipientName: target.name,
          recipientEmail: target.email,
          status: 'Queued (Sandbox Outbox)',
          messageId: `outbox-${Date.now()}-${target.role === 'Student' ? 'stu' : 'par'}`,
        });
      }
    }

    if (!primaryHtmlPreview && sanitizedBody.entries.length > 0) {
      const fallbackRender = buildResultEmailContent({
        recipientRole: 'Student',
        recipientName: sanitizedBody.studentName,
        body: sanitizedBody,
        portalUrl,
      });
      primarySubjectLine = fallbackRender.subject;
      primaryHtmlPreview = fallbackRender.html;
      primaryTextPreview = fallbackRender.text;
    }

    const now = new Date();
    const record: OutboxEmailRecord = {
      id: `alert-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`,
      createdAt: `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`,
      studentId: sanitizedBody.studentId,
      studentName: sanitizedBody.studentName,
      matricNo: sanitizedBody.matricNo,
      classLabel: sanitizedBody.classLabel,
      subjectSummary: sanitizedBody.entries.map((e) => e.subjectCode).join(', '),
      gpa: sanitizedBody.gpa,
      uploadedBy: sanitizedBody.uploadedBy,
      triggerType: sanitizedBody.triggerType,
      deliveryMode: transportMode,
      subjectLine: primarySubjectLine,
      htmlPreview: primaryHtmlPreview,
      textPreview: primaryTextPreview,
      outcomes,
    };

    serverOutbox.unshift(record);
    if (serverOutbox.length > 60) {
      serverOutbox.length = 60;
    }

    res.json({
      ok: true,
      record,
    });
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SRMS server listening on http://0.0.0.0:${PORT} (mode: ${resolveTransportMode()})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SRMS server:', err);
  process.exit(1);
});
