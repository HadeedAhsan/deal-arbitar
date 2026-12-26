import { GoogleGenAI } from '@google/genai';
import {
  DisputeCase,
  ExecutionMode,
  Recommendation,
  RuntimeStatus,
  ToolCallTrace,
} from '../shared/types.ts';
import {
  evaluateEligibilityDeterministic,
  formatPkr,
} from './evaluator.ts';
import { HIGH_VALUE_THRESHOLD_PKR } from './mockData.ts';
import { store } from './store.ts';

const VERTEX_PROJECT = process.env.GOOGLE_CLOUD_PROJECT?.trim() || '';
const VERTEX_LOCATION = process.env.GOOGLE_CLOUD_LOCATION?.trim() || 'global';
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash';

let cachedClient: GoogleGenAI | null = null;
let lastVertexFailureReason: string | null = null;
let lastVertexSuccessAt: string | null = null;

function getVertexClient(): GoogleGenAI | null {
  if (!VERTEX_PROJECT) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      vertexai: true,
      project: VERTEX_PROJECT,
      location: VERTEX_LOCATION,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

export function getRuntimeStatus(): RuntimeStatus {
  const projectConfigured = Boolean(VERTEX_PROJECT);
  const verifiedLive = projectConfigured && Boolean(lastVertexSuccessAt) && !lastVertexFailureReason;

  return {
    service: 'Deal Arbitar API',
    executionMode: verifiedLive ? 'vertex_ai_live' : 'deterministic_fallback',
    executionModeLabel: verifiedLive
      ? `Vertex AI Gemini (${GEMINI_MODEL}) — Live Verified`
      : projectConfigured && !lastVertexFailureReason
        ? `Vertex AI Configured (${GEMINI_MODEL}) — Awaiting Live Call`
        : 'Local Deterministic Demo Fallback',
    executionModeReason: verifiedLive
      ? `Live Vertex AI ADC call succeeded at ${lastVertexSuccessAt} (project: ${VERTEX_PROJECT}, location: ${VERTEX_LOCATION}, model: ${GEMINI_MODEL}).`
      : projectConfigured
        ? lastVertexFailureReason
          ? `Vertex AI call unavailable (${lastVertexFailureReason}). Running transparently labeled local deterministic fallback.`
          : `GOOGLE_CLOUD_PROJECT is set (${VERTEX_PROJECT}, location: ${VERTEX_LOCATION}, model: ${GEMINI_MODEL}), but no live Vertex AI call has been verified yet in this runtime. Local deterministic fallback will run automatically if ADC credentials fail.`
        : 'GOOGLE_CLOUD_PROJECT is not configured in this environment. Running transparently labeled local deterministic fallback using the same retrieval tools and rules engine.',
    projectConfigured,
    location: VERTEX_LOCATION,
    model: GEMINI_MODEL,
    highValueEscalationThresholdPkr: HIGH_VALUE_THRESHOLD_PKR,
    dataNotice: 'All customers, merchants, offers, bills, and outcomes in this workspace are entirely fictional.',
  };
}

const AGENT_TOOLS = [
  {
    type: 'function' as const,
    name: 'get_offer_terms',
    description:
      'Retrieve authoritative discount offer terms, valid dates, valid weekdays, minimum spend, exclusions, and discount cap by offer ID.',
    parameters: {
      type: 'object',
      properties: {
        offerId: {
          type: 'string',
          description: 'The offer record ID (e.g. O101).',
        },
      },
      required: ['offerId'],
    },
  },
  {
    type: 'function' as const,
    name: 'get_bill_record',
    description:
      'Retrieve the linked bill/receipt record and itemized line breakdown by bill ID. Returns null if the bill record is missing.',
    parameters: {
      type: 'object',
      properties: {
        billId: {
          type: 'string',
          description: 'The bill record ID (e.g. B101).',
        },
      },
      required: ['billId'],
    },
  },
  {
    type: 'function' as const,
    name: 'get_historical_cases',
    description:
      'Retrieve similar previously resolved fictional dispute cases for the same merchant or offer to inspect precedents.',
    parameters: {
      type: 'object',
      properties: {
        merchantId: {
          type: 'string',
          description: 'Merchant ID (e.g. M-SLK).',
        },
        offerId: {
          type: 'string',
          description: 'Offer ID (e.g. O101).',
        },
      },
      required: ['merchantId'],
    },
  },
  {
    type: 'function' as const,
    name: 'evaluate_discount_eligibility',
    description:
      'Run the deterministic eligibility rules engine over the case, linked offer, linked bill, and all appended evidence. Authoritative source of truth for dates, weekdays, expiry, minimum spend, exclusions, caps, conflicts, high-value thresholds, and PKR arithmetic.',
    parameters: {
      type: 'object',
      properties: {
        caseId: {
          type: 'string',
          description: 'Dispute case ID (e.g. C101).',
        },
      },
      required: ['caseId'],
    },
  },
];

const SYSTEM_INSTRUCTION = `You are Deal Arbitar, a careful, impartial AI agent resolving customer and merchant discount disputes in Pakistan (PKR).

Rules:
1. Always call the provided retrieval tools (get_offer_terms, get_bill_record, get_historical_cases) and then call evaluate_discount_eligibility before writing your explanation.
2. Never invent evidence, dates, prices, or receipts that were not returned by a tool.
3. Rely strictly on evaluate_discount_eligibility for all date/weekday math, minimum spend checks, exclusions, caps, conflicts, and PKR amounts.
4. Keep your final explanation concise (3 to 5 clear sentences). Explicitly cite exact record IDs (e.g., O101, B101, E101-A, H201) and offer clause codes.
5. Clearly state when evidence is missing, conflicting, or high-value (> Rs ${HIGH_VALUE_THRESHOLD_PKR}), and remind the reader that final decisions require explicit human reviewer approval.`;

function executeTool(
  toolName: string,
  args: Record<string, unknown>,
  dispute: DisputeCase,
  stepNumber: number,
  invokedBy: 'gemini' | 'deterministic_orchestrator'
): { output: unknown; trace: ToolCallTrace } {
  const start = Date.now();

  if (toolName === 'get_offer_terms') {
    const offerId = String(args.offerId || dispute.offerId);
    const offer = store.getOffer(offerId);
    const output = offer ?? { found: false, offerId };
    return {
      output,
      trace: {
        step: stepNumber,
        toolName,
        arguments: { offerId },
        resultSummary: offer
          ? `Retrieved ${offer.id} (${offer.merchantName}): ${offer.discountPercent}% off, min ${formatPkr(offer.minSpendPkr)}, valid ${offer.validFrom} to ${offer.validTo}, days: ${offer.validDays.join(', ')}`
          : `Offer record ${offerId} not found in catalog.`,
        citedIds: offer ? [offer.id] : [],
        durationMs: Math.max(1, Date.now() - start),
        invokedBy,
      },
    };
  }

  if (toolName === 'get_bill_record') {
    const billId = String(args.billId || dispute.billId || '');
    const bill = billId ? store.getBill(billId) : null;
    const output = bill ?? { found: false, billId };
    return {
      output,
      trace: {
        step: stepNumber,
        toolName,
        arguments: { billId: billId || 'MISSING' },
        resultSummary: bill
          ? `Retrieved ${bill.id} (#${bill.receiptNumber}): ${formatPkr(bill.totalPkr)}, date: ${bill.purchaseDate ?? 'MISSING'}, ${bill.items.length} line item(s)${bill.merchantPosReportedTotalPkr !== undefined ? ` · POS log reports ${formatPkr(bill.merchantPosReportedTotalPkr)}` : ''}`
          : `Bill record ${billId || '(none)'} not found in linked dataset.`,
        citedIds: bill ? [bill.id] : [],
        durationMs: Math.max(1, Date.now() - start),
        invokedBy,
      },
    };
  }

  if (toolName === 'get_historical_cases') {
    const merchantId = String(args.merchantId || dispute.merchantId);
    const offerId = typeof args.offerId === 'string' ? args.offerId : dispute.offerId;
    const history = store.getHistoricalCases(merchantId, offerId);
    return {
      output: history,
      trace: {
        step: stepNumber,
        toolName,
        arguments: { merchantId, offerId },
        resultSummary:
          history.length > 0
            ? `Retrieved ${history.length} precedent case(s): ${history.map((h) => `${h.id} (${h.verdict})`).join(', ')}`
            : `No prior resolved cases matched merchant ${merchantId} / offer ${offerId}.`,
        citedIds: history.map((h) => h.id),
        durationMs: Math.max(1, Date.now() - start),
        invokedBy,
      },
    };
  }

  if (toolName === 'evaluate_discount_eligibility') {
    const targetCase = store.getCaseRaw(String(args.caseId || dispute.id)) ?? dispute;
    const offer = store.getOffer(targetCase.offerId);
    const bill = targetCase.billId ? store.getBill(targetCase.billId) : null;
    const history = store.getHistoricalCases(targetCase.merchantId, targetCase.offerId);
    const evalResult = evaluateEligibilityDeterministic(targetCase, offer, bill, history);

    return {
      output: evalResult,
      trace: {
        step: stepNumber,
        toolName,
        arguments: {
          caseId: targetCase.id,
          evidenceCount: targetCase.evidence.length,
          evidenceIds: targetCase.evidence.map((e) => e.id),
        },
        resultSummary: `Evaluated ${evalResult.ruleChecks.length} rules → verdict: ${evalResult.verdict.toUpperCase()}${evalResult.verdict === 'conditional' && evalResult.potentialDiscountPkr !== null ? ` (potential ${formatPkr(evalResult.potentialDiscountPkr)} pending missing evidence)` : ` (${formatPkr(evalResult.recommendedDiscountPkr)})`}`,
        citedIds: evalResult.citedIds,
        durationMs: Math.max(1, Date.now() - start),
        invokedBy,
      },
    };
  }

  return {
    output: { error: `Unknown tool: ${toolName}` },
    trace: {
      step: stepNumber,
      toolName,
      arguments: args,
      resultSummary: `Unknown tool requested: ${toolName}`,
      citedIds: [],
      durationMs: Math.max(1, Date.now() - start),
      invokedBy,
    },
  };
}

function buildDeterministicExplanation(
  dispute: DisputeCase,
  evalResult: ReturnType<typeof evaluateEligibilityDeterministic>,
  hasPriorRecommendation: boolean,
  previousVerdict?: string
): string {
  const history = store.getHistoricalCases(dispute.merchantId, dispute.offerId);
  const newEv = dispute.evidence.filter((e) => !e.isInitial);

  const parts: string[] = [];
  parts.push(evalResult.summary);

  if (newEv.length > 0) {
    const latest = newEv[newEv.length - 1];
    parts.push(
      `New evidence incorporated: ${latest.id} (${latest.label}${latest.data.purchaseDate ? `, date ${latest.data.purchaseDate}` : ''}).`
    );
  }

  if (hasPriorRecommendation && previousVerdict && previousVerdict !== evalResult.verdict) {
    parts.push(
      `Reinvestigation reversed the prior recommendation from "${previousVerdict}" to "${evalResult.verdict}" while preserving all earlier evidence records.`
    );
  }

  if (evalResult.citedTerms.length > 0) {
    parts.push(`Key cited clause(s): ${evalResult.citedTerms.join('; ')}.`);
  }

  if (history.length > 0) {
    parts.push(`Similar precedent: ${history[0].id} (${history[0].verdict}) — ${history[0].keyRule}.`);
  }

  parts.push('Explicit human reviewer action is required before recording a final decision.');
  return parts.join(' ');
}

export async function runDisputeInvestigation(caseId: string): Promise<Recommendation> {
  const dispute = store.getCaseRaw(caseId);
  if (!dispute) {
    throw new Error(`Case ${caseId} not found.`);
  }

  const previousRec =
    dispute.recommendations.length > 0
      ? dispute.recommendations[dispute.recommendations.length - 1]
      : null;
  const nextRevision = (previousRec?.revision ?? 0) + 1;

  const offer = store.getOffer(dispute.offerId);
  const bill = dispute.billId ? store.getBill(dispute.billId) : null;
  const history = store.getHistoricalCases(dispute.merchantId, dispute.offerId);

  const toolCalls: ToolCallTrace[] = [];
  let executionMode: ExecutionMode = 'deterministic_fallback';
  let executionModeReason =
    'GOOGLE_CLOUD_PROJECT is not configured in this environment. Executed local deterministic agent fallback with the same retrieval tools and rules engine.';
  let modelUsed: string | null = null;
  let agentExplanation = '';

  const client = getVertexClient();
  if (client) {
    try {
      const evidenceDigest = dispute.evidence
        .map(
          (e) =>
            `- ${e.id} [${e.isInitial ? 'initial' : 'newly added'}] (${e.type}): ${e.label}${e.data.purchaseDate ? ` | date=${e.data.purchaseDate}` : ''}${e.data.totalPkr !== undefined ? ` | total=Rs ${e.data.totalPkr}` : ''}${e.data.notes ? ` | notes=${e.data.notes}` : ''}`
        )
        .join('\n');

      const prompt = `Investigate discount dispute ${dispute.id} (${dispute.title}).
Customer: ${dispute.customerName}
Merchant: ${dispute.merchantName} (${dispute.merchantId}, ${dispute.city})
Offer ID: ${dispute.offerId}
Bill ID: ${dispute.billId ?? 'MISSING'}
Claimed Discount: ${dispute.claimedDiscountPercent}% (${formatPkr(dispute.claimedDiscountPkr)})
Customer complaint: "${dispute.complaintText}"
Merchant response: "${dispute.merchantResponseText}"
Submitted evidence items (${dispute.evidence.length}):
${evidenceDigest}
${previousRec ? `Previous revision #${previousRec.revision} verdict was "${previousRec.verdict}". Explain any change clearly.` : ''}

Call get_offer_terms, get_bill_record, get_historical_cases, and evaluate_discount_eligibility, then summarize your findings strictly citing returned record IDs and clause codes.`;

      type InputStep =
        | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
        | { type: 'function_result'; call_id: string; name: string; result: string }
        | Record<string, unknown>;

      const conversationInput: InputStep[] = [
        { type: 'user_input', content: [{ type: 'text', text: prompt }] },
      ];

      let stepCounter = 1;
      let finalText = '';

      for (let turn = 0; turn < 5; turn++) {
        const interaction = await client.interactions.create({
          model: GEMINI_MODEL,
          input: conversationInput as never,
          system_instruction: SYSTEM_INSTRUCTION,
          tools: AGENT_TOOLS,
          store: false,
        });

        const returnedSteps = interaction.steps ?? [];
        const functionCalls = returnedSteps.filter(
          (step): step is Extract<typeof step, { type: 'function_call' }> =>
            step.type === 'function_call'
        );

        if (functionCalls.length === 0) {
          finalText = (interaction.output_text ?? '').trim();
          break;
        }

        // Preserve model turn steps (including thought signatures / tool calls)
        for (const step of returnedSteps) {
          conversationInput.push(step as unknown as Record<string, unknown>);
        }

        for (const call of functionCalls) {
          const parsedArgs =
            call.arguments && typeof call.arguments === 'object'
              ? (call.arguments as Record<string, unknown>)
              : {};
          const { output, trace } = executeTool(
            call.name,
            parsedArgs,
            dispute,
            stepCounter++,
            'gemini'
          );
          toolCalls.push(trace);
          conversationInput.push({
            type: 'function_result',
            call_id: call.id,
            name: call.name,
            result: JSON.stringify(output),
          });
        }
      }

      // Ensure deterministic evaluator ran at least once for complete audit trace
      if (!toolCalls.some((t) => t.toolName === 'evaluate_discount_eligibility')) {
        const { trace } = executeTool(
          'evaluate_discount_eligibility',
          { caseId: dispute.id },
          dispute,
          stepCounter++,
          'deterministic_orchestrator'
        );
        toolCalls.push(trace);
      }

      lastVertexFailureReason = null;
      lastVertexSuccessAt = new Date().toISOString();
      executionMode = 'vertex_ai_live';
      executionModeReason = `Live Gemini investigation via Vertex AI ADC (project: ${VERTEX_PROJECT}, location: ${VERTEX_LOCATION}, model: ${GEMINI_MODEL}).`;
      modelUsed = GEMINI_MODEL;
      agentExplanation = finalText;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      lastVertexSuccessAt = null;
      lastVertexFailureReason = msg.slice(0, 180);
      executionMode = 'deterministic_fallback';
      executionModeReason = `Vertex AI call failed (${lastVertexFailureReason}). Fell back to the local deterministic agent orchestrator — not a live Gemini response.`;
      toolCalls.length = 0;
    }
  }

  // Always compute final authoritative structured facts with the deterministic engine
  const evalResult = evaluateEligibilityDeterministic(dispute, offer, bill, history);

  if (executionMode === 'deterministic_fallback') {
    const plan: Array<[string, Record<string, unknown>]> = [
      ['get_offer_terms', { offerId: dispute.offerId }],
      ['get_bill_record', { billId: dispute.billId ?? 'MISSING' }],
      ['get_historical_cases', { merchantId: dispute.merchantId, offerId: dispute.offerId }],
      ['evaluate_discount_eligibility', { caseId: dispute.id }],
    ];
    plan.forEach(([name, args], idx) => {
      const { trace } = executeTool(name, args, dispute, idx + 1, 'deterministic_orchestrator');
      toolCalls.push(trace);
    });
  }

  if (!agentExplanation) {
    agentExplanation = buildDeterministicExplanation(
      dispute,
      evalResult,
      Boolean(previousRec),
      previousRec?.verdict
    );
  }

  const recommendation: Recommendation = {
    id: `REC-${dispute.id}-R${nextRevision}`,
    revision: nextRevision,
    generatedAt: new Date().toISOString(),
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
    agentExplanation,
    citedIds: evalResult.citedIds,
    citedTerms: evalResult.citedTerms,
    missingEvidence: evalResult.missingEvidence,
    conflictingEvidence: evalResult.conflictingEvidence,
    ruleChecks: evalResult.ruleChecks,
    toolCalls,
    executionMode,
    executionModeReason,
    modelUsed,
    evidenceSnapshotIds: dispute.evidence.map((e) => e.id),
  };

  store.appendRecommendation(dispute.id, recommendation);
  return recommendation;
}
