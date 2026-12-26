import {
  BillRecord,
  CaseDetailResponse,
  CaseListItem,
  CaseStatus,
  DisputeCase,
  EvidenceRecord,
  HistoricalCaseRecord,
  HumanReviewRecord,
  OfferRecord,
  Recommendation,
  ReviewActionType,
  ToolCallTrace,
} from '../shared/types.ts';
import {
  evaluateEligibilityDeterministic,
  formatPkr,
} from './evaluator.ts';
import {
  INITIAL_BILLS,
  INITIAL_CASES,
  INITIAL_HISTORICAL_CASES,
  INITIAL_OFFERS,
} from './mockData.ts';

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

class DisputeStore {
  private offers: Map<string, OfferRecord> = new Map();
  private bills: Map<string, BillRecord> = new Map();
  private historicalCases: HistoricalCaseRecord[] = [];
  private cases: Map<string, DisputeCase> = new Map();

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.offers = new Map(deepClone(INITIAL_OFFERS).map((o) => [o.id, o]));
    this.bills = new Map(deepClone(INITIAL_BILLS).map((b) => [b.id, b]));
    this.historicalCases = deepClone(INITIAL_HISTORICAL_CASES);
    this.cases = new Map(deepClone(INITIAL_CASES).map((c) => [c.id, c]));

