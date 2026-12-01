/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { LoginHub } from './components/LoginHub';
import { OverviewPage } from './components/OverviewPage';
import { OwnerPortal } from './components/OwnerPortal';
import { ProjectDefenseDeck } from './components/ProjectDefenseDeck';
import { ResearchPaper } from './components/ResearchPaper';
import { StaffDashboard } from './components/StaffDashboard';
import { StudentPortal } from './components/StudentPortal';
import { AuthRole, TopBar } from './components/TopBar';
import { PROJECT_METADATA } from './data/initialData';
import { useSrmsStore } from './hooks/useSrmsStore';
import { AppView } from './types/srms';

const OWNER_ALLOWED_VIEWS: ReadonlyArray<AppView> = [
  'owner-portal',
  'defense-deck',
  'staff-dashboard',
  'overview',
  'research-paper',
];

function normalizeUrlToRoot() {
  if (
    window.location.pathname !== '/' ||
    window.location.search !== '' ||
    window.location.hash !== ''
  ) {
    window.history.replaceState(null, '', '/');
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('login');

  const store = useSrmsStore();

  const activeStudent = store.currentStudentId
    ? store.students.find((s) => s.id === store.currentStudentId) ?? null
    : null;

  const authRole: AuthRole = store.ownerSignedIn
    ? 'owner'
    : store.currentStaff
    ? 'staff'
    : activeStudent
    ? 'student'
    : 'guest';

  const isAuthenticated = authRole !== 'guest';

  const signedInLabel =
    authRole === 'student'
      ? activeStudent?.fullName
      : authRole === 'staff'
      ? store.currentStaff?.name
      : undefined;

  // Enforce strict role-based view access — unauthenticated guests are locked exclusively to 'login'
  const effectiveView: AppView = (() => {
    if (!isAuthenticated) {
      return 'login';
    }
    if (authRole === 'owner') {
      return OWNER_ALLOWED_VIEWS.includes(activeView) ? activeView : 'owner-portal';
    }
    if (authRole === 'staff') {
      return 'staff-dashboard';
    }
    if (authRole === 'student') {
      return 'student-portal';
    }
    return 'login';
  })();

  // Guard against direct URL / path / hash / history manipulation
  useEffect(() => {
    const enforceRouteLock = () => {
      normalizeUrlToRoot();

      if (!isAuthenticated) {
        if (activeView !== 'login') {
          setActiveView('login');
        }
        return;
      }

      if (authRole === 'student' && activeView !== 'student-portal') {
        setActiveView('student-portal');
      } else if (authRole === 'staff' && activeView !== 'staff-dashboard') {
        setActiveView('staff-dashboard');
      } else if (authRole === 'owner' && !OWNER_ALLOWED_VIEWS.includes(activeView)) {
        setActiveView('owner-portal');
      }
    };

    enforceRouteLock();
    window.addEventListener('popstate', enforceRouteLock);
    window.addEventListener('hashchange', enforceRouteLock);
    return () => {
      window.removeEventListener('popstate', enforceRouteLock);
      window.removeEventListener('hashchange', enforceRouteLock);
    };
  }, [isAuthenticated, authRole, activeView]);

  const handleNavigate = (view: AppView) => {
    normalizeUrlToRoot();

    if (!isAuthenticated) {
      setActiveView('login');
      return;
    }

    if (authRole === 'student') {
      setActiveView('student-portal');
    } else if (authRole === 'staff') {
      setActiveView('staff-dashboard');
    } else if (authRole === 'owner') {
      setActiveView(OWNER_ALLOWED_VIEWS.includes(view) ? view : 'owner-portal');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOutAll = () => {
    store.signOutStudent();
    store.signOutStaff();
    store.signOutOwner();
    setActiveView('login');
    normalizeUrlToRoot();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStudentResult = () => {
    if (!isAuthenticated) {
      setActiveView('login');
      return;
    }
    if (authRole === 'student') {
      setActiveView('student-portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeView={effectiveView}
        authRole={authRole}
        signedInLabel={signedInLabel}
        onNavigate={handleNavigate}
        onSignOut={handleSignOutAll}
      />

      <div className="flex-1">
        {!isAuthenticated && effectiveView === 'login' && (
          <LoginHub
            classes={store.classes}
            allowStudentSelfRegistration={store.siteSettings.allowStudentSelfRegistration}
            onRegisterStudent={store.registerStudentAccount}
            onSignInStudent={store.signInStudent}
            onResetStudentPassword={store.resetStudentPassword}
            onSignInStaff={store.signInStaff}
            onSignInOwner={store.signInOwner}
            onNavigate={handleNavigate}
          />
        )}

        {authRole === 'owner' && effectiveView === 'overview' && (
          <OverviewPage
            onNavigate={handleNavigate}
            onQuickLookup={handleOpenStudentResult}
            students={store.students}
            classes={store.classes}
            subjects={store.subjects}
            results={store.results}
            calendarEvents={store.calendarEvents}
          />
        )}

        {authRole === 'student' && activeStudent && effectiveView === 'student-portal' && (
          <StudentPortal
            students={store.students}
            classes={store.classes}
            subjects={store.subjects}
            combinations={store.combinations}
            results={store.results}
            dispatchLogs={store.dispatchLogs}
            resultEmailAlerts={store.resultEmailAlerts}
            feeSchedules={store.feeSchedules}
            bankAccounts={store.bankAccounts}
            calendarEvents={store.calendarEvents}
            payments={store.payments}
            courseRegistrations={store.courseRegistrations}
            siteSettings={store.siteSettings}
            currentStudentId={activeStudent.id}
            onRegisterStudent={store.registerStudentAccount}
            onSignInStudent={store.signInStudent}
            onResetStudentPassword={store.resetStudentPassword}
            onSignOutStudent={() => {
              store.signOutStudent();
              setActiveView('login');
              normalizeUrlToRoot();
            }}
            onBackToLogin={() => handleNavigate('login')}
            onUpdateStudentPassport={store.updateStudentPassport}
            onSubmitPayment={store.submitPayment}
            onSaveCourseRegistration={store.saveCourseRegistration}
            onLogDispatch={store.logParentDispatch}
            onLogResultEmailAlert={store.logResultEmailAlert}
          />
        )}

        {(authRole === 'staff' || authRole === 'owner') && effectiveView === 'staff-dashboard' && (
          <StaffDashboard
            currentStaff={store.currentStaff}
            onSignIn={store.signInStaff}
            onSignOut={() => {
              store.signOutStaff();
              setActiveView('login');
              normalizeUrlToRoot();
            }}
            classes={store.classes}
            subjects={store.subjects}
            combinations={store.combinations}
            students={store.students}
            results={store.results}
            dispatchLogs={store.dispatchLogs}
            resultEmailAlerts={store.resultEmailAlerts}
            emailAlertSettings={store.emailAlertSettings}
            payments={store.payments}
            siteSettings={store.siteSettings}
            onAddClass={store.addClass}
            onDeleteClass={store.deleteClass}
            onAddSubject={store.addSubject}
            onUpdateSubject={store.updateSubject}
            onDeleteSubject={store.deleteSubject}
            onAddCombination={store.addCombination}
            onDeleteCombination={store.deleteCombination}
            onAddStudent={store.addStudent}
            onDeleteStudent={store.deleteStudent}
            onUpsertStudentResults={store.upsertStudentResults}
            onUpdateSingleResult={store.updateSingleResult}
            onDeleteResult={store.deleteResult}
            onLogResultEmailAlert={store.logResultEmailAlert}
            onUpdateEmailAlertSettings={store.updateEmailAlertSettings}
            onInspectStudentResult={handleOpenStudentResult}
            onResetDemoData={store.resetDemoData}
          />
        )}

        {authRole === 'owner' && effectiveView === 'owner-portal' && (
          <OwnerPortal
            ownerSignedIn={store.ownerSignedIn}
            onSignInOwner={store.signInOwner}
            onSignOutOwner={() => {
              store.signOutOwner();
              setActiveView('login');
              normalizeUrlToRoot();
            }}
            students={store.students}
            classes={store.classes}
            subjects={store.subjects}
            results={store.results}
            payments={store.payments}
            feeSchedules={store.feeSchedules}
            bankAccounts={store.bankAccounts}
            calendarEvents={store.calendarEvents}
            auditLogs={store.auditLogs}
            siteSettings={store.siteSettings}
            onUpdatePaymentStatus={store.updatePaymentStatus}
            onAddBankAccount={store.addBankAccount}
            onToggleBankAccountActive={store.toggleBankAccountActive}
            onDeleteBankAccount={store.deleteBankAccount}
            onAddCalendarEvent={store.addCalendarEvent}
            onDeleteCalendarEvent={store.deleteCalendarEvent}
            onAddFeeSchedule={store.addFeeSchedule}
            onDeleteFeeSchedule={store.deleteFeeSchedule}
            onDeleteStudent={store.deleteStudent}
            onUpdateSiteSettings={store.updateSiteSettings}
            onNavigate={handleNavigate}
            onResetDemoData={store.resetDemoData}
          />
        )}

        {authRole === 'owner' && effectiveView === 'research-paper' && <ResearchPaper />}

        {authRole === 'owner' && effectiveView === 'defense-deck' && (
          <ProjectDefenseDeck
            studentsCount={store.students.length}
            classesCount={store.classes.length}
            subjectsCount={store.subjects.length}
            resultsCount={store.results.length}
            bankAccountsCount={store.bankAccounts.filter((b) => b.isActive).length}
            onNavigate={handleNavigate}
          />
        )}
      </div>

      {/* Quiet Editorial Footer in Black, Green & Blue */}
      <footer className="no-print border-t border-slate-800 bg-slate-950 text-slate-300">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-4 px-6 py-6 text-xs sm:flex-row sm:items-center lg:px-10">
          <div>
            <span className="font-semibold text-white">{PROJECT_METADATA.shortTitle}</span>
            <span className="mx-2 text-slate-600" aria-hidden="true">·</span>
            <span className="text-slate-400">{PROJECT_METADATA.caseStudy}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-slate-400">
              {PROJECT_METADATA.author} ({PROJECT_METADATA.matricNo})
            </span>
            {authRole === 'owner' && (
              <>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => handleNavigate('owner-portal')}
                  className="font-medium text-emerald-400 hover:text-emerald-300"
                >
                  Owner Portal
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('staff-dashboard')}
                  className="font-medium text-blue-400 hover:text-blue-300"
                >
                  Staff Console
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('research-paper')}
                  className="font-medium text-slate-300 hover:text-white"
                >
                  Thesis Paper
                </button>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
