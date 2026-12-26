import {
  BillRecord,
  CaseDetailResponse,
  CaseListItem,
  EvidenceRecord,
  HistoricalCaseRecord,
  HumanReviewRecord,
  OfferRecord,
  Recommendation,
  ReviewActionType,
  RuntimeStatus,
  TestCaseResult,
} from '../shared/types.ts';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : `Request failed (${res.status}).`
    );
  }
  return data as T;
}

export async function fetchCases(params?: {
  status?: string;
  search?: string;
}): Promise<{ cases: CaseListItem[]; runtime: RuntimeStatus }> {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== 'all') qs.set('status', params.status);
  if (params?.search?.trim()) qs.set('search', params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return requestJson(`/api/cases${suffix}`);
}

export async function fetchCaseDetail(caseId: string): Promise<CaseDetailResponse> {
  return requestJson(`/api/cases/${encodeURIComponent(caseId)}`);
}

export async function investigateCase(
  caseId: string
): Promise<{ recommendation: Recommendation; detail: CaseDetailResponse; runtime: RuntimeStatus }> {
  return requestJson(`/api/cases/${encodeURIComponent(caseId)}/investigate`, {
    method: 'POST',
  });
}

export async function addCaseEvidence(
  caseId: string,
  payload: {
    type: EvidenceRecord['type'];
    label: string;
    source: string;
    submittedBy: EvidenceRecord['submittedBy'];
    purchaseDate?: string | null;
    purchaseTime?: string | null;
    totalPkr?: number;
    merchantPosTotalPkr?: number;
    merchantName?: string;
    receiptNumber?: string;
    notes?: string;
    excludedOverridePkr?: number;
    reinvestigate?: boolean;
  }
): Promise<{
  evidence: EvidenceRecord;
  recommendation: Recommendation | null;
  detail: CaseDetailResponse;
  runtime: RuntimeStatus;
}> {
  return requestJson(`/api/cases/${encodeURIComponent(caseId)}/evidence`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitHumanReview(
  caseId: string,
  payload: { action: ReviewActionType; reviewerName: string; note: string }
): Promise<{ review: HumanReviewRecord; detail: CaseDetailResponse }> {
  return requestJson(`/api/cases/${encodeURIComponent(caseId)}/review`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchEvidenceVault(): Promise<{
  offers: OfferRecord[];
  bills: BillRecord[];
  historicalCases: HistoricalCaseRecord[];
}> {
  return requestJson('/api/evidence-vault');
}

export async function runAutomatedTests(): Promise<{
  results: TestCaseResult[];
  total: number;
  passed: number;
  failed: number;
  executedAt: string;
}> {
  return requestJson('/api/tests/run', { method: 'POST' });
}

export async function resetDemoData(): Promise<{
  ok: boolean;
  cases: CaseListItem[];
  runtime: RuntimeStatus;
}> {
  return requestJson('/api/demo/reset', { method: 'POST' });
}

export async function resetCaseData(caseId: string): Promise<{
  detail: CaseDetailResponse;
  cases: CaseListItem[];
  runtime: RuntimeStatus;
}> {
  return requestJson(`/api/cases/${encodeURIComponent(caseId)}/reset`, { method: 'POST' });
}
