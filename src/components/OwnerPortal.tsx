import {
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import { INITIAL_STAFF_ACCOUNTS, OWNER_ACCOUNT } from '../data/initialData';
import {
  AcademicCalendarEvent,
  AppView,
  BankAccount,
  CalendarCategory,
  FeeSchedule,
  formatClassLabel,
  PaymentRecord,
  PaymentStatus,
  ResultRecord,
  SiteSettings,
  Student,
  StudentClass,
  Subject,
  SystemAuditLogEntry,
} from '../types/srms';
import { CampusSpotlightCarousel } from './CampusSpotlightCarousel';
import { StudentDocumentsModal } from './StudentDocumentsModal';
import { SystemAuditLogPanel } from './SystemAuditLogPanel';

type OwnerTab =
  | 'overview'
  | 'payments'
  | 'banks'
  | 'calendar'
  | 'fees'
  | 'students'
  | 'audit-log'
  | 'settings';

interface OwnerPortalProps {
  ownerSignedIn: boolean;
  onSignInOwner: (
    fullName: string,
    email: string,
    passcode: string
  ) => { ok: true } | { ok: false; error: string };
  onSignOutOwner: () => void;
  students: Student[];
  classes: StudentClass[];
  subjects: Subject[];
  results: ResultRecord[];
  payments: PaymentRecord[];
  feeSchedules: FeeSchedule[];
  bankAccounts: BankAccount[];
  calendarEvents: AcademicCalendarEvent[];
  auditLogs: SystemAuditLogEntry[];
  siteSettings: SiteSettings;
  onUpdatePaymentStatus: (paymentId: string, status: PaymentStatus, verifiedBy: string) => void;
  onAddBankAccount: (input: Omit<BankAccount, 'id'>) => void;
  onToggleBankAccountActive: (id: string) => void;
  onDeleteBankAccount: (id: string) => void;
  onAddCalendarEvent: (input: Omit<AcademicCalendarEvent, 'id'>) => void;
  onDeleteCalendarEvent: (id: string) => void;
  onAddFeeSchedule: (input: Omit<FeeSchedule, 'id'>) => void;
  onDeleteFeeSchedule: (id: string) => void;
  onDeleteStudent: (id: string) => void;
  onUpdateSiteSettings: (patch: Partial<SiteSettings>) => void;
  onNavigate: (view: AppView) => void;
  onResetDemoData: () => void;
}

export function OwnerPortal({
  ownerSignedIn,
  onSignInOwner,
  onSignOutOwner,
  students,
  classes,
  subjects,
  results,
  payments,
  feeSchedules,
  bankAccounts,
  calendarEvents,
  auditLogs,
  siteSettings,
  onUpdatePaymentStatus,
  onAddBankAccount,
  onToggleBankAccountActive,
  onDeleteBankAccount,
  onAddCalendarEvent,
  onDeleteCalendarEvent,
  onAddFeeSchedule,
  onDeleteFeeSchedule,
  onDeleteStudent,
  onUpdateSiteSettings,
  onNavigate,
  onResetDemoData,
}: OwnerPortalProps) {
  const [activeTab, setActiveTab] = useState<OwnerTab>('overview');
  const [fullNameInput, setFullNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [inspectedStudent, setInspectedStudent] = useState<Student | null>(null);
  const [copiedDirectUrl, setCopiedDirectUrl] = useState(false);

  // Payment Filter State
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'All' | PaymentStatus>('All');
  const [paymentSearch, setPaymentSearch] = useState('');

  // Bank Account Form State
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [bankPurpose, setBankPurpose] = useState('Tuition & Academic Fees');
  const [bankBranch, setBankBranch] = useState('Dutse Branch, Jigawa State');

  // Academic Calendar Form State
  const [calTitle, setCalTitle] = useState('');
  const [calDate, setCalDate] = useState('2026-12-01');
  const [calEndDate, setCalEndDate] = useState('');
  const [calCategory, setCalCategory] = useState<CalendarCategory>('Registration');
  const [calDesc, setCalDesc] = useState('');

  // Fee Form State
  const [feeTitle, setFeeTitle] = useState('');
  const [feeAmount, setFeeAmount] = useState(12000);
  const [feeDesc, setFeeDesc] = useState('');
  const [feeRequired, setFeeRequired] = useState(false);

  // Settings Banner
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Owner Auth Gate — Strictly Restricted to Abdurrahman Adamu Only
  if (!ownerSignedIn) {
    const handleOwnerLogin = (e: FormEvent) => {
      e.preventDefault();
      const res = onSignInOwner(fullNameInput, emailInput, passcodeInput);
      if (!res.ok) {
        setAuthError(res.error);
        return;
      }
      setAuthError(null);
    };

    return (
      <div className="mx-auto flex max-w-[1440px] items-center justify-center px-6 py-16 lg:px-10">
        <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white md:grid-cols-12">
          <div className="flex flex-col justify-between bg-slate-950 p-8 text-white md:col-span-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
                <Lock className="h-3.5 w-3.5" />
                <span>Restricted Owner Access</span>
              </div>
              <h1 className="mt-3 font-display text-2xl font-semibold">
                Owner Control Center
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                This portal is strictly reserved for <strong className="text-white">Abdurrahman Adamu</strong>. No other staff member, student, or external user can sign into this administrative space.
              </p>
            </div>
            <div className="mt-8 border-t border-slate-800 pt-4 text-xs text-slate-400">
              Authorized Owner: {OWNER_ACCOUNT.name}
              <div className="mt-1 truncate">{siteSettings.universityName}</div>
            </div>
          </div>

          <div className="p-8 md:col-span-7">
            <h2 className="font-sans text-lg font-semibold text-slate-900">
              Verify Owner Identity (Abdurrahman Adamu Only)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Enter Abdurrahman Adamu’s full name, owner email, and private owner passcode to unlock the platform controls.
            </p>

            <form onSubmit={handleOwnerLogin} className="mt-6 space-y-4">
              <div>
                <label htmlFor="owner-fullname" className="block text-xs font-medium text-slate-700">
                  Authorized Owner Full Name
                </label>
                <input
                  id="owner-fullname"
                  type="text"
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  placeholder="Abdurrahman Adamu"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label htmlFor="owner-email" className="block text-xs font-medium text-slate-700">
                  Owner Email
                </label>
                <input
                  id="owner-email"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="abdurrahmanharbo@gmail.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label htmlFor="owner-pass" className="block text-xs font-medium text-slate-700">
                  Owner Passcode
                </label>
                <input
                  id="owner-pass"
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter owner passcode"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                  required
                />
              </div>
              {authError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                  {authError}
                </div>
              )}
              <button
                type="submit"
                className="w-full rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
              >
                Unlock Owner Portal
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const verifiedTotalNaira = payments
    .filter((p) => p.status === 'Verified')
    .reduce((sum, p) => sum + p.amountNaira, 0);
  const pendingPayments = payments.filter((p) => p.status === 'Pending Verification');

  const filteredPayments = payments.filter((p) => {
    const matchesStatus = paymentStatusFilter === 'All' || p.status === paymentStatusFilter;
    const q = paymentSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.studentName.toLowerCase().includes(q) ||
      p.matricNo.toLowerCase().includes(q) ||
      p.referenceCode.toLowerCase().includes(q) ||
      p.feeTitle.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const navItems: Array<{ id: OwnerTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Owner Overview', icon: LayoutDashboard },
    { id: 'payments', label: `Payments (${pendingPayments.length} Pending)`, icon: CreditCard },
    { id: 'banks', label: `Bank Accounts (${bankAccounts.length})`, icon: Building2 },
    { id: 'calendar', label: `Academic Calendar (${calendarEvents.length})`, icon: CalendarDays },
    { id: 'fees', label: 'Fee Structure', icon: Plus },
    { id: 'students', label: 'All Students', icon: Users },
    { id: 'audit-log', label: `System Audit Log (${auditLogs.length})`, icon: History },
    { id: 'settings', label: 'Site Settings', icon: Settings },
  ];

  const handleCopyDirectLink = async () => {
    const shareUrl =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://ais-pre-o24jxehpnxm3wdyg6w5tds-1023139251433.europe-west2.run.app';
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedDirectUrl(true);
      setTimeout(() => setCopiedDirectUrl(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-65px)] max-w-[1440px] flex-col lg:flex-row">
      {/* Owner Sidebar */}
      <aside className="w-full shrink-0 border-b border-slate-200 bg-slate-950 text-white lg:w-[260px] lg:border-b-0 lg:border-r lg:border-slate-800">
        <div className="border-b border-slate-800 p-5">
          <div className="text-xs font-medium text-emerald-300">Website Owner Only</div>
          <div className="mt-0.5 text-sm font-semibold text-white truncate">
            {OWNER_ACCOUNT.name}
          </div>
          <div className="text-xs text-slate-400 truncate">{siteSettings.universityName}</div>
        </div>

        <nav className="flex flex-row gap-1 overflow-x-auto p-3 lg:flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block border-t border-slate-800 p-4 space-y-2">
          <button
            type="button"
            onClick={onResetDemoData}
            className="flex w-full items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset System Data</span>
          </button>
          <button
            type="button"
            onClick={onSignOutOwner}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Lock Owner Portal</span>
          </button>
        </div>
      </aside>

      {/* Main Owner Viewport */}
      <main className="flex-1 bg-slate-50 p-6 lg:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="text-xs text-slate-500">
            <span>Owner Portal ({OWNER_ACCOUNT.name})</span>
            <span className="mx-2">/</span>
            <span className="font-semibold text-slate-900">
              {navItems.find((n) => n.id === activeTab)?.label}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyDirectLink()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap shrink-0"
            >
              {copiedDirectUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedDirectUrl ? 'Direct Link Copied' : 'Copy Chrome Direct Link'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('staff-dashboard')}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Open HOD / Staff Console
            </button>
            <button
              type="button"
              onClick={() => onNavigate('defense-deck')}
              className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              Projector Defense Deck
            </button>
          </div>
        </div>

        {/* OWNER OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-xs text-slate-500">Verified Revenue</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-emerald-800 tabular-nums">
                  ₦{verifiedTotalNaira.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-xs text-slate-500">Pending Payment Approvals</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
                  {pendingPayments.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-xs text-slate-500">Active Bank Accounts</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-slate-950 tabular-nums">
                  {bankAccounts.filter((b) => b.isActive).length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="text-xs text-slate-500">Students / Courses / Results</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-slate-950 tabular-nums">
                  {students.length} / {subjects.length} / {results.length}
                </div>
              </div>
            </div>

            <CampusSpotlightCarousel
              universityName={siteSettings.universityName}
              departmentName={siteSettings.departmentName}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <h2 className="font-sans text-base font-semibold text-slate-900">
                    Recent Payment Registrations
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('payments')}
                    className="text-xs font-semibold text-emerald-800 hover:underline"
                  >
                    Manage All Payments
                  </button>
                </div>
                <div className="mt-4 divide-y divide-slate-100">
                  {payments.slice(0, 5).map((p) => (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                      <div>
                        <div className="font-semibold text-slate-900">
                          {p.studentName}{' '}
                          <span className="font-mono font-normal text-slate-500">({p.matricNo})</span>
                        </div>
                        <div className="mt-0.5 text-slate-600">
                          {p.feeTitle} · <span className="font-mono">{p.referenceCode}</span>
                          {p.bankDetails && <span className="ml-1 text-slate-500">· {p.bankDetails}</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-semibold text-slate-950 tabular-nums">
                          ₦{p.amountNaira.toLocaleString()}
                        </span>
                        {p.status === 'Pending Verification' ? (
                          <button
                            type="button"
                            onClick={() => onUpdatePaymentStatus(p.id, 'Verified', OWNER_ACCOUNT.name)}
                            className="rounded-md bg-emerald-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-900"
                          >
                            Verify
                          </button>
                        ) : (
                          <span
                            className={`text-xs font-semibold ${
                              p.status === 'Verified' ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {p.status}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-sans text-base font-semibold text-slate-900">
                    University Bank Accounts
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('banks')}
                    className="text-xs font-semibold text-emerald-800 hover:underline"
                  >
                    Manage Banks
                  </button>
                </div>
                <div className="mt-4 space-y-2.5 text-xs">
                  {bankAccounts.slice(0, 4).map((bank) => (
                    <div key={bank.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-center justify-between font-semibold text-slate-900">
                        <span>{bank.bankName}</span>
                        <span className="font-mono text-emerald-800 tabular-nums">{bank.accountNumber}</span>
                      </div>
                      <div className="mt-0.5 text-slate-500 truncate">{bank.purpose}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 border-t border-slate-200 pt-4 text-xs text-slate-600 space-y-1">
                  {INITIAL_STAFF_ACCOUNTS.map((s) => (
                    <div key={s.id} className="flex justify-between">
                      <span>{s.name} ({s.role})</span>
                      <span className="font-mono text-slate-500">{s.email}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PAYMENTS APPROVALS & LEDGER */}
        {activeTab === 'payments' && (
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="font-sans text-base font-semibold text-slate-900">
                  Student Payment Registrations & Verification
                </h2>
                <p className="text-xs text-slate-500">
                  Approve bank transfer or bursary teller payments, or audit verified Remita/card transactions.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={paymentSearch}
                    onChange={(e) => setPaymentSearch(e.target.value)}
                    placeholder="Search matric or RRR..."
                    className="rounded-lg border border-slate-300 py-1.5 pl-8 pr-3 text-xs"
                  />
                </div>
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {(['All', 'Pending Verification', 'Verified', 'Rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setPaymentStatusFilter(st)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                        paymentStatusFilter === st
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st === 'Pending Verification' ? 'Pending' : st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 font-medium">Reference</th>
                    <th className="py-2.5 font-medium">Student</th>
                    <th className="py-2.5 font-medium">Fee & Bank</th>
                    <th className="py-2.5 font-medium">Method</th>
                    <th className="py-2.5 text-right font-medium">Amount</th>
                    <th className="py-2.5 font-medium">Status</th>
                    <th className="py-2.5 text-right font-medium">Owner Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-3 font-mono font-semibold text-slate-900">{p.referenceCode}</td>
                      <td className="py-3">
                        <div className="font-medium text-slate-900">{p.studentName}</div>
                        <div className="font-mono text-[11px] text-slate-500">{p.matricNo}</div>
                      </td>
                      <td className="py-3 text-slate-700">
                        <div>{p.feeTitle}</div>
                        <div className="text-[11px] text-slate-500">
                          {p.bankDetails ? p.bankDetails : `${p.session} · ${p.semester}`}
                        </div>
                      </td>
                      <td className="py-3 text-slate-600">{p.paymentMethod}</td>
                      <td className="py-3 text-right font-mono font-semibold tabular-nums text-slate-950">
                        ₦{p.amountNaira.toLocaleString()}
                      </td>
                      <td className="py-3">
                        {p.status === 'Verified' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Verified</span>
                          </span>
                        )}
                        {p.status === 'Pending Verification' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                            <Clock className="h-3.5 w-3.5" />
                            <span>Pending</span>
                          </span>
                        )}
                        {p.status === 'Rejected' && (
                          <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Rejected</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap space-x-2">
                        {p.status !== 'Verified' && (
                          <button
                            type="button"
                            onClick={() => onUpdatePaymentStatus(p.id, 'Verified', OWNER_ACCOUNT.name)}
                            className="rounded bg-emerald-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-900"
                          >
                            Verify
                          </button>
                        )}
                        {p.status !== 'Rejected' && (
                          <button
                            type="button"
                            onClick={() => onUpdatePaymentStatus(p.id, 'Rejected', OWNER_ACCOUNT.name)}
                            className="rounded border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            Reject
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MULTIPLE BANK ACCOUNTS MANAGEMENT */}
        {activeTab === 'banks' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!bankName.trim() || !accountNumber.trim()) return;
                onAddBankAccount({
                  bankName: bankName.trim(),
                  accountName: accountName.trim() || 'JSUMAHS Majia — University Revenue Account',
                  accountNumber: accountNumber.trim(),
                  purpose: bankPurpose.trim(),
                  branch: bankBranch.trim(),
                  isActive: true,
                });
                setBankName('');
                setAccountName('');
                setAccountNumber('');
              }}
              className="h-fit rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4"
            >
              <h2 className="font-sans text-base font-semibold text-slate-900">
                Add University Bank Account
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Published accounts appear immediately inside Student Payment Registration.
              </p>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Bank Name</label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. Keystone Bank Plc"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Account Number (NUBAN)</label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="10-digit account number"
                    maxLength={10}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Account Name</label>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="JSUMAHS Majia — Revenue"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Payment Purpose</label>
                  <input
                    type="text"
                    value={bankPurpose}
                    onChange={(e) => setBankPurpose(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Branch</label>
                  <input
                    type="text"
                    value={bankBranch}
                    onChange={(e) => setBankBranch(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Bank Account</span>
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
              <h2 className="font-sans text-base font-semibold text-slate-900">
                Designated Institutional Bank Accounts ({bankAccounts.length})
              </h2>
              <div className="mt-4 divide-y divide-slate-100">
                {bankAccounts.map((bank) => (
                  <div key={bank.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">{bank.bankName}</span>
                        <span className="font-mono text-sm font-semibold text-emerald-800 tabular-nums">
                          {bank.accountNumber}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-700">{bank.accountName}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {bank.purpose} · {bank.branch}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleBankAccountActive(bank.id)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                          bank.isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {bank.isActive ? 'Active' : 'Disabled'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBankAccount(bank.id)}
                        className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ACADEMIC CALENDAR MANAGEMENT */}
        {activeTab === 'calendar' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!calTitle.trim() || !calDate) return;
                onAddCalendarEvent({
                  title: calTitle.trim(),
                  date: calDate,
                  endDate: calEndDate.trim() || undefined,
                  session: siteSettings.currentSession,
                  semester: siteSettings.currentSemester,
                  category: calCategory,
                  description:
                    calDesc.trim() || 'Official university academic milestone published by Owner.',
                });
                setCalTitle('');
                setCalEndDate('');
                setCalDesc('');
              }}
              className="h-fit rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4"
            >
              <h2 className="font-sans text-base font-semibold text-slate-900">
                Add Academic Calendar Date
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Published dates sync directly to every Student Dashboard calendar.
              </p>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Event Title</label>
                  <input
                    type="text"
                    value={calTitle}
                    onChange={(e) => setCalTitle(e.target.value)}
                    placeholder="e.g. Matriculation & ID Clearance"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Start Date</label>
                    <input
                      type="date"
                      value={calDate}
                      onChange={(e) => setCalDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">End Date (Optional)</label>
                    <input
                      type="date"
                      value={calEndDate}
                      onChange={(e) => setCalEndDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Category</label>
                  <select
                    value={calCategory}
                    onChange={(e) => setCalCategory(e.target.value as CalendarCategory)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="Registration">Registration</option>
                    <option value="Payment">Payment</option>
                    <option value="ID Card">ID Card</option>
                    <option value="Lectures">Lectures</option>
                    <option value="Examination">Examination</option>
                    <option value="Holiday">Holiday</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Description</label>
                  <textarea
                    rows={2}
                    value={calDesc}
                    onChange={(e) => setCalDesc(e.target.value)}
                    placeholder="Instructions for students..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
                >
                  <Plus className="h-4 w-4" />
                  <span>Publish Calendar Event</span>
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
              <h2 className="font-sans text-base font-semibold text-slate-900">
                University Academic Calendar Events ({calendarEvents.length})
              </h2>
              <div className="mt-4 divide-y divide-slate-100">
                {calendarEvents.map((ev) => (
                  <div key={ev.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-emerald-800 tabular-nums">
                          {ev.date}
                          {ev.endDate ? ` → ${ev.endDate}` : ''}
                        </span>
                        <span className="font-semibold text-slate-500">· {ev.category}</span>
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-slate-900">{ev.title}</div>
                      <p className="mt-0.5 text-xs text-slate-600">{ev.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteCalendarEvent(ev.id)}
                      className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* FEE STRUCTURE CONFIGURATION */}
        {activeTab === 'fees' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!feeTitle.trim()) return;
                onAddFeeSchedule({
                  title: feeTitle.trim(),
                  amountNaira: Math.max(0, feeAmount),
                  description: feeDesc.trim() || 'University institutional payment item.',
                  requiredForResult: feeRequired,
                });
                setFeeTitle('');
                setFeeDesc('');
              }}
              className="h-fit rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4"
            >
              <h2 className="font-sans text-base font-semibold text-slate-900">
                Add University Fee Item
              </h2>
              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Fee Title</label>
                  <input
                    type="text"
                    value={feeTitle}
                    onChange={(e) => setFeeTitle(e.target.value)}
                    placeholder="e.g. Student ID & ICT Fee"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Amount (₦ Naira)</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={feeAmount}
                    onChange={(e) => setFeeAmount(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Description</label>
                  <textarea
                    rows={2}
                    value={feeDesc}
                    onChange={(e) => setFeeDesc(e.target.value)}
                    placeholder="Purpose of fee..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={feeRequired}
                    onChange={(e) => setFeeRequired(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-800"
                  />
                  <span>Required for Exam Clearance</span>
                </label>
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
                >
                  <Plus className="h-4 w-4" />
                  <span>Publish Fee Item</span>
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
              <h2 className="font-sans text-base font-semibold text-slate-900">
                Active Payment Fee Schedules ({feeSchedules.length})
              </h2>
              <div className="mt-4 divide-y divide-slate-100">
                {feeSchedules.map((fee) => (
                  <div key={fee.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {fee.title}{' '}
                        {fee.requiredForResult && (
                          <span className="ml-2 text-xs font-medium text-emerald-800">
                            · Compulsory Clearance
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">{fee.description}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-sm font-semibold text-slate-950 tabular-nums">
                        ₦{fee.amountNaira.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteFeeSchedule(fee.id)}
                        className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ALL STUDENTS */}
        {activeTab === 'students' && (
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="font-sans text-base font-semibold text-slate-900">
                  All Registered Student Accounts ({students.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Includes self-registered students and staff-enrolled records.
                </p>
              </div>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 font-medium">Matric No</th>
                    <th className="py-2.5 font-medium">Student Name</th>
                    <th className="py-2.5 font-medium">Class</th>
                    <th className="py-2.5 font-medium">Documents</th>
                    <th className="py-2.5 font-medium">Registered</th>
                    <th className="py-2.5 text-right font-medium">Verified Paid</th>
                    <th className="py-2.5 text-right font-medium">Owner Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((s) => {
                    const cls = classes.find((c) => c.id === s.classId);
                    const totalPaid = payments
                      .filter((p) => p.studentId === s.id && p.status === 'Verified')
                      .reduce((sum, p) => sum + p.amountNaira, 0);
                    const docCount = s.documents
                      ? Object.values(s.documents).filter(Boolean).length
                      : s.passportPhoto
                      ? 1
                      : 0;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-3 font-mono font-semibold text-slate-900">{s.matricNo}</td>
                        <td className="py-3 font-medium text-slate-900">{s.fullName}</td>
                        <td className="py-3 text-slate-600">{cls ? formatClassLabel(cls) : '—'}</td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={() => setInspectedStudent(s)}
                            className="font-mono font-semibold text-blue-700 hover:underline tabular-nums"
                          >
                            {docCount}/4 Docs
                          </button>
                        </td>
                        <td className="py-3 font-mono text-slate-500 tabular-nums">{s.regDate}</td>
                        <td className="py-3 text-right font-mono font-semibold text-emerald-800 tabular-nums">
                          ₦{totalPaid.toLocaleString()}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap space-x-3">
                          <button
                            type="button"
                            onClick={() => setInspectedStudent(s)}
                            className="font-medium text-blue-700 hover:underline"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteStudent(s.id)}
                            className="font-medium text-red-700 hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SYSTEM AUDIT LOG */}
        {activeTab === 'audit-log' && <SystemAuditLogPanel auditLogs={auditLogs} />}

        {/* SITE SETTINGS */}
        {activeTab === 'settings' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSettingsSaved(true);
              setTimeout(() => setSettingsSaved(false), 2500);
            }}
            className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <h2 className="font-sans text-base font-semibold text-slate-900">
              Website & Institutional Settings
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">University Name</label>
                <input
                  type="text"
                  value={siteSettings.universityName}
                  onChange={(e) => onUpdateSiteSettings({ universityName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Department Name</label>
                <input
                  type="text"
                  value={siteSettings.departmentName}
                  onChange={(e) => onUpdateSiteSettings({ departmentName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Current Session</label>
                <input
                  type="text"
                  value={siteSettings.currentSession}
                  onChange={(e) => onUpdateSiteSettings({ currentSession: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Current Semester</label>
                <select
                  value={siteSettings.currentSemester}
                  onChange={(e) => onUpdateSiteSettings({ currentSemester: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option>First Semester</option>
                  <option>Second Semester</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2.5 pt-2 text-sm text-slate-800">
              <input
                type="checkbox"
                checked={siteSettings.allowStudentSelfRegistration}
                onChange={(e) =>
                  onUpdateSiteSettings({ allowStudentSelfRegistration: e.target.checked })
                }
                className="rounded border-slate-300 text-emerald-800"
              />
              <span>Allow students to self-register and access their dashboard directly</span>
            </label>

            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              {settingsSaved ? (
                <span className="text-xs font-semibold text-emerald-800">
                  Website settings saved immediately.
                </span>
              ) : (
                <span className="text-xs text-slate-500">Changes reflect across all portals.</span>
              )}
              <button
                type="submit"
                className="rounded-lg bg-emerald-800 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                Save Settings
              </button>
            </div>
          </form>
        )}
      </main>

      <StudentDocumentsModal
        student={inspectedStudent}
        onClose={() => setInspectedStudent(null)}
      />
    </div>
  );
}
