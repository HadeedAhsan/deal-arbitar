import { ArrowRight, CheckCircle2, Cloud, ShieldCheck } from 'lucide-react';
import { RuntimeStatus } from '../../shared/types.ts';
import { formatPkr } from '../utils/format.ts';

interface GuideViewProps {
  runtime: RuntimeStatus | null;
  onLaunchDemoCase: () => void;
  onOpenTests: () => void;
}

export function GuideView({
  runtime,
  onLaunchDemoCase,
  onOpenTests,
}: GuideViewProps) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#E4E4DE] bg-white p-6">
        <p className="text-xs font-semibold text-[#0A625C]">
          BuildSprint 2026 · Category 3
        </p>
        <h1 className="mt-1 font-['Plus_Jakarta_Sans'] text-2xl font-bold tracking-tight text-[#0F1D2E]">
          Deal Arbitar — Fair offers. Clear decisions.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#526072]">
          An impartial dispute-resolution agent built on observable tool calls, deterministic PKR rule checks, immutable evidence history, and mandatory human approval.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onLaunchDemoCase}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0D7A72] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A625C]"
          >
            Open C101 walkthrough
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenTests}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D2D2C9] bg-white px-4 py-2 text-sm font-semibold text-[#0F1D2E] hover:bg-[#FAFAF8]"
          >
            Run Test Suite
          </button>
        </div>
      </div>

      <section className="rounded-xl border border-[#E4E4DE] bg-white p-6">
        <h2 className="font-['Plus_Jakarta_Sans'] text-base font-semibold text-[#0F1D2E]">
          2–3 minute walkthrough
        </h2>
        <ol className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            {
              step: '01',
              title: 'Review initial evidence (C101)',
              body: 'Bill B101 totals Rs 2,500 against O101’s Rs 2,000 minimum, but has no purchase date. Outcome is Conditional (Rs 750 potential).',
            },
            {
              step: '02',
              title: 'Add Sunday receipt',
              body: 'Click Add Sunday Receipt inside the C101 stepper. Full printed receipt SLK-88412 dated Sunday, 2026-12-20 enters the same evaluation pipeline.',
            },
            {
              step: '03',
              title: 'Compare decision',
              body: 'Prior evidence stays intact while Revision #2 reverses Conditional → Ineligible (Rs 0), highlighting the exact cited clause O101 §1.2.',
            },
            {
              step: '04',
              title: 'Human review & tests',
              body: 'Record Approve, Request evidence, or Escalate in the audit log, then open Test Suite to run all 13 repeatable scenarios.',
            },
          ].map((item) => (
            <li
              key={item.step}
              className="rounded-lg border border-[#EFEFEA] bg-[#FAFAF8] p-4"
            >
              <p className="font-mono text-xs font-semibold text-[#0A625C]">
                {item.step}. {item.title}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#526072]">
                {item.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-[#E4E4DE] bg-white p-6">
          <h2 className="flex items-center gap-2 font-['Plus_Jakarta_Sans'] text-base font-semibold text-[#0F1D2E]">
            <ShieldCheck className="h-4 w-4 text-[#0D7A72]" aria-hidden="true" />
            Observable agent tools
          </h2>
          <ul className="mt-4 space-y-2.5 text-xs text-[#526072]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D7A72]" aria-hidden="true" />
              <span><strong className="text-[#0F1D2E]">get_offer_terms</strong> retrieves valid dates, weekdays, minimums, exclusions, and caps.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D7A72]" aria-hidden="true" />
              <span><strong className="text-[#0F1D2E]">get_bill_record</strong> fetches itemized receipts and flags missing or conflicting totals.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D7A72]" aria-hidden="true" />
              <span><strong className="text-[#0F1D2E]">get_historical_cases</strong> retrieves linked merchant and offer precedents.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D7A72]" aria-hidden="true" />
              <span><strong className="text-[#0F1D2E]">evaluate_discount_eligibility</strong> deterministically computes PKR amounts and escalation thresholds ({formatPkr(runtime?.highValueEscalationThresholdPkr ?? 5000)}).</span>
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-[#E4E4DE] bg-white p-6">
          <h2 className="flex items-center gap-2 font-['Plus_Jakarta_Sans'] text-base font-semibold text-[#0F1D2E]">
            <Cloud className="h-4 w-4 text-[#0D7A72]" aria-hidden="true" />
            Runtime status
          </h2>
          {runtime && (
            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-4 border-b border-[#EFEFEA] pb-2">
                <dt className="text-[#6B7785]">Mode</dt>
                <dd className="font-semibold text-[#0F1D2E]">
                  {runtime.executionModeLabel}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-[#EFEFEA] pb-2">
                <dt className="text-[#6B7785]">Default model</dt>
                <dd className="font-mono text-[#0F1D2E]">{runtime.model}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-[#EFEFEA] pb-2">
                <dt className="text-[#6B7785]">Location</dt>
                <dd className="font-mono text-[#0F1D2E]">{runtime.location}</dd>
              </div>
              <p className="pt-1 text-[#526072]">{runtime.executionModeReason}</p>
            </dl>
          )}
        </section>
      </div>
    </div>
  );
}
