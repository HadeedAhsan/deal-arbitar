import assert from 'node:assert/strict';
import { store } from '../server/store.ts';

store.reset();
const initial = store.getCaseRaw('C101');
assert.ok(initial);
const first = initial.recommendations[0];
assert.equal(store.getCaseDetail('C101')?.beforeAfterComparison, null);

const evidence = store.addEvidence('C101', {
  type: 'full_receipt', label: 'Test receipt', source: 'Test', submittedBy: 'customer',
  purchaseDate: '2026-12-20', totalPkr: 12000, notes: 'Workflow test',
});
assert.ok(evidence);
store.appendRecommendation('C101', {
  ...first, id: 'REC-C101-R2', revision: 2,
  evidenceSnapshotIds: [...first.evidenceSnapshotIds, evidence.id],
});
store.appendRecommendation('C101', {
  ...first, id: 'REC-C101-R3', revision: 3,
  evidenceSnapshotIds: [...first.evidenceSnapshotIds, evidence.id],
});
const comparison = store.getCaseDetail('C101')?.beforeAfterComparison;
assert.equal(comparison?.previous.revision, 1);
assert.equal(comparison?.current.revision, 3);
assert.deepEqual(comparison?.newlyAddedEvidence.map((e) => e.id), [evidence.id]);

store.recordHumanReview('C102', { action: 'escalate', reviewerName: 'Reviewer', note: 'Test' });
const otherCase = store.getCaseDetail('C102');
assert.equal(store.resetCase('C101'), true);
assert.equal(store.getCaseDetail('C101')?.dispute.recommendations.length, 1);
assert.deepEqual(store.getCaseDetail('C102'), otherCase);
assert.equal(store.resetCase('missing'), false);
store.reset();
console.log('Workflow checks passed: revision comparison and isolated case reset.');
