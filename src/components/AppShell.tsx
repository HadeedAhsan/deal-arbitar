import {
  BookOpen,
  ChevronRight,
  Database,
  FlaskConical,
  Inbox,
  Menu,
  RotateCcw,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { RuntimeStatus } from '../../shared/types.ts';
import { ScaleMark } from './ScaleMark.tsx';

export type ActiveTab = 'inbox' | 'evidence' | 'tests' | 'guide';

interface AppShellProps {
  activeTab: ActiveTab;
  selectedCaseId: string | null;
  caseCount: number;
  runtime: RuntimeStatus | null;
  resetting: boolean;
  onSelectTab: (tab: ActiveTab) => void;
  onBackToInbox: () => void;
  onResetDemo: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: typeof Inbox;
}> = [
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'evidence', label: 'Evidence', icon: Database },
  { id: 'tests', label: 'Test Suite', icon: FlaskConical },
  { id: 'guide', label: 'Guide', icon: BookOpen },
];

export function AppShell({
  activeTab,
  selectedCaseId,
  caseCount,
  runtime,
  resetting,
  onSelectTab,
  onBackToInbox,
  onResetDemo,
  children,
}: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);

  const isLive = runtime?.executionMode === 'vertex_ai_live';

  function handleNavClick(tab: ActiveTab) {
    onSelectTab(tab);
    setMobileNavOpen(false);
  }

  return (
    <div className="flex min-h-screen bg-[#F7F6F1] text-[#0B1829]">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      {/* Desktop Left Navigation Rail */}
      <aside
        aria-label="Workspace navigation"
        className="hidden w-[228px] shrink-0 flex-col border-r border-[#E5E3DA] bg-[#FFFFFF] lg:sticky lg:top-0 lg:flex lg:h-screen"
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-[#EFECE3] px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1829] text-[#E6F3F0] shadow-xs">
            <ScaleMark className="h-[19px] w-[19px]" />
          </span>
          <div className="min-w-0 leading-tight">
            <span className="block font-display text-[15px] font-bold tracking-tight text-[#0B1829]">
              Deal Arbitar
            </span>
            <span className="block text-[10.5px] font-medium text-[#667384]">
              Dispute resolution
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Primary sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`group flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#E6F3F0] text-[#085852]'
                    : 'text-[#4B5A6C] hover:bg-[#F7F6F1] hover:text-[#0B1829]'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <Icon
                    className={`h-4 w-4 transition-colors ${
                      active
                        ? 'text-[#0A6E67]'
                        : 'text-[#667384] group-hover:text-[#0B1829]'
                    }`}
                    aria-hidden="true"
                  />
                  {item.label}
                </span>
                {item.id === 'inbox' && caseCount > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'font-semibold text-[#085852]' : 'text-[#667384]'
                    }`}
                  >
                    {caseCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[#EFECE3] p-4">
          <p className="text-[11px] leading-relaxed text-[#667384]">
            Fictional dataset · Explicit human approval required.
          </p>
          <button
            type="button"
            onClick={onResetDemo}
            disabled={resetting}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#CFCCC0] bg-white px-3 py-2 text-xs font-medium text-[#0B1829] transition-colors hover:border-[#0A6E67]/50 hover:bg-[#FBFAF7] disabled:opacity-60"
          >
            <RotateCcw
              className={`h-3.5 w-3.5 text-[#4B5A6C] ${resetting ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {resetting ? 'Resetting…' : 'Reset demo data'}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-[#0B1829]/45 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative flex w-64 flex-col bg-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-[#EFECE3] px-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0B1829] text-[#E6F3F0]">
                  <ScaleMark className="h-4 w-4" />
                </span>
                <span className="font-display text-sm font-bold text-[#0B1829]">
                  Deal Arbitar
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#4B5A6C] hover:bg-[#F7F6F1]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-[#E6F3F0] text-[#085852]'
                        : 'text-[#4B5A6C] hover:bg-[#F7F6F1]'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-[#EFECE3] p-4">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  onResetDemo();
                }}
                disabled={resetting}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#CFCCC0] bg-white px-3 py-2 text-xs font-medium text-[#0B1829]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset demo data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E5E3DA] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-1.5 text-[#4B5A6C] hover:bg-[#F7F6F1] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0B1829] text-[#E6F3F0] lg:hidden">
                <ScaleMark className="h-4 w-4" />
              </span>
              <button
                type="button"
                onClick={onBackToInbox}
                className="truncate whitespace-nowrap text-sm font-semibold text-[#0B1829] transition-colors hover:text-[#0A6E67]"
              >
                {activeTab === 'inbox'
                  ? 'Case Inbox'
                  : activeTab === 'evidence'
                    ? 'Evidence Vault'
                    : activeTab === 'tests'
                      ? 'Test Suite'
                      : 'Demo Guide'}
              </button>

              {activeTab === 'inbox' && selectedCaseId && (
                <>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-[#94A3B8]"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-sm font-semibold text-[#0A6E67]">
                    {selectedCaseId}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Runtime Status Popover */}
          {runtime && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setStatusOpen((v) => !v)}
                aria-expanded={statusOpen}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#E5E3DA] bg-[#FBFAF7] px-3 py-1.5 text-xs font-medium text-[#0B1829] transition-colors hover:border-[#CFCCC0]"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isLive ? 'bg-[#0A6E67]' : 'bg-[#C7831A]'
                  }`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">
                  {isLive
                    ? `Vertex AI · ${runtime.model}`
                    : runtime.projectConfigured
                      ? 'Vertex AI · Awaiting call'
                      : 'Local fallback mode'}
                </span>
                <span className="sm:hidden">
                  {isLive ? 'Live AI' : 'Fallback'}
                </span>
              </button>

              {statusOpen && (
                <div className="da-enter absolute right-0 mt-2 w-80 rounded-xl border border-[#E5E3DA] bg-white p-4 text-xs shadow-lg">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[#0B1829]">
                      {runtime.executionModeLabel}
                    </p>
                    <button
                      type="button"
                      onClick={() => setStatusOpen(false)}
                      aria-label="Close runtime info"
                      className="rounded p-0.5 text-[#667384] hover:bg-[#F7F6F1] hover:text-[#0B1829]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-[#4B5A6C]">
                    {runtime.executionModeReason}
                  </p>
                  <dl className="mt-3 space-y-1 border-t border-[#EFECE3] pt-2.5 text-[11px]">
                    <div className="flex justify-between">
                      <dt className="text-[#667384]">Default model</dt>
                      <dd className="font-mono text-[#0B1829]">{runtime.model}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#667384]">Location</dt>
                      <dd className="font-mono text-[#0B1829]">{runtime.location}</dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>
          )}
        </header>

        {/* Main Scrollable Viewport */}
        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
