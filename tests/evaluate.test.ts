import assert from 'node:assert/strict';
import { evaluateEligibilityDeterministic } from '../server/evaluator.ts';
import {
  AUTOMATED_TEST_SPECS,
  INITIAL_BILLS,
  INITIAL_CASES,
  INITIAL_HISTORICAL_CASES,
  INITIAL_OFFERS,
} from '../server/mockData.ts';
import { DisputeCase } from '../shared/types.ts';

const offers = new Map(INITIAL_OFFERS.map((o) => [o.id, o]));
const bills = new Map(INITIAL_BILLS.map((b) => [b.id, b]));
const baseCases = new Map(INITIAL_CASES.map((c) => [c.id, c]));

let passed = 0;
let failed = 0;

console.log('\nDeal Arbitar — Repeatable Automated Test Suite');
console.log('='.repeat(64));

for (const spec of AUTOMATED_TEST_SPECS) {
  const baseCase = baseCases.get(spec.caseId);
  assert.ok(baseCase, `Base case ${spec.caseId} must exist`);

  const testCase: DisputeCase = JSON.parse(JSON.stringify(baseCase));
  if (spec.addEvidenceBeforeEval) {
    testCase.evidence.push({
      id: `TEST-EV-${spec.id}`,
      caseId: testCase.id,
      type: 'full_receipt',
      label: spec.addEvidenceBeforeEval.label,
      source: 'CLI test runner',
      submittedBy: 'merchant',
      submittedAt: new Date().toISOString(),
      data: {
        purchaseDate: spec.addEvidenceBeforeEval.purchaseDate,
        purchaseTime: spec.addEvidenceBeforeEval.purchaseTime,
        totalPkr: spec.addEvidenceBeforeEval.totalPkr,
        notes: spec.addEvidenceBeforeEval.notes,
      },
      isInitial: false,
    });
  }

  const offer = offers.get(testCase.offerId) ?? null;
  const bill = testCase.billId ? bills.get(testCase.billId) ?? null : null;
  const history = INITIAL_HISTORICAL_CASES.filter(
    (h) => h.merchantId === testCase.merchantId || h.offerId === testCase.offerId
  );

  const actual = evaluateEligibilityDeterministic(testCase, offer, bill, history);

  let ruleOk = true;
  if (spec.expectedRuleFailureOrUnknown) {
    const check = actual.ruleChecks.find(
      (r) => r.id === spec.expectedRuleFailureOrUnknown
    );
    ruleOk = Boolean(
      check &&
        (check.status === 'fail' ||
          check.status === 'unknown' ||
          check.status === 'warning')
    );
  }

  const ok =
    actual.verdict === spec.expectedVerdict &&
    actual.recommendedDiscountPkr === spec.expectedDiscountPkr &&
    actual.requiresHumanEscalation === spec.expectedEscalation &&
    ruleOk;

  if (ok) {
    passed++;
    console.log(
      `PASS  ${spec.id} (${spec.caseId}) — ${spec.name} | ${actual.verdict}, Rs ${actual.recommendedDiscountPkr}`
    );
  } else {
    failed++;
    console.error(
      `FAIL  ${spec.id} (${spec.caseId}) — ${spec.name}\n` +
        `      Expected: verdict=${spec.expectedVerdict}, discount=Rs ${spec.expectedDiscountPkr}, escalate=${spec.expectedEscalation}\n` +
        `      Actual:   verdict=${actual.verdict}, discount=Rs ${actual.recommendedDiscountPkr}, escalate=${actual.requiresHumanEscalation}`
    );
  }
}

// Explicit check for Demo C101 conditional potential Rs 750 -> Sunday reversal
{
  const c101 = JSON.parse(JSON.stringify(baseCases.get('C101')!)) as DisputeCase;
  const o101 = offers.get('O101')!;
  const b101 = bills.get('B101')!;

  const before = evaluateEligibilityDeterministic(c101, o101, b101);
  assert.equal(before.verdict, 'conditional');
  assert.equal(before.potentialDiscountPkr, 750);

  c101.evidence.push({
    id: 'E101-SUNDAY-CHECK',
    caseId: 'C101',
    type: 'full_receipt',
    label: 'Full receipt SLK-88412 (Sunday, Dec 20)',
    source: 'Merchant POS thermal reprint',
    submittedBy: 'merchant',
    submittedAt: new Date().toISOString(),
    data: { purchaseDate: '2026-12-20', totalPkr: 2500 },
    isInitial: false,
  });
  const after = evaluateEligibilityDeterministic(c101, o101, b101);
  assert.equal(after.verdict, 'ineligible');
  assert.equal(after.recommendedDiscountPkr, 0);
  assert.equal(c101.evidence.length, 3, 'Prior evidence must remain preserved');
  console.log('PASS  DEMO-FLOW (C101) — Conditional Rs 750 -> Sunday receipt -> Ineligible Rs 0 (prior evidence preserved)');
  passed++;
}

console.log('='.repeat(64));
console.log(`Total: ${passed + failed} | Passed: ${passed} | Failed: ${failed}\n`);

if (failed > 0) {
  process.exit(1);
}
