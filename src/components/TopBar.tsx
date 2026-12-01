import { LogIn, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { AppView } from '../types/srms';

export type AuthRole = 'guest' | 'student' | 'staff' | 'owner';

interface TopBarProps {
  activeView: AppView;
  authRole: AuthRole;
  signedInLabel?: string;
  onNavigate: (view: AppView) => void;
  onSignOut: () => void;
}

const OWNER_NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'owner-portal', label: 'Owner Portal' },
  { id: 'defense-deck', label: 'Project Defense' },
  { id: 'staff-dashboard', label: 'HOD & Staff' },
  { id: 'overview', label: 'Overview' },
  { id: 'research-paper', label: 'Research' },
];

export function TopBar({
  activeView,
  authRole,
  signedInLabel,
  onNavigate,
  onSignOut,
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  const scrollToSection = (sectionId: string) => {
    setMobileOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 text-white backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5 lg:px-10">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() =>
            handleNav(
              authRole === 'owner'
                ? 'owner-portal'
                : authRole === 'staff'
                ? 'staff-dashboard'
                : authRole === 'student'
                ? 'student-portal'
                : 'login'
            )
          }
          className="font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-500"
        >
          JSUMAHS Majia SRMS
        </button>

        {/* Zone 2: Navigation strictly scoped to authenticated role or public section anchors */}
        {authRole === 'owner' ? (
          <nav
            aria-label="Owner navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
          >
            {OWNER_NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500 ${
                    isActive
                      ? 'text-white font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-emerald-500"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        ) : authRole === 'guest' ? (
          <nav
            aria-label="Portal sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
          >
            <button
              type="button"
              onClick={() => scrollToSection('portal-access')}
              className="py-1 text-slate-300 transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Portal Access
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('portal-capabilities')}
              className="py-1 text-slate-300 transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Capabilities
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('campus-gallery')}
              className="py-1 text-slate-300 transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Campus Gallery
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('portal-guide')}
              className="py-1 text-slate-300 transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              How It Works
            </button>
          </nav>
        ) : (
          <div className="hidden md:flex items-center text-xs font-medium text-slate-400 whitespace-nowrap">
            {authRole === 'student' && signedInLabel ? (
              <span>
                Signed in as <strong className="text-emerald-400">{signedInLabel}</strong>
              </span>
            ) : authRole === 'staff' && signedInLabel ? (
              <span>
                Staff Session · <strong className="text-blue-400">{signedInLabel}</strong>
              </span>
            ) : null}
          </div>
        )}

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {authRole === 'guest' ? (
            <button
              type="button"
              onClick={() => scrollToSection('portal-auth-card')}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onSignOut();
                setMobileOpen(false);
              }}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5 text-emerald-400" />
              <span>Sign Out</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-700 p-2 text-slate-200 hover:bg-slate-800"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950 px-6 py-4">
          <div className="flex flex-col gap-2">
            {authRole === 'owner' &&
              OWNER_NAV_ITEMS.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                      isActive
                        ? 'bg-emerald-900/60 text-emerald-300 font-semibold'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}

            {authRole === 'guest' && (
              <>
                <button
                  type="button"
                  onClick={() => scrollToSection('portal-access')}
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
                >
                  Portal Access
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('portal-capabilities')}
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
                >
                  Capabilities
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('campus-gallery')}
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
                >
                  Campus Gallery
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('portal-guide')}
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
                >
                  How It Works
                </button>
              </>
            )}

            {authRole === 'guest' ? (
              <button
                type="button"
                onClick={() => scrollToSection('portal-auth-card')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  setMobileOpen(false);
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <LogOut className="h-4 w-4 text-emerald-400" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
