import { CheckCircle2, ExternalLink, Loader2, Play, XCircle } from 'lucide-react';
import { TestCaseResult } from '../../shared/types.ts';
import { formatDateTime, formatPkr, VERDICT_META } from '../utils/format.ts';

interface TestSuiteViewProps {
  results: TestCaseResult[];
  total: number;
  passed: number;
  failed: number;
  executedAt: string | null;
  running: boolean;
  error: string | null;
  onRunAll: () => Promise<void>;
  onOpenCase: (caseId: string) => void;
}

export function TestSuiteView({
  results,
  total,
  passed,
  failed,
  executedAt,
  running,
  error,
  onRunAll,
  onOpenCase,
}: TestSuiteViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F1D2E]">
            Scenario test suite
          </h1>
          <p className="mt-1 text-sm text-[#526072]">
            Check 13 fictional scenarios against expected outcomes. Test runs leave the dispute queue unchanged.
          </p>
        </div>
        <button
          type="button"
          onClick={onRunAll}
          disabled={running}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#0D7A72] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0A625C] disabled:opacity-60"
        >
          {running ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" aria-hidden="true" />
          )}
          {running ? 'Running…' : 'Run all tests'}
        </button>
      </div>

      {/* Real-data Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-[#E4E4DE] bg-white p-4">
          <p className="text-xs font-medium text-[#526072]">Total</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#0F1D2E] tabular-nums">
            {total}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E4DE] bg-white p-4">
          <p className="text-xs font-medium text-[#526072]">Passed</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#0A625C] tabular-nums">
            {passed}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E4DE] bg-white p-4">
          <p className="text-xs font-medium text-[#526072]">Failed</p>
          <p
            className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
              failed > 0 ? 'text-[#A62C22]' : 'text-[#0F1D2E]'
            }`}
          >
            {failed}
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E4DE] bg-white p-4">
          <p className="text-xs font-medium text-[#526072]">Last run</p>
          <p className="mt-2 font-mono text-xs font-medium text-[#0F1D2E] tabular-nums">
            {executedAt ? formatDateTime(executedAt) : 'Not run yet'}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#EBC8C4] bg-[#FCF2F1] px-4 py-3 text-sm text-[#A62C22]"
        >
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-[#E4E4DE] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#EFEFEA] bg-[#FAFAF8] text-[#526072]">
                <th className="px-4 py-3 font-semibold">Test</th>
                <th className="px-4 py-3 font-semibold">Scenario</th>
                <th className="px-4 py-3 font-semibold">Expected</th>
                <th className="px-4 py-3 font-semibold">Actual</th>
                <th className="px-4 py-3 text-right font-semibold">PKR</th>
                <th className="px-4 py-3 font-semibold">Result</th>
                <th className="px-4 py-3 text-right font-semibold">Case</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EC]">
              {running && results.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-[#6B7785]">
                    Running automated scenarios…
                  </td>
                </tr>
              ) : results.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-[#6B7785]">
                    Click <strong>Run all tests</strong> to verify every rule scenario.
                  </td>
                </tr>
              ) : (
                results.map((row) => (
                  <tr key={row.testId} className="hover:bg-[#FAFAF8]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-[#0F1D2E]">
                      {row.testId}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0F1D2E]">{row.name}</p>
                      <p className="mt-0.5 text-[#526072]">{row.actualRuleCheckDetail}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="font-medium text-[#526072]">
                        {VERDICT_META[row.expectedVerdict].shortLabel}
                      </span>
                      <span className="block font-mono text-[11px] text-[#6B7785] tabular-nums">
                        {formatPkr(row.expectedDiscountPkr)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={`font-semibold ${VERDICT_META[row.actualVerdict].textClass}`}>
                        {VERDICT_META[row.actualVerdict].shortLabel}
                      </span>
                      <span className="block font-mono text-[11px] text-[#6B7785] tabular-nums">
                        {formatPkr(row.actualDiscountPkr)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-[#0F1D2E] tabular-nums">
                      {formatPkr(row.actualDiscountPkr)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {row.passed ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0A625C]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Pass
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#A62C22]">
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Fail
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenCase(row.caseId)}
                        className="inline-flex items-center gap-1 font-mono font-medium text-[#0A625C] hover:underline"
                      >
                        {row.caseId}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