    // Seed initial baseline deterministic recommendation for every case
    // so the inbox opens immediately with accurate grounded assessments.
    for (const dispute of this.cases.values()) {
      const offer = this.getOffer(dispute.offerId);
      const bill = dispute.billId ? this.getBill(dispute.billId) : null;
      const history = this.getHistoricalCases(dispute.merchantId, dispute.offerId);
      const evalResult = evaluateEligibilityDeterministic(dispute, offer, bill, history);

      const seededToolCalls: ToolCallTrace[] = [
        {
          step: 1,
          toolName: 'get_offer_terms',
          arguments: { offerId: dispute.offerId },
          resultSummary: offer
            ? `Loaded ${offer.id}: ${offer.discountPercent}% off, min ${formatPkr(offer.minSpendPkr)}, valid ${offer.validFrom}–${offer.validTo}`
            : `Offer ${dispute.offerId} not found`,
          citedIds: offer ? [offer.id] : [],
          durationMs: 4,
          invokedBy: 'deterministic_orchestrator',
        },
        {
          step: 2,
          toolName: 'get_bill_record',
          arguments: { billId: dispute.billId ?? 'MISSING' },
          resultSummary: bill
            ? `Loaded ${bill.id}: total ${formatPkr(bill.totalPkr)}, date ${bill.purchaseDate ?? 'MISSING'}, ${bill.items.length} line item(s)`
            : `Bill ${dispute.billId ?? '(none)'} not found in linked dataset`,
          citedIds: bill ? [bill.id] : [],
          durationMs: 3,
          invokedBy: 'deterministic_orchestrator',
        },
        {
          step: 3,
          toolName: 'get_historical_cases',
          arguments: { merchantId: dispute.merchantId, offerId: dispute.offerId },
          resultSummary: `Found ${history.length} related historical case(s)${history.length ? `: ${history.map((h) => h.id).join(', ')}` : ''}`,
          citedIds: history.map((h) => h.id),
          durationMs: 2,
          invokedBy: 'deterministic_orchestrator',
        },
        {
          step: 4,
          toolName: 'evaluate_discount_eligibility',
          arguments: { caseId: dispute.id, evidenceIds: dispute.evidence.map((e) => e.id) },
          resultSummary: `Deterministic verdict: ${evalResult.verdict} (${evalResult.potentialDiscountPkr !== null && evalResult.verdict === 'conditional' ? `potential ${formatPkr(evalResult.potentialDiscountPkr)}` : formatPkr(evalResult.recommendedDiscountPkr)})`,
          citedIds: evalResult.citedIds,
          durationMs: 2,
          invokedBy: 'deterministic_orchestrator',
        },
      ];

      const rec: Recommendation = {
        id: `REC-${dispute.id}-R1`,
        revision: 1,
        generatedAt: dispute.filedAt,
        verdict: evalResult.verdict,
        recommendedDiscountPkr: evalResult.recommendedDiscountPkr,
        potentialDiscountPkr: evalResult.potentialDiscountPkr,
        eligibleSubtotalPkr: evalResult.eligibleSubtotalPkr,
        excludedSubtotalPkr: evalResult.excludedSubtotalPkr,
        billTotalPkr: evalResult.billTotalPkr,
        confidenceLabel: evalResult.confidenceLabel,
        uncertain: evalResult.uncertain,
        requiresHumanEscalation: evalResult.requiresHumanEscalation,
        escalationReasons: evalResult.escalationReasons,
        headline: evalResult.headline,
        summary: evalResult.summary,
        agentExplanation: `${evalResult.summary}${history.length > 0 ? ` Precedent note: ${history[0].id} (${history[0].verdict}) — ${history[0].keyRule}.` : ''}`,
        citedIds: evalResult.citedIds,
        citedTerms: evalResult.citedTerms,
        missingEvidence: evalResult.missingEvidence,
        conflictingEvidence: evalResult.conflictingEvidence,
        ruleChecks: evalResult.ruleChecks,
        toolCalls: seededToolCalls,
        executionMode: 'deterministic_fallback',
        executionModeReason:
          'Initial seeded assessment computed by the local deterministic evaluator. Click Investigate or Reinvestigate to run the full multi-step agent workflow.',
        modelUsed: null,
        evidenceSnapshotIds: dispute.evidence.map((e) => e.id),
      };

      dispute.recommendations = [rec];
      dispute.status = mapVerdictToStatus(evalResult.verdict);
    }
  }

  public getOffer(offerId: string): OfferRecord | null {
    return this.offers.get(offerId) ?? null;
  }

  public getBill(billId: string): BillRecord | null {
    return this.bills.get(billId) ?? null;
  }

  public getHistoricalCases(merchantId: string, offerId?: string): HistoricalCaseRecord[] {
    return this.historicalCases.filter(
      (h) => h.merchantId === merchantId || (offerId && h.offerId === offerId)
    );
  }

  public getAllOffers(): OfferRecord[] {
    return Array.from(this.offers.values());
  }

  public getAllBills(): BillRecord[] {
    return Array.from(this.bills.values());
  }

  public getAllHistoricalCases(): HistoricalCaseRecord[] {
    return [...this.historicalCases];
  }

  public getCaseRaw(caseId: string): DisputeCase | null {
    return this.cases.get(caseId) ?? null;
  }

  public resetCase(caseId: string): boolean {
    if (!this.cases.has(caseId)) return false;
    const initial = new DisputeStore().getCaseRaw(caseId);
    if (!initial) return false;
    this.cases.set(caseId, deepClone(initial));
    return true;
  }

  public listCases(statusFilter?: string, search?: string): CaseListItem[] {
    const q = (search ?? '').trim().toLowerCase();
    const items: CaseListItem[] = [];

    for (const c of this.cases.values()) {
      if (statusFilter && statusFilter !== 'all' && c.status !== statusFilter) {
        continue;
      }
      if (q) {
        const haystack = [
          c.id,
          c.title,
          c.customerName,
          c.merchantName,
          c.city,
          c.category,
          c.offerId,
          c.billId ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) continue;
      }

      const latest = c.recommendations[c.recommendations.length - 1] ?? null;
      const previous = c.recommendations.length >= 2 ? c.recommendations[c.recommendations.length - 2] : null;
      const hasReversal = Boolean(previous && latest && previous.verdict !== latest.verdict);

      items.push({
        id: c.id,
        title: c.title,
        isDemoFlagship: c.isDemoFlagship,
        category: c.category,
        customerName: c.customerName,
        merchantName: c.merchantName,
        city: c.city,
        offerId: c.offerId,
        billId: c.billId,
        claimedDiscountPkr: c.claimedDiscountPkr,
        status: c.status,
        priority: c.priority,
        filedAt: c.filedAt,
        evidenceCount: c.evidence.length,
        revisionCount: c.recommendations.length,
        latestVerdict: latest?.verdict ?? null,
        latestDiscountPkr:
          latest?.verdict === 'conditional'
            ? latest.potentialDiscountPkr
            : latest?.recommendedDiscountPkr ?? null,
        requiresHumanEscalation: latest?.requiresHumanEscalation ?? false,
        hasReversal,
      });
    }

    // Keep flagship C101 always first, then sort by case ID
    items.sort((a, b) => {
      if (a.isDemoFlagship && !b.isDemoFlagship) return -1;
      if (!a.isDemoFlagship && b.isDemoFlagship) return 1;
      return a.id.localeCompare(b.id);
    });

    return items;
  }

  public getCaseDetail(caseId: string): CaseDetailResponse | null {
    const dispute = this.cases.get(caseId);
    if (!dispute) return null;

    const offer = this.getOffer(dispute.offerId);
    const bill = dispute.billId ? this.getBill(dispute.billId) : null;
    const historicalCases = this.getHistoricalCases(dispute.merchantId, dispute.offerId);

    let beforeAfterComparison: CaseDetailResponse['beforeAfterComparison'] = null;
    const current = dispute.recommendations[dispute.recommendations.length - 1];
    // Compare against the most recent revision with different evidence.
    // Re-running the same investigation should preserve the meaningful comparison.
    const previous = current && dispute.recommendations
      .slice(0, -1)
      .reverse()
      .find((rec) =>
        rec.evidenceSnapshotIds.length !== current.evidenceSnapshotIds.length ||
        rec.evidenceSnapshotIds.some((id) => !current.evidenceSnapshotIds.includes(id))
      );
    if (previous && current) {
      const prevEvIds = new Set(previous.evidenceSnapshotIds);
      const currentEvIds = new Set(current.evidenceSnapshotIds);
      const newlyAddedEvidence = dispute.evidence.filter((e) => currentEvIds.has(e.id) && !prevEvIds.has(e.id));

      const changedRuleChecks: NonNullable<CaseDetailResponse['beforeAfterComparison']>['changedRuleChecks'] = [];
      for (const afterCheck of current.ruleChecks) {
        const beforeCheck = previous.ruleChecks.find((r) => r.id === afterCheck.id);
        if (
          beforeCheck &&
          (beforeCheck.status !== afterCheck.status || beforeCheck.detail !== afterCheck.detail)
        ) {
          changedRuleChecks.push({
            label: afterCheck.label,
            beforeStatus: beforeCheck.status,
            afterStatus: afterCheck.status,
            beforeDetail: beforeCheck.detail,
            afterDetail: afterCheck.detail,
            citedRef: afterCheck.citedRef,
          });
        }
      }

      const prevAmount =
        previous.verdict === 'conditional'
          ? previous.potentialDiscountPkr ?? 0
          : previous.recommendedDiscountPkr;
      const currAmount =
        current.verdict === 'conditional'
          ? current.potentialDiscountPkr ?? 0
          : current.recommendedDiscountPkr;

      beforeAfterComparison = {
        previous,
        current,
        verdictChanged: previous.verdict !== current.verdict,
        discountDeltaPkr: currAmount - prevAmount,
        newlyAddedEvidence,
        changedRuleChecks,
      };
    }

    return {
      dispute: deepClone(dispute),
      offer: offer ? deepClone(offer) : null,
      bill: bill ? deepClone(bill) : null,
      historicalCases: deepClone(historicalCases),
      beforeAfterComparison,
    };
  }

  public addEvidence(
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
    }
  ): EvidenceRecord | null {
    const dispute = this.cases.get(caseId);
    if (!dispute) return null;

    const suffix = String.fromCharCode(65 + dispute.evidence.length);
    const id = `E${caseId.replace(/^C/, '')}-${suffix}-${Date.now().toString().slice(-3)}`;

    const record: EvidenceRecord = {
      id,
      caseId,
      type: payload.type,
      label: payload.label,
      source: payload.source,
      submittedBy: payload.submittedBy,
      submittedAt: new Date().toISOString(),
      supersedesId: null,
      data: {
        purchaseDate: payload.purchaseDate ?? undefined,
        purchaseTime: payload.purchaseTime ?? undefined,
        totalPkr: payload.totalPkr,
        merchantPosTotalPkr: payload.merchantPosTotalPkr,
        merchantName: payload.merchantName,
        receiptNumber: payload.receiptNumber,
        notes: payload.notes,
        excludedOverridePkr: payload.excludedOverridePkr,
      },
      isInitial: false,
    };

    // Never delete or overwrite prior evidence — always append!
    dispute.evidence.push(record);
    return deepClone(record);
  }

  public appendRecommendation(caseId: string, rec: Recommendation): DisputeCase | null {
    const dispute = this.cases.get(caseId);
    if (!dispute) return null;

    dispute.recommendations.push(rec);
    // Keep case open for explicit human approval if not already resolved by reviewer
    dispute.status = mapVerdictToStatus(rec.verdict);
    return deepClone(dispute);
  }

  public recordHumanReview(
    caseId: string,
    input: {
      action: ReviewActionType;
      reviewerName: string;
      note: string;
    }
  ): HumanReviewRecord | null {
    const dispute = this.cases.get(caseId);
    if (!dispute) return null;

    const latestRec = dispute.recommendations[dispute.recommendations.length - 1];
    if (!latestRec) return null;

    const review: HumanReviewRecord = {
      id: `REV-${caseId}-${dispute.reviews.length + 1}`,
      action: input.action,
      reviewerName: input.reviewerName.trim() || 'Human Reviewer',
      note: input.note.trim(),
      recordedAt: new Date().toISOString(),
      recommendationId: latestRec.id,
      finalVerdict: latestRec.verdict,
      finalDiscountPkr:
        input.action === 'approve'
          ? latestRec.recommendedDiscountPkr
          : 0,
    };

    dispute.reviews.push(review);
    if (input.action === 'approve') {
      dispute.status = 'resolved';
    } else if (input.action === 'request_evidence') {
      dispute.status = 'needs_evidence';
    } else if (input.action === 'escalate') {
      dispute.status = 'escalated';
    }

    return deepClone(review);
  }
}

function mapVerdictToStatus(verdict: Recommendation['verdict']): CaseStatus {
  switch (verdict) {
    case 'conditional':
      return 'conditional';
    case 'needs_evidence':
      return 'needs_evidence';
    case 'escalate':
      return 'escalated';
    case 'eligible':
    case 'ineligible':
    default:
      return 'pending_review';
  }
}

export const store = new DisputeStore();
