import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  FileSearch,
  FolderOpen,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CaseListItem } from '../../shared/types.ts';
import { formatPkr, STATUS_META } from '../utils/format.ts';
import { ArbitarIllustration } from './ArbitarIllustration.tsx';
import { VerdictLabel } from './VerdictBadge.tsx';

type SortKey = 'id' | 'merchantName' | 'status' | 'claimedDiscountPkr';
type SortDir = 'asc' | 'desc';

interface CaseInboxViewProps {
  cases: CaseListItem[];
  allCases: CaseListItem[];
  loading: boolean;
  statusFilter: string;
  searchQuery: string;
  onStatusChange: (status: string) => void;
  onSearchChange: (q: string) => void;
  onOpenCase: (caseId: string) => void;
}

const FILTER_CHIPS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending_review', label: 'Open' },
  { id: 'conditional', label: 'Conditional' },
  { id: 'needs_evidence', label: 'Needs evidence' },
  { id: 'escalated', label: 'Escalated' },
  { id: 'resolved', label: 'Resolved' },
];

export function CaseInboxView({
  cases,
  allCases,
  loading,
  statusFilter,
  searchQuery,
  onStatusChange,
  onSearchChange,
  onOpenCase,
}: CaseInboxViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const metrics = useMemo(() => {
    const open = allCases.filter((c) => c.status === 'pending_review').length;
    const needsEvidence = allCases.filter((c) => c.status === 'needs_evidence').length;
    const escalated = allCases.filter((c) => c.status === 'escalated').length;
    const resolved = allCases.filter((c) => c.status === 'resolved').length;
    return { open, needsEvidence, escalated, resolved };
  }, [allCases]);

  const sortedCases = useMemo(() => {
    const list = [...cases];
    list.sort((a, b) => {
      if (sortKey === 'id' && sortDir === 'asc') {
        if (a.isDemoFlagship && !b.isDemoFlagship) return -1;
        if (!a.isDemoFlagship && b.isDemoFlagship) return 1;
      }
      let cmp = 0;
      if (sortKey === 'claimedDiscountPkr') {
        cmp = a.claimedDiscountPkr - b.claimedDiscountPkr;
      } else {
        cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [cases, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'claimedDiscountPkr' ? 'desc' : 'asc');
    }
  }

  function renderSortIcon(key: SortKey) {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-[#9AA4B2]" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#0A6E67]" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#0A6E67]" aria-hidden="true" />
    );
  }

  const countForChip = (id: string) => {
    if (id === 'all') return allCases.length;
    return allCases.filter((c) => c.status === id).length;
  };

  return (
    <div className="da-enter space-y-5">
      {/* Compact Editorial Hero Banner */}
      <section
        aria-label="Deal Arbitar walkthrough overview"
        className="da-hero overflow-hidden rounded-2xl border border-[#243b50] shadow-[0_8px_24px_rgba(11,24,41,0.10)]"
      >
        <div className="relative grid grid-cols-1 items-center gap-6 px-6 py-7 sm:grid-cols-[1.35fr_0.8fr] sm:px-8 sm:py-8">
          <div className="relative min-w-0">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-[#A9E6D8] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#7DE1C8]" aria-hidden="true" />
              Deal Arbitar · Dispute workspace
            </p>
            <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-white sm:text-[36px] sm:leading-[1.12] [text-wrap:balance]">
              Clear decisions, grounded in evidence.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#D1DFE8] sm:text-[15px]">
              Bring receipts and offer terms together, see why a recommendation changed, and leave the final call to a reviewer.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenCase('C101')}
                className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg bg-[#9BE5D1] px-4 py-2 text-sm font-semibold text-[#0B1829] transition-colors hover:bg-[#B9F1E2]"
              >
                Walk through C101
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onStatusChange('all');
                  onSearchChange('');
                  const el = document.getElementById('case-inbox-table');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex min-h-[42px] items-center whitespace-nowrap rounded-lg border border-[#52677a] bg-white/5 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/15"
              >
                Browse {allCases.length} cases
              </button>
            </div>
          </div>

          {/* Bespoke SVG Illustration */}
          <div className="da-hero-art relative hidden flex-col items-center justify-center rounded-xl border border-[#A7CFC3] px-4 py-3 sm:flex">
            <ArbitarIllustration className="h-[140px] w-full max-w-[300px]" />
            <span className="mt-1 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#27534C] uppercase">Receipt · Terms · Review</span>
          </div>
        </div>

        {/* Unobtrusive How It Works 3-Step Strip */}
        <div className="flex flex-col gap-2 border-t border-[#EFECE3] bg-[#FBFAF7] px-5 py-2.5 text-xs text-[#4B5A6C] sm:flex-row sm:items-center sm:justify-between md:px-7">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-[#0B1829]">How it works</span>
            <span className="inline-flex items-center gap-1.5">
              <FileSearch className="h-3.5 w-3.5 text-[#0A6E67]" aria-hidden="true" />
              Retrieve evidence
            </span>
            <span aria-hidden="true" className="text-[#9AA4B2]">→</span>
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#0A6E67]" aria-hidden="true" />
              Evaluate rules
            </span>
            <span aria-hidden="true" className="text-[#9AA4B2]">→</span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0A6E67]" aria-hidden="true" />
              Human review
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenCase('C101')}
            className="self-start whitespace-nowrap font-semibold text-[#0A6E67] hover:underline sm:self-auto"
          >
            Review the C101 decision →
          </button>
        </div>
      </section>

      {/* Compact Real-Data Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <MetricCard
          label="Open"
          value={metrics.open}
          hint="Awaiting review"
          icon={FolderOpen}
          active={statusFilter === 'pending_review'}
          onClick={() =>
            onStatusChange(statusFilter === 'pending_review' ? 'all' : 'pending_review')
          }
        />
        <MetricCard
          label="Needs evidence"
          value={metrics.needsEvidence}
          hint="More proof needed"
          icon={FileSearch}
          active={statusFilter === 'needs_evidence'}
          onClick={() =>
            onStatusChange(statusFilter === 'needs_evidence' ? 'all' : 'needs_evidence')
          }
        />
        <MetricCard
          label="Escalated"
          value={metrics.escalated}
          hint="Needs senior review"
          icon={AlertTriangle}
          tone="amber"
          active={statusFilter === 'escalated'}
          onClick={() =>
            onStatusChange(statusFilter === 'escalated' ? 'all' : 'escalated')
          }
        />
        <MetricCard
          label="Resolved"
          value={metrics.resolved}
          hint="Decision recorded"
          icon={CheckCircle2}
          tone="teal"
          active={statusFilter === 'resolved'}
          onClick={() =>
            onStatusChange(statusFilter === 'resolved' ? 'all' : 'resolved')
          }
        />
      </div>

      {/* Case Table Card */}
      <section
        id="case-inbox-table"
        className="overflow-hidden rounded-xl border border-[#E5E3DA] bg-white shadow-[0_1px_2px_rgba(11,24,41,0.03)]"
      >
        <div className="border-b border-[#EFECE3] px-4 pt-4 sm:px-5">
          <h2 className="font-display text-lg font-bold tracking-tight text-[#0B1829]">Dispute queue</h2>
          <p className="mt-0.5 text-xs text-[#4B5A6C]">Filter cases by status or search for a merchant, issue, or case ID.</p>
        </div>
        <div className="flex flex-col gap-3 border-b border-[#EFECE3] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Filter cases by status"
          >
            {FILTER_CHIPS.map((chip) => {
              const active = statusFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onStatusChange(chip.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#0B1829] text-white'
                      : 'bg-[#F5F4EE] text-[#4B5A6C] hover:bg-[#EAE8E0] hover:text-[#0B1829]'
                  }`}
                >
                  {chip.label}
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-[#CBD5E1]' : 'text-[#667384]'
                    }`}
                  >
                    {countForChip(chip.id)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667384]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search ID, merchant, issue…"
              aria-label="Search disputes"
              className="w-full rounded-lg border border-[#DCDAD0] bg-[#FBFAF7] py-1.5 pl-9 pr-3 text-sm text-[#0B1829] placeholder:text-[#667384] transition-colors focus:border-[#0A6E67] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {loading && allCases.length === 0 ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-10 animate-pulse rounded-lg bg-[#F4F3EE]" />
            ))}
          </div>
        ) : sortedCases.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E3DA] bg-[#FBFAF7] text-[#667384]">
              <FileSearch className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-base font-semibold text-[#0B1829]">
              No matching cases
            </p>
            <p className="mt-1 text-sm text-[#4B5A6C]">
              Try clearing your search or resetting the status filter.
            </p>
            <button
              type="button"
              onClick={() => {
                onStatusChange('all');
                onSearchChange('');
              }}
              className="mt-4 rounded-lg border border-[#CFCCC0] bg-white px-4 py-2 text-xs font-semibold text-[#0B1829] hover:bg-[#FBFAF7]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Sortable Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#EFECE3] bg-[#FBFAF7] text-xs font-semibold text-[#4B5A6C]">
                    <th className="w-[108px] px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('id')}
                        className="inline-flex items-center gap-1 hover:text-[#0B1829]"
                      >
                        Case ID {renderSortIcon('id')}
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('merchantName')}
                        className="inline-flex items-center gap-1 hover:text-[#0B1829]"
                      >
                        Merchant {renderSortIcon('merchantName')}
                      </button>
                    </th>
                    <th className="px-4 py-3">Issue</th>
                    <th className="w-[155px] px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSort('status')}
                        className="inline-flex items-center gap-1 hover:text-[#0B1829]"
                      >
                        Status {renderSortIcon('status')}
                      </button>
                    </th>
                    <th className="w-[128px] px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('claimedDiscountPkr')}
                        className="inline-flex items-center justify-end gap-1 hover:text-[#0B1829]"
                      >
                        Amount {renderSortIcon('claimedDiscountPkr')}
                      </button>
                    </th>
                    <th className="w-[152px] px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EFE9]">
                  {sortedCases.map((item) => {
                    const isFlagship = Boolean(item.isDemoFlagship);
                    const statusMeta = STATUS_META[item.status];
                    return (
                      <tr
                        key={item.id}
                        tabIndex={0}
                        onClick={() => onOpenCase(item.id)}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onOpenCase(item.id);
                          }
                        }}
                        className={`cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A6E67] ${
                          isFlagship
                            ? 'bg-[#F1F8F6] hover:bg-[#E6F3F0]'
                            : 'bg-white hover:bg-[#FBFAF7]'
                        }`}
                      >
                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                          <span className="font-mono text-xs font-semibold text-[#0B1829] tabular-nums">
                            {item.id}
                          </span>
                          {item.hasReversal && (
                            <span className="block text-[11px] font-semibold text-[#9E2A22]">
                              Reversed
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3 align-middle">
                          <p className="font-medium text-[#0B1829]">
                            {item.merchantName}
                          </p>
                          <p className="text-xs text-[#667384]">
                            {item.customerName} · {item.city}
                          </p>
                        </td>

                        <td className="px-4 py-3 align-middle">
                          <p className="text-sm text-[#0B1829]">{item.category}</p>
                          <p className="text-xs text-[#667384]">
                            {item.offerId} · {item.billId ?? 'No bill'}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 align-middle">
                          <div className="flex flex-col items-start gap-1">
                            <VerdictLabel verdict={item.latestVerdict} />
                            <span className={`text-[11px] font-medium ${statusMeta.textClass}`}>
                              {statusMeta.label}
                            </span>
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right align-middle font-mono text-sm font-semibold text-[#0B1829] tabular-nums">
                          {formatPkr(item.claimedDiscountPkr)}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right align-middle">
                          {isFlagship ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenCase(item.id);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0A6E67] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#085852]"
                            >
                              Open walkthrough
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenCase(item.id);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#085852] transition-colors hover:bg-[#E6F3F0]"
                            >
                              Review case
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Rows */}
            <div className="divide-y divide-[#F1EFE9] md:hidden">
              {sortedCases.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenCase(item.id)}
                  className={`block w-full p-4 text-left transition-colors ${
                    item.isDemoFlagship ? 'bg-[#F1F8F6]' : 'bg-white'
                  } hover:bg-[#FBFAF7]`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#0B1829]">
                      {item.id} · {item.offerId}
                    </span>
                    <span className="font-mono text-sm font-semibold text-[#0B1829] tabular-nums">
                      {formatPkr(item.claimedDiscountPkr)}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-[#0B1829]">
                    {item.merchantName}
                  </p>
                  <p className="text-xs text-[#667384]">
                    {item.category} · {item.customerName}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <VerdictLabel verdict={item.latestVerdict} />
                    {item.isDemoFlagship ? (
                      <span className="text-xs font-semibold text-[#085852]">
                        Try walkthrough →
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-[#4B5A6C]">
                        Open →
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  active,
  tone = 'default',
  onClick,
}: {
  label: string;
  value: number;
  hint: string;
  icon: typeof FolderOpen;
  active: boolean;
  tone?: 'default' | 'amber' | 'teal';
  onClick: () => void;
}) {
  const valueColor =
    tone === 'amber'
      ? 'text-[#965A0B]'
      : tone === 'teal'
        ? 'text-[#085852]'
        : 'text-[#0B1829]';
  const iconWrap =
    tone === 'amber'
      ? 'bg-[#FDF6E9] text-[#965A0B]'
      : tone === 'teal'
        ? 'bg-[#E6F3F0] text-[#0A6E67]'
        : 'bg-[#F5F4EE] text-[#4B5A6C]';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`da-metric group flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
        active
          ? 'border-[#0A6E67] bg-[#E6F3F0] shadow-xs'
          : 'border-[#E5E3DA] bg-white hover:border-[#CFCCC0] hover:shadow-[0_2px_6px_rgba(11,24,41,0.04)]'
      }`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <p className="text-xs font-medium text-[#4B5A6C]">{label}</p>
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-md ${
            active ? 'bg-white/80 text-[#0A6E67]' : iconWrap
          }`}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-2">
        <p className={`font-mono text-2xl font-bold tabular-nums ${valueColor}`}>
          {value}
        </p>
        <p className="mt-0.5 text-[11px] text-[#667384]">{hint}</p>
      </div>
    </button>
  );
}
