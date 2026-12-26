export type Verdict =
  | 'eligible'
  | 'ineligible'
  | 'conditional'
  | 'needs_evidence'
  | 'escalate';

export type CaseStatus =
  | 'pending_review'
  | 'conditional'
  | 'needs_evidence'
  | 'escalated'
  | 'resolved';

export type DayOfWeek = 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export type ExecutionMode = 'vertex_ai_live' | 'deterministic_fallback';

export type ReviewActionType = 'approve' | 'request_evidence' | 'escalate';

export interface BillItem {
  name: string;
  category: string;
  quantity: number;
  unitPricePkr: number;
  lineTotalPkr: number;
}

export interface OfferRecord {
  id: string;
  title: string;
  merchantId: string;
  merchantName: string;
  city: string;
  discountPercent: number;
  maxDiscountPkr: number | null;
  minSpendPkr: number;
  validFrom: string; // YYYY-MM-DD
  validTo: string; // YYYY-MM-DD
  validDays: DayOfWeek[];
  excludedCategories: string[];
  excludedItems: string[];
  termsSummary: string;
  clauseCodes: {
    validity: string;
    weekdays: string;
    minSpend: string;
    exclusions: string;
    discountCap: string;
  };
}

export interface BillRecord {
  id: string;
  merchantId: string;
  merchantName: string;
  branch: string;
  receiptNumber: string;
  purchaseDate: string | null; // YYYY-MM-DD or null if missing on initial snippet
  purchaseTime: string | null;
  totalPkr: number;
  paymentMethod: string;
  items: BillItem[];
  sourceNote: string;
  merchantPosReportedTotalPkr?: number; // Optional conflicting POS record
  merchantPosDate?: string | null;
}

export interface EvidenceRecord {
  id: string;
  caseId: string;
  type: 'bill_snippet' | 'full_receipt' | 'offer_terms' | 'merchant_pos_log' | 'customer_statement' | 'photo_metadata';
  label: string;
  source: string;
  submittedBy: 'customer' | 'merchant' | 'system' | 'reviewer';
  submittedAt: string;
  supersedesId?: string | null;
  data: {
    purchaseDate?: string | null;
    purchaseTime?: string | null;
    totalPkr?: number;
    merchantPosTotalPkr?: number;
    merchantName?: string;
    receiptNumber?: string;
    notes?: string;
    excludedOverridePkr?: number;
    missingFields?: string[];
  };
  isInitial: boolean;
}

export interface HistoricalCaseRecord {
  id: string;
  merchantId: string;
  offerId: string;
  summary: string;
  verdict: Verdict;
  discountAwardedPkr: number;
  keyRule: string;
  resolvedDate: string;
}

export interface RuleCheckResult {
  id: string;
  label: string;
  status: 'pass' | 'fail' | 'unknown' | 'warning';
  citedRef: string;
  detail: string;
}

export interface ToolCallTrace {
  step: number;
  toolName: string;
  arguments: Record<string, unknown>;
  resultSummary: string;
  citedIds: string[];
  durationMs: number;
  invokedBy: 'gemini' | 'deterministic_orchestrator';
}

export interface Recommendation {
  id: string;
  revision: number;
  generatedAt: string;
  verdict: Verdict;
  recommendedDiscountPkr: number;
  potentialDiscountPkr: number | null;
  eligibleSubtotalPkr: number;
  excludedSubtotalPkr: number;
  billTotalPkr: number | null;
  confidenceLabel: 'high' | 'moderate' | 'low';
  uncertain: boolean;
  requiresHumanEscalation: boolean;
  escalationReasons: string[];
  headline: string;
  summary: string;
  agentExplanation: string;
  citedIds: string[];
  citedTerms: string[];
  missingEvidence: string[];
  conflictingEvidence: string[];
  ruleChecks: RuleCheckResult[];
  toolCalls: ToolCallTrace[];
  executionMode: ExecutionMode;
  executionModeReason: string;
  modelUsed: string | null;
  evidenceSnapshotIds: string[];
}

export interface HumanReviewRecord {
  id: string;
  action: ReviewActionType;
  reviewerName: string;
  note: string;
  recordedAt: string;
  recommendationId: string;
  finalVerdict: Verdict;
  finalDiscountPkr: number;
}

export interface DisputeCase {
  id: string;
  title: string;
  isDemoFlagship?: boolean;
  category: string;
  customerName: string;
  customerEmail: string;
  merchantId: string;
  merchantName: string;
  city: string;
  offerId: string;
  billId: string | null;
  claimedDiscountPercent: number;
  claimedDiscountPkr: number;
  complaintText: string;
  merchantResponseText: string;
  filedAt: string;
  status: CaseStatus;
  priority: 'standard' | 'high';
  evidence: EvidenceRecord[];
  recommendations: Recommendation[];
  reviews: HumanReviewRecord[];
  suggestedNewEvidence?: {
    label: string;
    description: string;
    payload: {
      type: EvidenceRecord['type'];
      label: string;
      source: string;
      submittedBy: EvidenceRecord['submittedBy'];
      purchaseDate: string | null;
      purchaseTime?: string | null;
      totalPkr?: number;
      receiptNumber?: string;
      notes: string;
    };
  };
}

export interface CaseListItem {
  id: string;
  title: string;
  isDemoFlagship?: boolean;
  category: string;
  customerName: string;
  merchantName: string;
  city: string;
  offerId: string;
  billId: string | null;
  claimedDiscountPkr: number;
  status: CaseStatus;
  priority: 'standard' | 'high';
  filedAt: string;
  evidenceCount: number;
  revisionCount: number;
  latestVerdict: Verdict | null;
  latestDiscountPkr: number | null;
  requiresHumanEscalation: boolean;
  hasReversal: boolean;
}

export interface CaseDetailResponse {
  dispute: DisputeCase;
  offer: OfferRecord | null;
  bill: BillRecord | null;
  historicalCases: HistoricalCaseRecord[];
  beforeAfterComparison: {
    previous: Recommendation;
    current: Recommendation;
    verdictChanged: boolean;
    discountDeltaPkr: number;
    newlyAddedEvidence: EvidenceRecord[];
    changedRuleChecks: Array<{
      label: string;
      beforeStatus: RuleCheckResult['status'];
      afterStatus: RuleCheckResult['status'];
      beforeDetail: string;
      afterDetail: string;
      citedRef: string;
    }>;
  } | null;
}

export interface TestCaseSpec {
  id: string;
  caseId: string;
  name: string;
  category: string;
  description: string;
  addEvidenceBeforeEval?: {
    label: string;
    purchaseDate: string;
    purchaseTime?: string;
    totalPkr?: number;
    notes: string;
  };
  expectedVerdict: Verdict;
  expectedDiscountPkr: number;
  expectedEscalation: boolean;
  expectedRuleFailureOrUnknown?: string;
}

export interface TestCaseResult {
  testId: string;
  caseId: string;
  name: string;
  category: string;
  description: string;
  expectedVerdict: Verdict;
  actualVerdict: Verdict;
  expectedDiscountPkr: number;
  actualDiscountPkr: number;
  expectedEscalation: boolean;
  actualEscalation: boolean;
  expectedRuleCheck?: string;
  actualRuleCheckDetail: string;
  citedIds: string[];
  passed: boolean;
  durationMs: number;
  headline: string;
}

export interface RuntimeStatus {
  service: string;
  executionMode: ExecutionMode;
  executionModeLabel: string;
  executionModeReason: string;
  projectConfigured: boolean;
  location: string;
  model: string;
  highValueEscalationThresholdPkr: number;
  dataNotice: string;
}
