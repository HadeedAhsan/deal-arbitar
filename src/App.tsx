import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BillRecord,
  CaseDetailResponse,
  CaseListItem,
  EvidenceRecord,
  HistoricalCaseRecord,
  OfferRecord,
  ReviewActionType,
  RuntimeStatus,
  TestCaseResult,
} from '../shared/types.ts';
import {
  addCaseEvidence,
  fetchCaseDetail,
  fetchCases,
  fetchEvidenceVault,
  investigateCase,
  resetDemoData,
  resetCaseData,
  runAutomatedTests,
  submitHumanReview,
} from './api.ts';
import { ActiveTab, AppShell } from './components/AppShell.tsx';
import { CaseInboxView } from './components/CaseInboxView.tsx';

const CaseDetailView = lazy(() => import('./components/CaseDetailView.tsx').then(m => ({ default: m.CaseDetailView })));
const EvidenceVaultView = lazy(() => import('./components/EvidenceVaultView.tsx').then(m => ({ default: m.EvidenceVaultView })));
const GuideView = lazy(() => import('./components/GuideView.tsx').then(m => ({ default: m.GuideView })));
const TestSuiteView = lazy(() => import('./components/TestSuiteView.tsx').then(m => ({ default: m.TestSuiteView })));

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('inbox');

  // Navigation: null = Inbox table view, string = dedicated Case Detail workspace
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);

  // Cases & runtime state
  const [allCases, setAllCases] = useState<CaseListItem[]>([]);
  const [casesLoading, setCasesLoading] = useState(true);
  const [runtime, setRuntime] = useState<RuntimeStatus | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [caseDetail, setCaseDetail] = useState<CaseDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const detailRequest = useRef(0);
  const selectedCaseRef = useRef<string | null>(null);

  // Action states
  const [investigating, setInvestigating] = useState(false);
  const [addingEvidence, setAddingEvidence] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resettingWalkthrough, setResettingWalkthrough] = useState(false);

  // Test suite state
  const [testResults, setTestResults] = useState<TestCaseResult[]>([]);
  const [testSummary, setTestSummary] = useState<{
    total: number;
    passed: number;
    failed: number;
    executedAt: string | null;
  }>({ total: 0, passed: 0, failed: 0, executedAt: null });
  const [testsRunning, setTestsRunning] = useState(false);
  const [testsError, setTestsError] = useState<string | null>(null);

  // Evidence vault state
  const [vault, setVault] = useState<{
    offers: OfferRecord[];
    bills: BillRecord[];
    historicalCases: HistoricalCaseRecord[];
  }>({ offers: [], bills: [], historicalCases: [] });
  const [vaultLoading, setVaultLoading] = useState(false);

  // Feedback
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 4000);
  }, []);

  const loadAllCases = useCallback(async () => {
    setCasesLoading(true);
    setErrorBanner(null);
    try {
      const data = await fetchCases();
      setAllCases(data.cases);
      setRuntime(data.runtime);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to load dispute cases.'
      );
    } finally {
      setCasesLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (caseId: string) => {
    const request = ++detailRequest.current;
    setDetailLoading(true);
    setErrorBanner(null);
    try {
      const data = await fetchCaseDetail(caseId);
      if (request === detailRequest.current) setCaseDetail(data);
    } catch (err) {
      if (request === detailRequest.current) {
        setErrorBanner(err instanceof Error ? err.message : `Unable to load case ${caseId}.`);
      }
    } finally {
      if (request === detailRequest.current) setDetailLoading(false);
    }
  }, []);

  const loadTests = useCallback(async () => {
    setTestsRunning(true);
    setTestsError(null);
    try {
      const data = await runAutomatedTests();
      setTestResults(data.results);
      setTestSummary({
        total: data.total,
        passed: data.passed,
        failed: data.failed,
        executedAt: data.executedAt,
      });
    } catch (err) {
      setTestsError(
        err instanceof Error ? err.message : 'Failed to run automated tests.'
      );
    } finally {
      setTestsRunning(false);
    }
  }, []);

  const loadVault = useCallback(async () => {
    setVaultLoading(true);
    try {
      const data = await fetchEvidenceVault();
      setVault(data);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to load evidence vault.'
      );
    } finally {
      setVaultLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllCases();
  }, [loadAllCases]);

  useEffect(() => {
    if (selectedCaseId) {
      loadDetail(selectedCaseId);
    } else {
      ++detailRequest.current;
      setCaseDetail(null);
      setDetailLoading(false);
    }
  }, [selectedCaseId, loadDetail]);

  useEffect(() => {
    if (activeTab === 'tests' && testResults.length === 0) {
      loadTests();
    }
    if (activeTab === 'evidence' && vault.offers.length === 0) {
      loadVault();
    }
  }, [
    activeTab,
    testResults.length,
    loadTests,
    vault.offers.length,
    loadVault,
  ]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCases.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return `${c.id} ${c.title} ${c.customerName} ${c.merchantName} ${c.city} ${c.offerId} ${c.billId ?? ''} ${c.category}`
        .toLowerCase()
        .includes(q);
    });
  }, [allCases, statusFilter, searchQuery]);

  function openCase(caseId: string) {
    selectedCaseRef.current = caseId;
    ++detailRequest.current;
    setCaseDetail(null);
    setDetailLoading(true);
    setSelectedCaseId(caseId);
    setActiveTab('inbox');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function backToInbox() {
    selectedCaseRef.current = null;
    ++detailRequest.current;
    setCaseDetail(null);
    setDetailLoading(false);
    setSelectedCaseId(null);
    setActiveTab('inbox');
  }

  async function handleInvestigate(caseId: string) {
    setInvestigating(true);
    setErrorBanner(null);
    try {
      const res = await investigateCase(caseId);
      if (selectedCaseRef.current === caseId) setCaseDetail(res.detail);
      setRuntime(res.runtime);
      await loadAllCases();
      showToast(
        `Revision #${res.recommendation.revision} completed — ${res.recommendation.verdict}.`
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Investigation failed.'
      );
    } finally {
      setInvestigating(false);
    }
  }

  async function handleAddEvidence(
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
  ) {
    setAddingEvidence(true);
    setErrorBanner(null);
    try {
      const res = await addCaseEvidence(caseId, payload);
      if (selectedCaseRef.current === caseId) setCaseDetail(res.detail);
      setRuntime(res.runtime);
      await loadAllCases();
      showToast(
        res.recommendation
          ? `Receipt added — decision updated to ${res.recommendation.verdict}.`
          : `Evidence ${res.evidence.id} added to ${caseId}.`
      );
    } finally {
      setAddingEvidence(false);
    }
  }

  async function handleQuickAddSuggested(caseId: string) {
    const suggested = caseDetail?.dispute.suggestedNewEvidence;
    if (!suggested) return;
    await handleAddEvidence(caseId, {
      ...suggested.payload,
      purchaseTime: suggested.payload.purchaseTime ?? undefined,
      reinvestigate: true,
    });
  }

  async function handleReview(
    caseId: string,
    payload: { action: ReviewActionType; reviewerName: string; note: string }
  ) {
    setSubmittingReview(true);
    setErrorBanner(null);
    try {
      const res = await submitHumanReview(caseId, payload);
      if (selectedCaseRef.current === caseId) setCaseDetail(res.detail);
      await loadAllCases();
      showToast(`Human review saved (${res.review.action.replace('_', ' ')}).`);
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleResetDemo() {
    setResetting(true);
    setErrorBanner(null);
    try {
      const res = await resetDemoData();
      setAllCases(res.cases);
      setRuntime(res.runtime);
      setStatusFilter('all');
      setSearchQuery('');
      selectedCaseRef.current = null;
      setSelectedCaseId(null);
      setActiveTab('inbox');
      showToast('Demo data reset to initial state.');
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to reset demo data.'
      );
    } finally {
      setResetting(false);
    }
  }

  async function handleResetWalkthrough() {
    if (!selectedCaseId) return;
    const caseId = selectedCaseId;
    setResettingWalkthrough(true);
    setErrorBanner(null);
    try {
      const res = await resetCaseData(caseId);
      setAllCases(res.cases);
      setRuntime(res.runtime);
      if (selectedCaseRef.current === caseId) setCaseDetail(res.detail);
      showToast(`Walkthrough for ${caseId} reset to initial evidence.`);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to reset walkthrough.'
      );
    } finally {
      setResettingWalkthrough(false);
    }
  }

  return (
    <AppShell
      activeTab={activeTab}
      selectedCaseId={activeTab === 'inbox' ? selectedCaseId : null}
      caseCount={allCases.length}
      runtime={runtime}
      resetting={resetting}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        if (tab !== 'inbox') {
          selectedCaseRef.current = null;
          setSelectedCaseId(null);
        }
      }}
      onBackToInbox={backToInbox}
      onResetDemo={handleResetDemo}
    >
      {errorBanner && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between gap-4 rounded-xl border border-[#EBC8C4] bg-[#FCF2F1] px-4 py-3 text-sm text-[#A62C22]"
        >
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 max-w-sm rounded-xl border border-[#0D7A72] bg-[#0F1D2E] px-4 py-3 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      {activeTab === 'inbox' && !selectedCaseId && (
        <CaseInboxView
          cases={filteredCases}
          allCases={allCases}
          loading={casesLoading}
          statusFilter={statusFilter}
          searchQuery={searchQuery}
          onStatusChange={setStatusFilter}
          onSearchChange={setSearchQuery}
          onOpenCase={openCase}
        />
      )}

      <Suspense fallback={<p role="status" className="da-panel p-5 text-sm text-[#4B5A6C]">Loading workspace…</p>}>
      {activeTab === 'inbox' && selectedCaseId && (
        <CaseDetailView
          detail={caseDetail}
          loading={detailLoading}
          investigating={investigating}
          addingEvidence={addingEvidence}
          submittingReview={submittingReview}
          resettingWalkthrough={resettingWalkthrough}
          onBack={backToInbox}
          onInvestigate={handleInvestigate}
          onAddEvidence={handleAddEvidence}
          onQuickAddSuggested={handleQuickAddSuggested}
          onReview={handleReview}
          onResetWalkthrough={handleResetWalkthrough}
        />
      )}

      {activeTab === 'evidence' && (
        <EvidenceVaultView
          offers={vault.offers}
          bills={vault.bills}
          historicalCases={vault.historicalCases}
          loading={vaultLoading}
        />
      )}

      {activeTab === 'tests' && (
        <TestSuiteView
          results={testResults}
          total={testSummary.total}
          passed={testSummary.passed}
          failed={testSummary.failed}
          executedAt={testSummary.executedAt}
          running={testsRunning}
          error={testsError}
          onRunAll={loadTests}
          onOpenCase={openCase}
        />
      )}

      {activeTab === 'guide' && (
        <GuideView
          runtime={runtime}
          onLaunchDemoCase={() => openCase('C101')}
          onOpenTests={() => setActiveTab('tests')}
        />
      )}
      </Suspense>
    </AppShell>
  );
}
