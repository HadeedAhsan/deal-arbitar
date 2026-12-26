import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FilePlus2,
  FileText,
  Info,
  Loader2,
  Receipt,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import {
  CaseDetailResponse,
  EvidenceRecord,
  ReviewActionType,
  RuleCheckResult,
} from '../../shared/types.ts';
import {
  formatDateTime,
  formatPkr,
  formatShortDate,
  STATUS_META,
  VERDICT_META,
} from '../utils/format.ts';
import { AddEvidenceModal } from './AddEvidenceModal.tsx';
import { VerdictIcon, VerdictLabel } from './VerdictBadge.tsx';

type DetailTab = 'evidence' | 'rules' | 'timeline' | 'revisions';

interface CaseDetailViewProps {
  detail: CaseDetailResponse | null;
  loading: boolean;
  investigating: boolean;
  addingEvidence: boolean;
  submittingReview: boolean;
  resettingWalkthrough: boolean;
  onBack: () => void;
  onInvestigate: (caseId: string) => Promise<void>;
  onAddEvidence: (
    caseId: string,
    payload: {
      type: EvidenceRecord['type'];
      label: string;
      source: string;
      submittedBy: EvidenceRecord['submittedBy'];
      purchaseDate: string | null;
      purchaseTime?: string;
      totalPkr?: number;
      merchantPosTotalPkr?: number;
      receiptNumber?: string;
      notes: string;
      reinvestigate: boolean;
    }
  ) => Promise<void>;
  onQuickAddSuggested: (caseId: string) => Promise<void>;
  onReview: (
    caseId: string,
    payload: { action: ReviewActionType; reviewerName: string; note: string }
  ) => Promise<void>;
  onResetWalkthrough: () => Promise<void>;
}

