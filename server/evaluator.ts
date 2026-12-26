import {
  BillRecord,
  DayOfWeek,
  DisputeCase,
  EvidenceRecord,
  HistoricalCaseRecord,
  OfferRecord,
  RuleCheckResult,
  Verdict,
} from '../shared/types.ts';
import { HIGH_VALUE_THRESHOLD_PKR } from './mockData.ts';

const DAY_NAMES: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const FULL_DAY_NAMES: Record<DayOfWeek, string> = {
  Sun: 'Sunday',
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
};

export function formatPkr(amount: number): string {
  return `Rs ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function getDayOfWeekFromIsoDate(isoDate: string): DayOfWeek | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return DAY_NAMES[dt.getUTCDay()];
}

export function getFullDayName(day: DayOfWeek): string {
  return FULL_DAY_NAMES[day];
}

export interface EffectiveEvidenceFacts {
  purchaseDate: string | null;
  purchaseTime: string | null;
  totalPkr: number | null;
  merchantPosTotalPkr: number | null;
  merchantName: string | null;
  receiptNumber: string | null;
  latestDateEvidenceId: string | null;
  latestAmountEvidenceId: string | null;
  conflictingDates: string[];
  conflictingAmounts: number[];
  missingEvidence: string[];
  conflictingEvidence: string[];
  excludedOverridePkr: number | null;
}

/**
 * Derive current factual state from the linked bill record plus any appended
 * evidence items, preserving all prior evidence without inventing missing fields.
 */
export function deriveEffectiveFacts(
  dispute: DisputeCase,
  bill: BillRecord | null
): EffectiveEvidenceFacts {
  let purchaseDate: string | null = bill?.purchaseDate ?? null;
  let purchaseTime: string | null = bill?.purchaseTime ?? null;
  let totalPkr: number | null = bill ? bill.totalPkr : null;
  let merchantPosTotalPkr: number | null = bill?.merchantPosReportedTotalPkr ?? null;
  let merchantName: string | null = bill?.merchantName ?? null;
  let receiptNumber: string | null = bill?.receiptNumber ?? null;
  let latestDateEvidenceId: string | null = bill?.purchaseDate ? bill.id : null;
  let latestAmountEvidenceId: string | null = bill ? bill.id : null;
  let excludedOverridePkr: number | null = null;

  const nonInitialEvidence = dispute.evidence.filter((e) => !e.isInitial);
  const allDatesObserved = new Set<string>();
  const allTotalsObserved = new Set<number>();

  if (bill?.purchaseDate) allDatesObserved.add(bill.purchaseDate);
  if (bill?.totalPkr !== undefined) allTotalsObserved.add(bill.totalPkr);
  if (bill?.merchantPosReportedTotalPkr !== undefined) {
    allTotalsObserved.add(bill.merchantPosReportedTotalPkr);
  }

  // Check initial evidence records as well
  for (const ev of dispute.evidence.filter((e) => e.isInitial)) {
    if (ev.data.purchaseDate) allDatesObserved.add(ev.data.purchaseDate);
    if (typeof ev.data.totalPkr === 'number') allTotalsObserved.add(ev.data.totalPkr);
    if (typeof ev.data.merchantPosTotalPkr === 'number') {
      merchantPosTotalPkr = ev.data.merchantPosTotalPkr;
      allTotalsObserved.add(ev.data.merchantPosTotalPkr);
    }
  }

  // Newly appended evidence supplements missing fields or provides authoritative updates
  for (const ev of nonInitialEvidence) {
    if (ev.data.purchaseDate && getDayOfWeekFromIsoDate(ev.data.purchaseDate)) {
      purchaseDate = ev.data.purchaseDate;
      latestDateEvidenceId = ev.id;
      allDatesObserved.add(ev.data.purchaseDate);
    }
    if (ev.data.purchaseTime) {
      purchaseTime = ev.data.purchaseTime;
    }
    if (typeof ev.data.totalPkr === 'number' && ev.data.totalPkr > 0) {
      totalPkr = ev.data.totalPkr;
      latestAmountEvidenceId = ev.id;
      allTotalsObserved.add(ev.data.totalPkr);
    }
    if (typeof ev.data.merchantPosTotalPkr === 'number' && ev.data.merchantPosTotalPkr > 0) {
      merchantPosTotalPkr = ev.data.merchantPosTotalPkr;
      allTotalsObserved.add(ev.data.merchantPosTotalPkr);
    }
    if (ev.data.merchantName) {
      merchantName = ev.data.merchantName;
    }
    if (ev.data.receiptNumber) {
      receiptNumber = ev.data.receiptNumber;
    }
    if (typeof ev.data.excludedOverridePkr === 'number' && ev.data.excludedOverridePkr >= 0) {
      excludedOverridePkr = ev.data.excludedOverridePkr;
    }
  }

  const missingEvidence: string[] = [];
  const conflictingEvidence: string[] = [];

  if (!bill && totalPkr === null) {
    missingEvidence.push(
      `Referenced bill record ${dispute.billId ?? '(none)'} is missing from the linked dataset.`
    );
  }
  if (bill && !purchaseDate) {
    missingEvidence.push(
      `Purchase date is missing from ${bill.id} (needed to verify offer validity period and valid weekdays).`
    );
  }
  if (bill && bill.items.length === 0) {
    missingEvidence.push(`Itemized line breakdown is missing from ${bill.id}.`);
  }

  const conflictingDates = Array.from(allDatesObserved);
  if (conflictingDates.length > 1) {
    conflictingEvidence.push(
      `Multiple distinct purchase dates appear across evidence records: ${conflictingDates.join(', ')}.`
    );
  }

  const conflictingAmounts = Array.from(allTotalsObserved);
  if (
    merchantPosTotalPkr !== null &&
    totalPkr !== null &&
    Math.abs(merchantPosTotalPkr - totalPkr) > 0
  ) {
    conflictingEvidence.push(
      `Customer bill total (${formatPkr(totalPkr)}) conflicts with merchant POS log total (${formatPkr(merchantPosTotalPkr)}) — difference of ${formatPkr(Math.abs(totalPkr - merchantPosTotalPkr))}.`
    );
  } else if (conflictingAmounts.length > 1 && merchantPosTotalPkr === null) {
    conflictingEvidence.push(
      `Multiple distinct bill totals appear across submitted evidence: ${conflictingAmounts.map(formatPkr).join(' vs ')}.`
    );
  }

  return {
    purchaseDate,
    purchaseTime,
    totalPkr,
    merchantPosTotalPkr,
    merchantName,
    receiptNumber,
    latestDateEvidenceId,
    latestAmountEvidenceId,
    conflictingDates,
    conflictingAmounts,
    missingEvidence,
    conflictingEvidence,
    excludedOverridePkr,
  };
}

export interface DeterministicEvaluation {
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
  citedIds: string[];
  citedTerms: string[];
  missingEvidence: string[];
  conflictingEvidence: string[];
  ruleChecks: RuleCheckResult[];
}

/**
 * Pure deterministic discount dispute evaluator.
 * Single source of truth for all date, weekday, expiry, minimum spend, exclusion,
 * cap, conflict, high-value threshold, and PKR discount calculations.
 */
export function evaluateEligibilityDeterministic(
  dispute: DisputeCase,
  offer: OfferRecord | null,
  bill: BillRecord | null,
  historicalCases: HistoricalCaseRecord[] = []
): DeterministicEvaluation {
  const facts = deriveEffectiveFacts(dispute, bill);
  const ruleChecks: RuleCheckResult[] = [];
  const citedIdsSet = new Set<string>([dispute.id]);
  const citedTerms: string[] = [];
  const escalationReasons: string[] = [];

  if (offer) citedIdsSet.add(offer.id);
  if (bill) citedIdsSet.add(bill.id);
  for (const ev of dispute.evidence) {
    if (!ev.isInitial) citedIdsSet.add(ev.id);
  }
  for (const hc of historicalCases) {
    citedIdsSet.add(hc.id);
  }

  // 1. Check offer record exists
  if (!offer) {
    ruleChecks.push({
      id: 'offer_present',
      label: 'Offer terms present',
      status: 'fail',
      citedRef: dispute.offerId,
      detail: `Offer record ${dispute.offerId} could not be retrieved from the linked catalog.`,
    });
    return {
      verdict: 'needs_evidence',
      recommendedDiscountPkr: 0,
      potentialDiscountPkr: null,
      eligibleSubtotalPkr: 0,
      excludedSubtotalPkr: 0,
      billTotalPkr: facts.totalPkr,
      confidenceLabel: 'low',
      uncertain: true,
      requiresHumanEscalation: true,
      escalationReasons: [`Linked offer record ${dispute.offerId} is missing.`],
      headline: `Missing offer terms (${dispute.offerId})`,
      summary: `Cannot verify eligibility without offer terms record ${dispute.offerId}. Request official offer documentation before deciding.`,
      citedIds: Array.from(citedIdsSet),
      citedTerms: [],
      missingEvidence: [`Offer record ${dispute.offerId} missing.`, ...facts.missingEvidence],
      conflictingEvidence: facts.conflictingEvidence,
      ruleChecks,
    };
  }

  // 2. Check bill record present (or supplemented with total)
  const billPresent = Boolean(bill || facts.totalPkr !== null);
  ruleChecks.push({
    id: 'bill_present',
    label: 'Linked bill record',
    status: billPresent ? 'pass' : 'fail',
    citedRef: bill ? bill.id : dispute.billId ?? 'MISSING',
    detail: bill
      ? `Retrieved ${bill.id} (Receipt #${facts.receiptNumber ?? bill.receiptNumber}) totaling ${formatPkr(facts.totalPkr ?? bill.totalPkr)}.`
      : `Bill ${dispute.billId ?? '(none)'} was not found in linked bill records.`,
  });

  if (!billPresent) {
    return {
      verdict: 'needs_evidence',
      recommendedDiscountPkr: 0,
      potentialDiscountPkr: null,
      eligibleSubtotalPkr: 0,
      excludedSubtotalPkr: 0,
      billTotalPkr: null,
      confidenceLabel: 'low',
      uncertain: true,
      requiresHumanEscalation: false,
      escalationReasons: [],
      headline: `Needs evidence — bill ${dispute.billId ?? ''} missing`,
      summary: `Offer ${offer.id} terms were found, but linked bill ${dispute.billId ?? '(none)'} is missing from the record set. Request the full itemized receipt before approving or denying any discount.`,
      citedIds: Array.from(citedIdsSet),
      citedTerms: [offer.clauseCodes.minSpend],
      missingEvidence: facts.missingEvidence,
      conflictingEvidence: facts.conflictingEvidence,
      ruleChecks,
    };
  }

  // 3. Merchant match check
  const merchantMatches = bill
    ? bill.merchantId === offer.merchantId
    : !facts.merchantName || facts.merchantName.toLowerCase() === offer.merchantName.toLowerCase();
  ruleChecks.push({
    id: 'merchant_match',
    label: 'Merchant match',
    status: merchantMatches ? 'pass' : 'fail',
    citedRef: `${bill?.id ?? dispute.id} vs ${offer.id}`,
    detail: merchantMatches
      ? `Bill merchant matches offer issuer (${offer.merchantName}, ${offer.merchantId}).`
      : `Mismatch: bill issued by ${bill?.merchantName ?? facts.merchantName} (${bill?.merchantId ?? 'unknown'}), but ${offer.id} applies strictly to ${offer.merchantName} (${offer.merchantId}).`,
  });
  if (!merchantMatches) {
    citedTerms.push(offer.clauseCodes.exclusions);
  }

  // 4. Evidence conflict check
  const hasConflict = facts.conflictingEvidence.length > 0;
  ruleChecks.push({
    id: 'conflict_check',
    label: 'Evidence consistency',
    status: hasConflict ? 'fail' : 'pass',
    citedRef: `${bill?.id ?? dispute.id}`,
    detail: hasConflict
      ? facts.conflictingEvidence.join(' ')
      : 'No conflicting dates or totals found across available evidence records.',
  });
  if (hasConflict) {
    escalationReasons.push(
      `Conflicting evidence detected: ${facts.conflictingEvidence.join(' ')}`
    );
  }

  // 5. Purchase date presence & validity window
  let dateValid: 'pass' | 'fail' | 'unknown' = 'unknown';
  let weekdayValid: 'pass' | 'fail' | 'unknown' = 'unknown';
  let dayOfWeek: DayOfWeek | null = null;

  if (!facts.purchaseDate) {
    ruleChecks.push({
      id: 'offer_validity',
      label: 'Offer validity dates',
      status: 'unknown',
      citedRef: offer.clauseCodes.validity,
      detail: `Purchase date missing from ${bill?.id ?? dispute.id}; cannot confirm whether purchase occurred within ${offer.validFrom} to ${offer.validTo}.`,
    });
    ruleChecks.push({
      id: 'weekday_rule',
      label: 'Valid weekday rule',
      status: 'unknown',
      citedRef: offer.clauseCodes.weekdays,
      detail: `Purchase date missing; cannot verify whether transaction day is within allowed days (${offer.validDays.join(', ')}).`,
    });
    citedTerms.push(offer.clauseCodes.validity, offer.clauseCodes.weekdays);
  } else {
    dayOfWeek = getDayOfWeekFromIsoDate(facts.purchaseDate);
    const inRange =
      facts.purchaseDate >= offer.validFrom && facts.purchaseDate <= offer.validTo;
    dateValid = inRange ? 'pass' : 'fail';
    ruleChecks.push({
      id: 'offer_validity',
      label: 'Offer validity dates',
      status: dateValid,
      citedRef: `${offer.clauseCodes.validity} · ${facts.latestDateEvidenceId ?? bill?.id}`,
      detail: inRange
        ? `Purchase date ${facts.purchaseDate} falls within ${offer.validFrom} to ${offer.validTo}.`
        : `Purchase date ${facts.purchaseDate} is outside offer window (${offer.validFrom} to ${offer.validTo}).`,
    });
    if (!inRange) citedTerms.push(offer.clauseCodes.validity);

    if (dayOfWeek) {
      const allowed = offer.validDays.includes(dayOfWeek);
      weekdayValid = allowed ? 'pass' : 'fail';
      ruleChecks.push({
        id: 'weekday_rule',
        label: 'Valid weekday rule',
        status: weekdayValid,
        citedRef: `${offer.clauseCodes.weekdays} · ${facts.latestDateEvidenceId ?? bill?.id}`,
        detail: allowed
          ? `${facts.purchaseDate} is ${getFullDayName(dayOfWeek)}, which is included in valid days (${offer.validDays.join('–') === 'Mon–Sat' ? 'Mon–Sat' : offer.validDays.join(', ')}).`
          : `${facts.purchaseDate} is ${getFullDayName(dayOfWeek)}, which is EXCLUDED by ${offer.id} valid days (${formatValidDays(offer.validDays)}).`,
      });
      if (!allowed) citedTerms.push(offer.clauseCodes.weekdays);
    }
  }

  // 6. Calculate excluded vs eligible subtotal
  let excludedSubtotalPkr = 0;
  const excludedLines: string[] = [];

  if (facts.excludedOverridePkr !== null) {
    excludedSubtotalPkr = Math.min(facts.excludedOverridePkr, facts.totalPkr ?? 0);
    excludedLines.push(`manual evidence override (${formatPkr(excludedSubtotalPkr)})`);
  } else if (bill) {
    for (const item of bill.items) {
      const isExcludedCat = offer.excludedCategories.includes(item.category);
      const isExcludedItem = offer.excludedItems.some(
        (ex) => ex.toLowerCase() === item.name.toLowerCase()
      );
      if (isExcludedCat || isExcludedItem) {
        excludedSubtotalPkr += item.lineTotalPkr;
        excludedLines.push(`${item.name} (${formatPkr(item.lineTotalPkr)}, ${item.category})`);
      }
    }
  }

  const billTotalPkr = facts.totalPkr ?? 0;
  const eligibleSubtotalPkr = Math.max(0, billTotalPkr - excludedSubtotalPkr);

  ruleChecks.push({
    id: 'exclusions',
    label: 'Excluded items check',
    status: excludedSubtotalPkr > 0 ? 'warning' : 'pass',
    citedRef: offer.clauseCodes.exclusions,
    detail:
      excludedSubtotalPkr > 0
        ? `Excluded ${formatPkr(excludedSubtotalPkr)} (${excludedLines.join('; ')}). Remaining eligible subtotal: ${formatPkr(eligibleSubtotalPkr)}.`
        : `All itemized lines (${formatPkr(eligibleSubtotalPkr)}) are eligible; no excluded items detected.`,
  });
  if (excludedSubtotalPkr > 0) {
    citedTerms.push(offer.clauseCodes.exclusions);
  }

  // 7. Minimum eligible spend check
  const meetsMinSpend = eligibleSubtotalPkr >= offer.minSpendPkr;
  ruleChecks.push({
    id: 'min_spend',
    label: 'Minimum eligible spend',
    status: meetsMinSpend ? 'pass' : 'fail',
    citedRef: `${offer.clauseCodes.minSpend} · ${bill?.id ?? dispute.id}`,
    detail: meetsMinSpend
      ? `Eligible subtotal ${formatPkr(eligibleSubtotalPkr)} meets minimum spend of ${formatPkr(offer.minSpendPkr)}.`
      : `Eligible subtotal ${formatPkr(eligibleSubtotalPkr)} is ${formatPkr(offer.minSpendPkr - eligibleSubtotalPkr)} below the required ${formatPkr(offer.minSpendPkr)} minimum.`,
  });
  if (!meetsMinSpend) {
    citedTerms.push(offer.clauseCodes.minSpend);
  }

  // 8. Calculate raw & capped PKR discount
  const rawDiscountPkr = Math.round((eligibleSubtotalPkr * offer.discountPercent) / 100);
  const capApplied = offer.maxDiscountPkr !== null && rawDiscountPkr > offer.maxDiscountPkr;
  const calculatedDiscountPkr = meetsMinSpend
    ? capApplied && offer.maxDiscountPkr !== null
      ? offer.maxDiscountPkr
      : rawDiscountPkr
    : 0;

  ruleChecks.push({
    id: 'discount_cap',
    label: 'Discount calculation & cap',
    status: meetsMinSpend ? (capApplied ? 'warning' : 'pass') : 'unknown',
    citedRef: offer.clauseCodes.discountCap,
    detail: meetsMinSpend
      ? capApplied
        ? `${offer.discountPercent}% of ${formatPkr(eligibleSubtotalPkr)} = ${formatPkr(rawDiscountPkr)}, capped at ${formatPkr(offer.maxDiscountPkr!)} per ${offer.id}.`
        : `${offer.discountPercent}% of ${formatPkr(eligibleSubtotalPkr)} = ${formatPkr(calculatedDiscountPkr)}${offer.maxDiscountPkr ? ` (within ${formatPkr(offer.maxDiscountPkr)} cap)` : ' (no cap)'}.`
      : `No discount calculated because eligible subtotal (${formatPkr(eligibleSubtotalPkr)}) is below minimum (${formatPkr(offer.minSpendPkr)}).`,
  });
  if (capApplied) {
    citedTerms.push(offer.clauseCodes.discountCap);
  }

  // 9. High-value human escalation check
  const isHighValue = calculatedDiscountPkr > HIGH_VALUE_THRESHOLD_PKR;
  ruleChecks.push({
    id: 'high_value',
    label: 'High-value escalation threshold',
    status: isHighValue ? 'warning' : 'pass',
    citedRef: `Policy HV-01 (> ${formatPkr(HIGH_VALUE_THRESHOLD_PKR)})`,
    detail: isHighValue
      ? `Calculated discount ${formatPkr(calculatedDiscountPkr)} exceeds the ${formatPkr(HIGH_VALUE_THRESHOLD_PKR)} automated threshold and requires senior human approval.`
      : `Calculated discount ${formatPkr(calculatedDiscountPkr)} is within the ${formatPkr(HIGH_VALUE_THRESHOLD_PKR)} standard review threshold.`,
  });
  if (isHighValue) {
    escalationReasons.push(
      `Calculated discount ${formatPkr(calculatedDiscountPkr)} exceeds the ${formatPkr(HIGH_VALUE_THRESHOLD_PKR)} human-escalation policy threshold (HV-01).`
    );
    citedTerms.push(`Policy HV-01 (Escalate discounts above ${formatPkr(HIGH_VALUE_THRESHOLD_PKR)})`);
  }

  // Determine final verdict using strict precedence
  const hardFailure =
    !merchantMatches ||
    !meetsMinSpend ||
    dateValid === 'fail' ||
    weekdayValid === 'fail';

  let verdict: Verdict;
  let recommendedDiscountPkr = 0;
  let potentialDiscountPkr: number | null = null;
  let confidenceLabel: 'high' | 'moderate' | 'low' = 'high';
  let uncertain = false;
  let requiresHumanEscalation = false;
  let headline = '';
  let summary = '';

  if (hasConflict) {
    verdict = 'escalate';
    recommendedDiscountPkr = 0;
    potentialDiscountPkr = calculatedDiscountPkr > 0 ? calculatedDiscountPkr : null;
    confidenceLabel = 'low';
    uncertain = true;
    requiresHumanEscalation = true;
    headline = `Escalate to human reviewer — conflicting evidence`;
    summary = `Available evidence conflicts directly (${facts.conflictingEvidence.join(' ')}). Do not approve or reject automatically; escalate for manual reconciliation with the merchant POS settlement record.`;
  } else if (hardFailure) {
    verdict = 'ineligible';
    recommendedDiscountPkr = 0;
    potentialDiscountPkr = null;
    confidenceLabel = 'high';
    uncertain = false;
    requiresHumanEscalation = false;

    const reasons: string[] = [];
    if (!merchantMatches) {
      reasons.push(
        `merchant mismatch (${bill?.merchantName ?? facts.merchantName} vs ${offer.merchantName} required by ${offer.id})`
      );
    }
    if (dateValid === 'fail') {
      reasons.push(
        `offer ${offer.id} expired (${facts.purchaseDate} outside ${offer.validFrom}–${offer.validTo})`
      );
    }
    if (weekdayValid === 'fail' && dayOfWeek) {
      reasons.push(
        `purchase fell on ${getFullDayName(dayOfWeek)} (${facts.purchaseDate}), excluded by ${offer.id} valid days (${formatValidDays(offer.validDays)})`
      );
    }
    if (!meetsMinSpend) {
      reasons.push(
        `eligible spend ${formatPkr(eligibleSubtotalPkr)} is below minimum ${formatPkr(offer.minSpendPkr)}${excludedSubtotalPkr > 0 ? ` after excluding ${formatPkr(excludedSubtotalPkr)}` : ''}`
      );
    }

    headline = `Ineligible — ${reasons[0]}`;
    summary = `Offer ${offer.id} does not apply to ${bill?.id ?? dispute.id}: ${reasons.join('; ')}. Recommended discount: Rs 0.`;
  } else if (!facts.purchaseDate) {
    verdict = 'conditional';
    recommendedDiscountPkr = 0;
    potentialDiscountPkr = calculatedDiscountPkr;
    confidenceLabel = 'moderate';
    uncertain = true;
    requiresHumanEscalation = false;
    headline = `Conditional eligibility for ${formatPkr(calculatedDiscountPkr)} pending date verification`;
    summary = `${bill?.id ?? dispute.id} meets the ${formatPkr(offer.minSpendPkr)} minimum eligible spend (${formatPkr(eligibleSubtotalPkr)} eligible), giving a potential ${offer.discountPercent}% discount of ${formatPkr(calculatedDiscountPkr)}. However, the purchase date is missing, so offer validity (${offer.validFrom}–${offer.validTo}) and valid weekdays (${formatValidDays(offer.validDays)}) cannot be verified yet. Request the full dated receipt before finalizing.`;
  } else if (isHighValue) {
    verdict = 'escalate';
    recommendedDiscountPkr = calculatedDiscountPkr;
    potentialDiscountPkr = calculatedDiscountPkr;
    confidenceLabel = 'high';
    uncertain = false;
    requiresHumanEscalation = true;
    headline = `Escalate to manager — eligible for ${formatPkr(calculatedDiscountPkr)} (high value)`;
    summary = `${bill?.id ?? dispute.id} satisfies all terms of ${offer.id} on ${facts.purchaseDate} (${dayOfWeek ? getFullDayName(dayOfWeek) : ''}) for a calculated discount of ${formatPkr(calculatedDiscountPkr)}. Because this exceeds ${formatPkr(HIGH_VALUE_THRESHOLD_PKR)}, explicit senior human approval is required.`;
  } else {
    verdict = 'eligible';
    recommendedDiscountPkr = calculatedDiscountPkr;
    potentialDiscountPkr = calculatedDiscountPkr;
    confidenceLabel = 'high';
    uncertain = false;
    requiresHumanEscalation = false;
    headline = `Eligible for ${formatPkr(calculatedDiscountPkr)} discount`;
    summary = `${bill?.id ?? dispute.id} dated ${facts.purchaseDate} (${dayOfWeek ? getFullDayName(dayOfWeek) : ''}) satisfies all terms of ${offer.id}. Eligible subtotal is ${formatPkr(eligibleSubtotalPkr)}${excludedSubtotalPkr > 0 ? ` (after excluding ${formatPkr(excludedSubtotalPkr)})` : ''}, yielding ${formatPkr(calculatedDiscountPkr)}${capApplied ? ` (capped from ${formatPkr(rawDiscountPkr)} under ${offer.clauseCodes.discountCap})` : ''}. Pending explicit human approval.`;
  }

  return {
    verdict,
    recommendedDiscountPkr,
    potentialDiscountPkr,
    eligibleSubtotalPkr,
    excludedSubtotalPkr,
    billTotalPkr,
    confidenceLabel,
    uncertain,
    requiresHumanEscalation,
    escalationReasons,
    headline,
    summary,
    citedIds: Array.from(citedIdsSet),
    citedTerms: Array.from(new Set(citedTerms)),
    missingEvidence: facts.missingEvidence,
    conflictingEvidence: facts.conflictingEvidence,
    ruleChecks,
  };
}

export function formatValidDays(days: DayOfWeek[]): string {
  if (days.length === 7) return 'Mon–Sun';
  if (
    days.length === 6 &&
    !days.includes('Sun')
  ) {
    return 'Mon–Sat';
  }
  if (days.length === 3 && days.includes('Tue') && days.includes('Wed') && days.includes('Thu')) {
    return 'Tue–Thu';
  }
  return days.join(', ');
}