export function CaseDetailView({
  detail,
  loading,
  investigating,
  addingEvidence,
  submittingReview,
  resettingWalkthrough,
  onBack,
  onInvestigate,
  onAddEvidence,
  onQuickAddSuggested,
  onReview,
  onResetWalkthrough,
}: CaseDetailViewProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('evidence');
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [expandedRuleId, setExpandedRuleId] = useState<string | null>(null);
  const [expandedToolIdx, setExpandedToolIdx] = useState<number | null>(null);
  const [reviewerName, setReviewerName] = useState('Tariq Mehmood');
  const [reviewNote, setReviewNote] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [showModeInfo, setShowModeInfo] = useState(false);

  if (loading && !detail) {
    return (
      <div className="space-y-5">
        <div className="h-5 w-28 animate-pulse rounded bg-[#E5E3DA]" />
        <div className="h-32 animate-pulse rounded-xl bg-white" />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.25fr_0.75fr]">
          <div className="h-80 animate-pulse rounded-xl bg-white" />
          <div className="h-80 animate-pulse rounded-xl bg-white" />
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="da-panel p-12 text-center">
        <h2 className="font-['Plus_Jakarta_Sans'] text-lg font-semibold text-[#0B1829]">
          Case not found
        </h2>
        <p className="mt-1 text-sm text-[#4B5A6C]">
          Return to the inbox to choose another dispute case.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0A6E67] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085852]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to inbox
        </button>
      </div>
    );
  }

  const { dispute, offer, bill, historicalCases, beforeAfterComparison } = detail;
  const latestRec =
    dispute.recommendations[dispute.recommendations.length - 1] ?? null;
  const verdictMeta = latestRec ? VERDICT_META[latestRec.verdict] : null;
  const statusMeta = STATUS_META[dispute.status];
  const hasAddedNewEvidence = dispute.evidence.some((e) => !e.isInitial);
  const hasReview = dispute.reviews.length > 0;
  const isWalkthroughCase = Boolean(dispute.suggestedNewEvidence);

  const walkthroughSteps = [
    {
      num: 1,
      label: 'Initial evidence',
      done: true,
      current: !hasAddedNewEvidence && !beforeAfterComparison && !hasReview,
    },
    {
      num: 2,
      label: 'Add full receipt',
      done: hasAddedNewEvidence,
      current: !hasAddedNewEvidence,
    },
    {
      num: 3,
      label: 'Compare decision',
      done: Boolean(beforeAfterComparison),
      current: hasAddedNewEvidence && !hasReview,
    },
    {
      num: 4,
      label: 'Human review',
      done: hasReview,
      current: Boolean(beforeAfterComparison) && !hasReview,
    },
  ];

  async function handleReviewAction(action: ReviewActionType) {
    setReviewError(null);
    setReviewSuccess(null);

    if (!reviewerName.trim()) {
      setReviewError('Enter your name to record an explicit human decision.');
      return;
    }
    if ((action === 'request_evidence' || action === 'escalate') && !reviewNote.trim()) {
      setReviewError(
        action === 'request_evidence'
          ? 'Add a brief note listing what evidence is needed.'
          : 'Add a brief escalation reason for the manager.'
      );
      return;
    }

    try {
      await onReview(dispute.id, {
        action,
        reviewerName: reviewerName.trim(),
        note:
          reviewNote.trim() ||
          `Explicitly approved ${latestRec?.verdict ?? 'recommendation'} decision.`,
      });
      setReviewNote('');
      setReviewSuccess(
        action === 'approve'
          ? 'Decision approved and recorded in the audit log.'
          : action === 'request_evidence'
            ? 'Evidence request recorded in the audit log.'
            : 'Case escalated and recorded in the audit log.'
      );
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : 'Unable to record review decision.'
      );
    }
  }

  return (
    <div className="da-enter space-y-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5A6C] transition-colors hover:text-[#0B1829]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to inbox
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {isWalkthroughCase && (hasAddedNewEvidence || hasReview) && (
              <button
                type="button"
                onClick={onResetWalkthrough}
                disabled={resettingWalkthrough || addingEvidence || investigating}
                className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#CFCCC0] bg-white px-3 py-1.5 text-xs font-medium text-[#4B5A6C] transition-colors hover:bg-[#FBFAF7] hover:text-[#0B1829] disabled:opacity-60"
              >
                <RotateCcw
                  className={`h-3.5 w-3.5 ${resettingWalkthrough ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {resettingWalkthrough ? 'Resetting…' : 'Reset walkthrough'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowEvidenceModal(true)}
              disabled={addingEvidence || investigating}
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#CFCCC0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1829] transition-colors hover:border-[#0A6E67]/60 hover:bg-[#FBFAF7] disabled:opacity-60"
            >
              <FilePlus2 className="h-3.5 w-3.5 text-[#0A6E67]" aria-hidden="true" />
              Add evidence
            </button>

            <button
              type="button"
              onClick={() => onInvestigate(dispute.id)}
              disabled={investigating || addingEvidence}
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0A6E67] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#085852] disabled:opacity-60"
            >
              {investigating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {investigating ? 'Reinvestigating…' : 'Reinvestigate'}
            </button>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5A6C]">
            <span className="font-mono font-semibold text-[#0B1829]">
              {dispute.id}
            </span>
            <span aria-hidden="true">·</span>
            <span>{dispute.merchantName}</span>
            <span aria-hidden="true">·</span>
            <span>{dispute.city}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-medium ${statusMeta.textClass}`}>
              {statusMeta.label}
            </span>
          </div>
          <h1 className="mt-1 font-['Plus_Jakarta_Sans'] text-xl font-bold tracking-tight text-[#0B1829] sm:text-2xl">
            {dispute.title}
          </h1>
        </div>
      </div>

      {/* Concise Progress Tracker for Walkthrough Cases */}
      {isWalkthroughCase && (
        <section
          aria-label="Investigation progress tracker"
          className="rounded-xl border border-[#B4DAD3] bg-[#F1F8F6] px-4 py-3.5 sm:px-5"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs">
              {walkthroughSteps.map((step, idx) => (
                <li key={step.num} className="flex items-center gap-2">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold transition-all ${
                      step.done
                        ? 'bg-[#0A6E67] text-white'
                        : step.current
                          ? 'bg-white text-[#0A6E67] ring-2 ring-[#0A6E67]/30'
                          : 'border border-[#B4DAD3] bg-white text-[#667384]'
                    }`}
                  >
                    {step.done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : step.num}
                  </span>
                  <span
                    className={
                      step.done
                        ? 'font-semibold text-[#085852]'
                        : step.current
                          ? 'font-semibold text-[#0B1829]'
                          : 'text-[#4B5A6C]'
                    }
                  >
                    {step.label}
                  </span>
                  {idx < walkthroughSteps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`mx-1 hidden h-px w-6 sm:inline-block ${
                        step.done ? 'bg-[#0A6E67]' : 'bg-[#B4DAD3]'
                      }`}
                    />
                  )}
                </li>
              ))}
            </ol>

            {!hasAddedNewEvidence && dispute.suggestedNewEvidence && (
              <button
                type="button"
                disabled={addingEvidence || investigating}
                onClick={async () => {
                  await onQuickAddSuggested(dispute.id);
                  setActiveTab('rules');
                }}
                className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0A6E67] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#085852] disabled:opacity-60"
              >
                {addingEvidence ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {addingEvidence
                  ? 'Updating decision…'
                  : dispute.isDemoFlagship
                    ? 'Add Sunday Receipt'
                    : 'Add Tuesday Receipt'}
              </button>
            )}
          </div>
        </section>
      )}

      {/* Editorial Decision Anchor Card (High-contrast focal point) */}
      {latestRec && verdictMeta && (
        <section
          key={latestRec.id}
          aria-label="Recommendation summary"
          className="da-enter rounded-xl border border-[#172B45] bg-[#0B1829] p-5 text-white shadow-sm sm:p-6"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <VerdictLabel verdict={latestRec.verdict} inverted />
                <span className="font-mono text-xs text-[#A5B8CE]">
                  Revision #{latestRec.revision}
                </span>
                <span className="text-xs text-[#A5B8CE]">·</span>
                <span className="text-xs capitalize text-[#D6E2EE]">
                  {latestRec.confidenceLabel} confidence
                  {latestRec.uncertain ? ' (pending evidence)' : ''}
                </span>
              </div>

              <h2 className="font-['Plus_Jakarta_Sans'] text-lg font-bold leading-snug text-white sm:text-xl">
                {latestRec.headline}
              </h2>

              <p className="max-w-3xl text-sm leading-relaxed text-[#CBD5E1]">
                {latestRec.summary}
              </p>

              <p className="pt-0.5 text-xs text-[#A5B8CE]">
                <strong className="font-semibold text-white">Next action:</strong>{' '}
                {dispute.status === 'resolved'
                  ? 'Final human decision recorded in audit log.'
                  : verdictMeta.nextAction}
              </p>
            </div>

            <div className="shrink-0 rounded-lg border border-white/15 bg-white/5 px-5 py-4 lg:text-right">
              <p className="text-[11px] font-medium tracking-wide text-[#A5B8CE] uppercase">
                {latestRec.verdict === 'conditional'
                  ? 'Potential discount'
                  : 'Recommended'}
              </p>
              <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-white tabular-nums">
                {latestRec.verdict === 'conditional'
                  ? formatPkr(latestRec.potentialDiscountPkr)
                  : formatPkr(latestRec.recommendedDiscountPkr)}
              </p>
              <p className="mt-1 font-mono text-[11px] text-[#9DCAC4] tabular-nums">
                Eligible {formatPkr(latestRec.eligibleSubtotalPkr)} / Bill {formatPkr(latestRec.billTotalPkr)}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Visually Striking Before / After Comparison Card */}
      {beforeAfterComparison && (
        <section
          aria-label="Before and after decision comparison"
          className="da-enter rounded-xl border border-[#EED6AA] bg-[#FDF9F1] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-['Plus_Jakarta_Sans'] text-sm font-bold text-[#0B1829]">
                Decision updated after new evidence
              </h2>
              <p className="mt-0.5 text-xs text-[#4B5A6C]">
                Prior evidence preserved. Comparing Revision #{beforeAfterComparison.previous.revision} against Revision #{beforeAfterComparison.current.revision}.
              </p>
            </div>
            {beforeAfterComparison.verdictChanged && (
              <span className="rounded-md border border-[#EBC7C4] bg-[#FCF2F1] px-2.5 py-1 text-xs font-semibold text-[#9E2A22]">
                Reversed
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr] md:items-center">
            <div className="rounded-lg border border-[#E5E3DA] bg-white/85 p-4">
              <p className="font-mono text-[11px] text-[#667384]">
                BEFORE · REV #{beforeAfterComparison.previous.revision}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-sm font-semibold ${VERDICT_META[beforeAfterComparison.previous.verdict].textClass}`}
                >
                  <VerdictIcon verdict={beforeAfterComparison.previous.verdict} className="h-4 w-4" />
                  {VERDICT_META[beforeAfterComparison.previous.verdict].label}
                </span>
                <span className="font-mono text-lg font-bold text-[#0B1829] line-through decoration-[#9AA4B2] tabular-nums">
                  {beforeAfterComparison.previous.verdict === 'conditional'
                    ? formatPkr(beforeAfterComparison.previous.potentialDiscountPkr)
                    : formatPkr(beforeAfterComparison.previous.recommendedDiscountPkr)}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#4B5A6C]">
                {beforeAfterComparison.previous.headline}
              </p>
            </div>

            <div className="flex flex-col items-center justify-center gap-1">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EED6AA] bg-white text-[#965A0B] shadow-xs">
                <ArrowRight className="h-4 w-4 rotate-90 md:rotate-0" aria-hidden="true" />
              </span>
            </div>

            <div className="rounded-lg border border-[#0A6E67]/35 bg-white p-4 shadow-xs">
              <p className="font-mono text-[11px] font-semibold text-[#0A6E67]">
                AFTER · REV #{beforeAfterComparison.current.revision}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-sm font-bold ${VERDICT_META[beforeAfterComparison.current.verdict].textClass}`}
                >
                  <VerdictIcon verdict={beforeAfterComparison.current.verdict} className="h-4 w-4" />
                  {VERDICT_META[beforeAfterComparison.current.verdict].label}
                </span>
                <span className="font-mono text-lg font-bold text-[#0B1829] tabular-nums">
                  {beforeAfterComparison.current.verdict === 'conditional'
                    ? formatPkr(beforeAfterComparison.current.potentialDiscountPkr)
                    : formatPkr(beforeAfterComparison.current.recommendedDiscountPkr)}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#4B5A6C]">
                {beforeAfterComparison.current.headline}
              </p>
            </div>
          </div>

          {beforeAfterComparison.changedRuleChecks.length > 0 && (
            <div className="mt-3 space-y-2 rounded-lg border border-[#EED6AA] bg-white/80 p-3.5">
              {beforeAfterComparison.changedRuleChecks.map((change) => (
                <div
                  key={change.label}
                  className="flex flex-col gap-1 text-xs sm:flex-row sm:items-baseline sm:justify-between"
                >
                  <p className="text-[#0B1829]">
                    <span className="font-semibold">{change.label}:</span>{' '}
                    <span className="font-mono font-semibold text-[#9E2A22]">
                      {change.beforeStatus} → {change.afterStatus}
                    </span>{' '}
                    <span className="text-[#4B5A6C]">— {change.afterDetail}</span>
                  </p>
                  <span className="shrink-0 font-mono text-[11px] font-semibold text-[#085852]">
                    {change.citedRef}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.28fr_0.72fr] xl:items-start">
        {/* LEFT COLUMN */}
        <div className="min-w-0 space-y-5">
          {/* Customer Complaint & Merchant Response */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <article className="da-panel p-5">
              <p className="text-xs font-semibold text-[#4B5A6C]">
                Customer complaint
              </p>
              <p className="mt-0.5 text-xs text-[#667384]">{dispute.customerName}</p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#0B1829]">
                “{dispute.complaintText}”
              </p>
            </article>

            <article className="da-panel p-5">
              <p className="text-xs font-semibold text-[#4B5A6C]">
                Merchant response
              </p>
              <p className="mt-0.5 text-xs text-[#667384]">
                {dispute.merchantName} ({dispute.merchantId})
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#0B1829]">
                “{dispute.merchantResponseText}”
              </p>
            </article>
          </div>

          {/* Tabbed Evidence & Technical Inspector */}
          <section className="da-panel overflow-hidden">
            <div
              role="tablist"
              aria-label="Case detail sections"
              className="flex items-center gap-1 overflow-x-auto border-b border-[#EFECE3] bg-[#FBFAF7] px-3 pt-2"
            >
              {(
                [
                  { id: 'evidence', label: `Evidence (${dispute.evidence.length})` },
                  {
                    id: 'rules',
                    label: `Rule checks (${latestRec?.ruleChecks.length ?? 0})`,
                  },
                  {
                    id: 'timeline',
                    label: `Timeline (${latestRec?.toolCalls.length ?? 0})`,
                  },
                  {
                    id: 'revisions',
                    label: `Revisions (${dispute.recommendations.length})`,
                  },
                ] as Array<{ id: DetailTab; label: string }>
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative shrink-0 whitespace-nowrap rounded-t-lg px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-white text-[#0B1829]'
                        : 'text-[#4B5A6C] hover:text-[#0B1829]'
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <span
                        className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0A6E67]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-5">
              {/* TAB: EVIDENCE */}
              {activeTab === 'evidence' && (
                <div className="da-enter space-y-5">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-[#E5E3DA] bg-[#FBFAF7] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1829]">
                          <FileText className="h-3.5 w-3.5 text-[#0A6E67]" aria-hidden="true" />
                          Offer terms
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#085852]">
                          {offer?.id ?? dispute.offerId}
                        </span>
                      </div>
                      {offer ? (
                        <div className="mt-2.5 space-y-2 text-xs">
                          <p className="font-medium text-[#0B1829]">{offer.title}</p>
                          <dl className="grid grid-cols-2 gap-2 border-t border-[#E8E6DC] pt-2.5">
                            <div>
                              <dt className="text-[#667384]">Discount</dt>
                              <dd className="font-mono font-semibold text-[#0B1829] tabular-nums">
                                {offer.discountPercent}%
                                {offer.maxDiscountPkr
                                  ? ` (cap ${formatPkr(offer.maxDiscountPkr)})`
                                  : ''}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[#667384]">Min spend</dt>
                              <dd className="font-mono font-semibold text-[#0B1829] tabular-nums">
                                {formatPkr(offer.minSpendPkr)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[#667384]">Dates</dt>
                              <dd className="font-mono text-[#0B1829]">
                                {offer.validFrom} → {offer.validTo}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[#667384]">Valid days</dt>
                              <dd className="text-[#0B1829]">
                                {offer.validDays.join(', ')}
                              </dd>
                            </div>
                          </dl>
                          <p className="text-[11px] text-[#4B5A6C]">
                            Excludes: {offer.excludedCategories.join(', ') || 'None'}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-[#9E2A22]">
                          Offer record {dispute.offerId} not found.
                        </p>
                      )}
                    </div>

                    <div className="rounded-lg border border-[#E5E3DA] bg-[#FBFAF7] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1829]">
                          <Receipt className="h-3.5 w-3.5 text-[#0A6E67]" aria-hidden="true" />
                          Linked bill
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#085852]">
                          {bill?.id ?? dispute.billId ?? 'MISSING'}
                        </span>
                      </div>
                      {bill ? (
                        <div className="mt-2.5 space-y-2 text-xs">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-medium text-[#0B1829]">
                              #{bill.receiptNumber}
                            </span>
                            <span className="font-mono font-bold text-[#0B1829] tabular-nums">
                              {formatPkr(bill.totalPkr)}
                            </span>
                          </div>
                          <p className="text-[#4B5A6C]">
                            Date:{' '}
                            <strong
                              className={
                                bill.purchaseDate
                                  ? 'font-mono text-[#0B1829]'
                                  : 'font-semibold text-[#9E2A22]'
                              }
                            >
                              {bill.purchaseDate ?? 'Missing on initial snippet'}
                            </strong>
                          </p>
                          <ul className="divide-y divide-[#E8E6DC] border-t border-[#E8E6DC] pt-1">
                            {bill.items.map((item, i) => {
                              const excluded =
                                offer?.excludedCategories.includes(item.category) ||
                                offer?.excludedItems.includes(item.name);
                              return (
                                <li
                                  key={`${item.name}-${i}`}
                                  className="flex items-center justify-between gap-2 py-1"
                                >
                                  <span className="truncate text-[#0B1829]">
                                    {item.quantity}× {item.name}
                                    {excluded && (
                                      <span className="ml-1 font-medium text-[#9E2A22]">
                                        (excluded)
                                      </span>
                                    )}
                                  </span>
                                  <span className="shrink-0 font-mono text-[#4B5A6C] tabular-nums">
                                    {formatPkr(item.lineTotalPkr)}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ) : (
                        <p className="mt-2.5 text-xs text-[#4B5A6C]">
                          Bill {dispute.billId ?? ''} is missing. Use <strong>Add evidence</strong> to attach it.
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-[#0B1829]">
                        Preserved evidence log
                      </h3>
                      <span className="text-[11px] text-[#667384]">
                        Append-only history
                      </span>
                    </div>
                    <ul className="divide-y divide-[#EFECE3] rounded-lg border border-[#E5E3DA]">
                      {dispute.evidence.map((ev) => (
                        <li
                          key={ev.id}
                          className="flex flex-col gap-1 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-semibold text-[#0B1829]">
                                {ev.id}
                              </span>
                              <span
                                className={
                                  ev.isInitial
                                    ? 'text-[#667384]'
                                    : 'font-semibold text-[#085852]'
                                }
                              >
                                {ev.isInitial ? 'Initial' : 'Added'}
                              </span>
                              <span className="font-medium text-[#0B1829]">
                                {ev.label}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[#4B5A6C]">
                              {ev.source}
                              {ev.data.purchaseDate && (
                                <>
                                  {' · '}
                                  <span className="font-mono font-semibold text-[#0B1829]">
                                    {ev.data.purchaseDate}
                                  </span>
                                </>
                              )}
                              {typeof ev.data.totalPkr === 'number' && (
                                <>
                                  {' · '}
                                  <span className="font-mono tabular-nums">
                                    {formatPkr(ev.data.totalPkr)}
                                  </span>
                                </>
                              )}
                              {typeof ev.data.merchantPosTotalPkr === 'number' && (
                                <>
                                  {' · '}
                                  <span className="font-mono font-semibold text-[#9E2A22] tabular-nums">
                                    POS {formatPkr(ev.data.merchantPosTotalPkr)}
                                  </span>
                                </>
                              )}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-[#667384] tabular-nums">
                            {formatDateTime(ev.submittedAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* TAB: RULE CHECKS */}
              {activeTab === 'rules' && (
                <div className="da-enter divide-y divide-[#EFECE3]">
                  {(latestRec?.ruleChecks ?? []).map((check) => {
                    const isOpen = expandedRuleId === check.id;
                    return (
                      <div key={check.id}>
                        <button
                          type="button"
                          onClick={() => setExpandedRuleId(isOpen ? null : check.id)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-left transition-colors hover:bg-[#FBFAF7]"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <RuleStatusPill status={check.status} />
                            <span className="truncate text-sm font-medium text-[#0B1829]">
                              {check.label}
                            </span>
                          </div>
                          <span className="flex shrink-0 items-center gap-2 text-xs text-[#667384]">
                            <span className="hidden font-mono text-[11px] text-[#085852] sm:inline">
                              {isOpen ? 'Hide citation' : 'Citation'}
                            </span>
                            <ChevronDown
                              className={`h-4 w-4 transition-transform duration-150 ${
                                isOpen ? 'rotate-180 text-[#0A6E67]' : ''
                              }`}
                            />
                          </span>
                        </button>
                        {isOpen && (
                          <div className="da-enter mb-3 ml-2 rounded-lg border border-[#E5E3DA] bg-[#FBFAF7] px-4 py-3 text-xs">
                            <p className="leading-relaxed text-[#0B1829]">
                              {check.detail}
                            </p>
                            <p className="mt-1.5 font-mono text-[11px] font-medium text-[#085852]">
                              Cited: {check.citedRef}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB: TIMELINE */}
              {activeTab === 'timeline' && (
                <ol className="da-enter space-y-2.5">
                  {(latestRec?.toolCalls ?? []).map((call, idx) => {
                    const open = expandedToolIdx === idx;
                    return (
                      <li
                        key={`${call.step}-${call.toolName}`}
                        className="overflow-hidden rounded-lg border border-[#E5E3DA] bg-[#FBFAF7] transition-colors hover:border-[#CFCCC0]"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedToolIdx(open ? null : idx)}
                          aria-expanded={open}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white font-mono text-[11px] font-semibold text-[#0B1829] ring-1 ring-[#E5E3DA]">
                                {call.step}
                              </span>
                              <span className="font-mono font-semibold text-[#0B1829]">
                                {call.toolName}
                              </span>
                              <span className="text-[11px] text-[#667384]">
                                {call.invokedBy === 'gemini' ? 'Vertex AI Gemini' : 'Deterministic tool'} · {call.durationMs}ms
                              </span>
                            </div>
                            <p className="mt-1 truncate pl-7 text-xs text-[#4B5A6C]">
                              {call.resultSummary}
                            </p>
                          </div>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-[#667384] transition-transform duration-150 ${
                              open ? 'rotate-180 text-[#0A6E67]' : ''
                            }`}
                          />
                        </button>
                        {open && (
                          <div className="da-enter border-t border-[#E5E3DA] bg-white px-4 py-3 text-xs">
                            <p className="font-semibold text-[#0B1829]">Arguments</p>
                            <pre className="mt-1 overflow-x-auto rounded-lg bg-[#F5F4EE] p-2.5 font-mono text-[11px] text-[#0B1829]">
                              {JSON.stringify(call.arguments, null, 2)}
                            </pre>
                            {call.citedIds.length > 0 && (
                              <p className="mt-2 font-mono text-[11px] font-medium text-[#085852]">
                                Records: {call.citedIds.join(', ')}
                              </p>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}

              {/* TAB: REVISIONS */}
              {activeTab === 'revisions' && (
                <div className="da-enter space-y-5">
                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-[#0B1829]">
                      Recommendation revisions
                    </h3>
                    <ul className="divide-y divide-[#EFECE3] rounded-lg border border-[#E5E3DA]">
                      {[...dispute.recommendations].reverse().map((rec) => (
                        <li key={rec.id} className="space-y-1 px-4 py-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-[#0B1829]">
                              Rev #{rec.revision} · {rec.id}
                            </span>
                            <VerdictLabel verdict={rec.verdict} />
                          </div>
                          <p className="text-[#0B1829]">{rec.headline}</p>
                          <p className="text-[11px] text-[#667384]">
                            {formatDateTime(rec.generatedAt)} ·{' '}
                            {rec.executionMode === 'vertex_ai_live'
                              ? `Vertex AI (${rec.modelUsed})`
                              : 'Local deterministic fallback'}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-[#0B1829]">
                      Similar historical cases
                    </h3>
                    {historicalCases.length === 0 ? (
                      <p className="text-xs text-[#667384]">
                        No related historical cases found for this merchant or offer.
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#EFECE3] rounded-lg border border-[#E5E3DA]">
                        {historicalCases.map((hc) => (
                          <li key={hc.id} className="space-y-1 px-4 py-3 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-[#0B1829]">
                                {hc.id} · {hc.offerId}
                              </span>
                              <span
                                className={`font-semibold ${VERDICT_META[hc.verdict].textClass}`}
                              >
                                {VERDICT_META[hc.verdict].shortLabel} ({formatPkr(hc.discountAwardedPkr)})
                              </span>
                            </div>
                            <p className="text-[#4B5A6C]">{hc.summary}</p>
                            <p className="text-[11px] text-[#667384]">
                              {hc.keyRule} · {formatShortDate(hc.resolvedDate)}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Evidence Notes + Human Review Rail */}
        <div className="space-y-5 xl:sticky xl:top-[80px]">
          {latestRec && (
            <section className="da-panel p-5">
              <h2 className="font-['Plus_Jakarta_Sans'] text-sm font-semibold text-[#0B1829]">
                Decision details
              </h2>

              <div className="mt-3 space-y-3 text-xs">
                {latestRec.missingEvidence.length > 0 && (
                  <div className="rounded-lg border border-[#EED6AA] bg-[#FDF6E9] p-3 text-[#7D4B06]">
                    <p className="font-semibold">Missing evidence</p>
                    <p className="mt-0.5 leading-relaxed">
                      {latestRec.missingEvidence.join(' ')}
                    </p>
                  </div>
                )}

                {latestRec.conflictingEvidence.length > 0 && (
                  <div className="rounded-lg border border-[#EBC7C4] bg-[#FCF2F1] p-3 text-[#8D231A]">
                    <p className="font-semibold">Conflicting evidence</p>
                    <p className="mt-0.5 leading-relaxed">
                      {latestRec.conflictingEvidence.join(' ')}
                    </p>
                  </div>
                )}

                {latestRec.escalationReasons.length > 0 && (
                  <div className="rounded-lg border border-[#EED6AA] bg-[#FDF6E9] p-3 text-[#7D4B06]">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      Escalation required
                    </p>
                    <p className="mt-0.5 leading-relaxed">
                      {latestRec.escalationReasons.join(' ')}
                    </p>
                  </div>
                )}

                <p className="leading-relaxed text-[#4B5A6C]">
                  {latestRec.agentExplanation}
                </p>

                <div className="space-y-1.5 border-t border-[#EFECE3] pt-3">
                  <p className="text-[#4B5A6C]">
                    <span className="font-medium text-[#0B1829]">Cited IDs:</span>{' '}
                    <span className="font-mono text-[#085852]">
                      {latestRec.citedIds.join(', ')}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowModeInfo((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#667384] transition-colors hover:text-[#0B1829]"
                  >
                    <Info className="h-3 w-3" aria-hidden="true" />
                    {latestRec.executionMode === 'vertex_ai_live'
                      ? `Vertex AI Gemini (${latestRec.modelUsed ?? 'gemini-3.5-flash'})`
                      : 'Local deterministic demo fallback'}
                  </button>
                  {showModeInfo && (
                    <p className="rounded-lg bg-[#F5F4EE] p-2.5 text-[11px] leading-relaxed text-[#4B5A6C]">
                      {latestRec.executionModeReason}
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Human Review Controls */}
          <section className="da-panel p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-['Plus_Jakarta_Sans'] text-sm font-semibold text-[#0B1829]">
                <UserCheck className="h-4 w-4 text-[#0A6E67]" aria-hidden="true" />
                Human review
              </h2>
              <span className="text-[11px] text-[#667384]">Required</span>
            </div>
            <p className="mt-1 text-xs text-[#4B5A6C]">
              Explicit reviewer approval is required before recording a final decision.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="reviewer-name"
                  className="block text-xs font-medium text-[#0B1829]"
                >
                  Reviewer
                </label>
                <input
                  id="reviewer-name"
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#CFCCC0] bg-[#FBFAF7] px-3 py-2 text-sm text-[#0B1829] focus:border-[#0A6E67] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="review-note"
                  className="block text-xs font-medium text-[#0B1829]"
                >
                  Decision note
                </label>
                <textarea
                  id="review-note"
                  rows={2}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Rationale, missing document, or escalation reason…"
                  className="mt-1 w-full rounded-lg border border-[#CFCCC0] bg-[#FBFAF7] px-3 py-2 text-sm text-[#0B1829] placeholder:text-[#667384] focus:border-[#0A6E67] focus:bg-white focus:outline-none"
                />
              </div>

              {reviewError && (
                <p
                  role="alert"
                  className="da-enter rounded-lg border border-[#EBC7C4] bg-[#FCF2F1] px-3 py-2 text-xs font-medium text-[#9E2A22]"
                >
                  {reviewError}
                </p>
              )}

              {reviewSuccess && (
                <p
                  role="status"
                  className="da-enter flex items-center gap-1.5 rounded-lg border border-[#B4DAD3] bg-[#E6F3F0] px-3 py-2 text-xs font-medium text-[#085852]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {reviewSuccess}
                </p>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={submittingReview || !latestRec}
                  onClick={() => handleReviewAction('approve')}
                  className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#0A6E67] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#085852] disabled:opacity-60"
                >
                  {submittingReview && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Approve recommendation
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={submittingReview || !latestRec}
                    onClick={() => handleReviewAction('request_evidence')}
                    className="flex min-h-[38px] items-center justify-center rounded-lg border border-[#CFCCC0] bg-white px-3 py-1.5 text-xs font-medium text-[#0B1829] transition-colors hover:bg-[#FBFAF7] disabled:opacity-60"
                  >
                    Request evidence
                  </button>
                  <button
                    type="button"
                    disabled={submittingReview || !latestRec}
                    onClick={() => handleReviewAction('escalate')}
                    className="flex min-h-[38px] items-center justify-center rounded-lg border border-[#EED6AA] bg-[#FDF6E9] px-3 py-1.5 text-xs font-medium text-[#965A0B] transition-colors hover:bg-[#FAEFD6] disabled:opacity-60"
                  >
                    Escalate
                  </button>
                </div>
              </div>
            </div>

            {dispute.reviews.length > 0 && (
              <div className="mt-4 border-t border-[#EFECE3] pt-3">
                <p className="text-xs font-semibold text-[#0B1829]">
                  Audit log ({dispute.reviews.length})
                </p>
                <ul className="mt-2 space-y-2">
                  {[...dispute.reviews].reverse().map((rev) => (
                    <li
                      key={rev.id}
                      className="rounded-lg bg-[#F5F4EE] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold capitalize text-[#0B1829]">
                          {rev.action.replace('_', ' ')}
                        </span>
                        <span className="font-mono text-[11px] text-[#667384] tabular-nums">
                          {formatDateTime(rev.recordedAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[#4B5A6C]">
                        {rev.reviewerName} — {rev.note}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </div>

      {showEvidenceModal && (
        <AddEvidenceModal
          dispute={dispute}
          submitting={addingEvidence}
          onClose={() => setShowEvidenceModal(false)}
          onSubmit={async (payload) => {
            await onAddEvidence(dispute.id, payload);
            setShowEvidenceModal(false);
            setActiveTab('rules');
          }}
        />
      )}
    </div>
  );
}

function RuleStatusPill({ status }: { status: RuleCheckResult['status'] }) {
  switch (status) {
    case 'pass':
      return (
        <span className="inline-flex w-20 shrink-0 items-center justify-center gap-1 rounded-md border border-[#B4DAD3] bg-[#E6F3F0] px-2 py-0.5 text-[11px] font-semibold text-[#085852]">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          Pass
        </span>
      );
    case 'fail':
      return (
        <span className="inline-flex w-20 shrink-0 items-center justify-center gap-1 rounded-md border border-[#EBC7C4] bg-[#FCF2F1] px-2 py-0.5 text-[11px] font-semibold text-[#9E2A22]">
          <XCircle className="h-3 w-3" aria-hidden="true" />
          Fail
        </span>
      );
    case 'warning':
      return (
        <span className="inline-flex w-20 shrink-0 items-center justify-center gap-1 rounded-md border border-[#EED6AA] bg-[#FDF6E9] px-2 py-0.5 text-[11px] font-semibold text-[#965A0B]">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          Review
        </span>
      );
    default:
      return (
        <span className="inline-flex w-20 shrink-0 items-center justify-center gap-1 rounded-md border border-[#DCDAD0] bg-[#F5F4EE] px-2 py-0.5 text-[11px] font-semibold text-[#4B5A6C]">
          <Clock className="h-3 w-3" aria-hidden="true" />
          Unknown
        </span>
      );
  }
}
