import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { runDisputeInvestigation, getRuntimeStatus } from './server/agent.ts';
import { evaluateEligibilityDeterministic } from './server/evaluator.ts';
import {
  AUTOMATED_TEST_SPECS,
  INITIAL_BILLS,
  INITIAL_CASES,
  INITIAL_HISTORICAL_CASES,
  INITIAL_OFFERS,
} from './server/mockData.ts';
import { store } from './server/store.ts';
import {
  DisputeCase,
  EvidenceRecord,
  ReviewActionType,
  TestCaseResult,
} from './shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

// Basic security headers for standalone Cloud Run hosting
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const ALLOWED_EVIDENCE_TYPES: EvidenceRecord['type'][] = [
  'bill_snippet',
  'full_receipt',
  'offer_terms',
  'merchant_pos_log',
  'customer_statement',
  'photo_metadata',
];
const ALLOWED_SUBMITTERS: EvidenceRecord['submittedBy'][] = [
  'customer',
  'merchant',
  'system',
  'reviewer',
];
const ALLOWED_REVIEW_ACTIONS: ReviewActionType[] = [
  'approve',
  'request_evidence',
  'escalate',
];

function runAutomatedTestSuite(): {
  results: TestCaseResult[];
  total: number;
  passed: number;
  failed: number;
  executedAt: string;
} {
  const offers = new Map(INITIAL_OFFERS.map((o) => [o.id, o]));
  const bills = new Map(INITIAL_BILLS.map((b) => [b.id, b]));
  const baseCases = new Map(INITIAL_CASES.map((c) => [c.id, c]));

  const results: TestCaseResult[] = AUTOMATED_TEST_SPECS.map((spec) => {
    const start = Date.now();
    const baseCase = baseCases.get(spec.caseId);
    if (!baseCase) {
      return {
        testId: spec.id,
        caseId: spec.caseId,
        name: spec.name,
        category: spec.category,
        description: spec.description,
        expectedVerdict: spec.expectedVerdict,
        actualVerdict: 'needs_evidence',
        expectedDiscountPkr: spec.expectedDiscountPkr,
        actualDiscountPkr: 0,
        expectedEscalation: spec.expectedEscalation,
        actualEscalation: false,
        expectedRuleCheck: spec.expectedRuleFailureOrUnknown,
        actualRuleCheckDetail: `Base case ${spec.caseId} missing from fixtures.`,
        citedIds: [],
        passed: false,
        durationMs: Math.max(1, Date.now() - start),
        headline: 'Missing test fixture',
      };
    }

    // Clone case cleanly so automated tests never mutate live demo state
    const testCase: DisputeCase = JSON.parse(JSON.stringify(baseCase));
    if (spec.addEvidenceBeforeEval) {
      testCase.evidence.push({
        id: `TEST-EV-${spec.id}`,
        caseId: testCase.id,
        type: 'full_receipt',
        label: spec.addEvidenceBeforeEval.label,
        source: 'Automated test fixture',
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

    const evalOut = evaluateEligibilityDeterministic(testCase, offer, bill, history);

    let ruleCheckOk = true;
    let actualRuleCheckDetail = 'All expected checks matched.';
    if (spec.expectedRuleFailureOrUnknown) {
      const targetCheck = evalOut.ruleChecks.find(
        (r) => r.id === spec.expectedRuleFailureOrUnknown
      );
      if (targetCheck) {
        ruleCheckOk =
          targetCheck.status === 'fail' ||
          targetCheck.status === 'unknown' ||
          targetCheck.status === 'warning';
        actualRuleCheckDetail = `${targetCheck.label} [${targetCheck.status}]: ${targetCheck.detail}`;
      } else {
        ruleCheckOk = false;
        actualRuleCheckDetail = `Rule check ${spec.expectedRuleFailureOrUnknown} not found.`;
      }
    } else {
      actualRuleCheckDetail = evalOut.headline;
    }

    const passed =
      evalOut.verdict === spec.expectedVerdict &&
      evalOut.recommendedDiscountPkr === spec.expectedDiscountPkr &&
      evalOut.requiresHumanEscalation === spec.expectedEscalation &&
      ruleCheckOk;

    return {
      testId: spec.id,
      caseId: spec.caseId,
      name: spec.name,
      category: spec.category,
      description: spec.description,
      expectedVerdict: spec.expectedVerdict,
      actualVerdict: evalOut.verdict,
      expectedDiscountPkr: spec.expectedDiscountPkr,
      actualDiscountPkr: evalOut.recommendedDiscountPkr,
      expectedEscalation: spec.expectedEscalation,
      actualEscalation: evalOut.requiresHumanEscalation,
      expectedRuleCheck: spec.expectedRuleFailureOrUnknown,
      actualRuleCheckDetail,
      citedIds: evalOut.citedIds,
      passed,
      durationMs: Math.max(1, Date.now() - start),
      headline: evalOut.headline,
    };
  });

  const passed = results.filter((r) => r.passed).length;
  return {
    results,
    total: results.length,
    passed,
    failed: results.length - passed,
    executedAt: new Date().toISOString(),
  };
}

// --- API Routes ---

app.get('/api/health', (_req: Request, res: Response) => {
  res.json(getRuntimeStatus());
});

app.get('/api/cases', (req: Request, res: Response) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  res.json({
    cases: store.listCases(status, search),
    runtime: getRuntimeStatus(),
  });
});

app.get('/api/cases/:id', (req: Request, res: Response) => {
  const id = String(req.params.id || '').trim();
  const detail = store.getCaseDetail(id);
  if (!detail) {
    res.status(404).json({ error: `Case ${id} not found.` });
    return;
  }
  res.json(detail);
});

app.post('/api/cases/:id/investigate', async (req: Request, res: Response) => {
  const id = String(req.params.id || '').trim();
  if (!store.getCaseRaw(id)) {
    res.status(404).json({ error: `Case ${id} not found.` });
    return;
  }
  try {
    const recommendation = await runDisputeInvestigation(id);
    const detail = store.getCaseDetail(id);
    res.json({ recommendation, detail, runtime: getRuntimeStatus() });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Investigation failed.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/cases/:id/evidence', async (req: Request, res: Response) => {
  const id = String(req.params.id || '').trim();
  if (!store.getCaseRaw(id)) {
    res.status(404).json({ error: `Case ${id} not found.` });
    return;
  }

  const body = req.body ?? {};
  const label = typeof body.label === 'string' ? body.label.trim().slice(0, 140) : '';
  const source = typeof body.source === 'string' ? body.source.trim().slice(0, 140) : 'Manual reviewer intake';
  if (!label) {
    res.status(400).json({ error: 'Evidence label is required.' });
    return;
  }

  const type = ALLOWED_EVIDENCE_TYPES.includes(body.type)
    ? (body.type as EvidenceRecord['type'])
    : 'full_receipt';
  const submittedBy = ALLOWED_SUBMITTERS.includes(body.submittedBy)
    ? (body.submittedBy as EvidenceRecord['submittedBy'])
    : 'merchant';

  const purchaseDate =
    typeof body.purchaseDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.purchaseDate.trim())
      ? body.purchaseDate.trim()
      : null;

  const purchaseTime =
    typeof body.purchaseTime === 'string' && body.purchaseTime.trim().length > 0
      ? body.purchaseTime.trim().slice(0, 20)
      : undefined;

  const totalPkr =
    typeof body.totalPkr === 'number' && Number.isFinite(body.totalPkr) && body.totalPkr > 0
      ? Math.round(body.totalPkr)
      : undefined;

  const merchantPosTotalPkr =
    typeof body.merchantPosTotalPkr === 'number' &&
    Number.isFinite(body.merchantPosTotalPkr) &&
    body.merchantPosTotalPkr > 0
      ? Math.round(body.merchantPosTotalPkr)
      : undefined;

  const excludedOverridePkr =
    typeof body.excludedOverridePkr === 'number' &&
    Number.isFinite(body.excludedOverridePkr) &&
    body.excludedOverridePkr >= 0
      ? Math.round(body.excludedOverridePkr)
      : undefined;

  const receiptNumber =
    typeof body.receiptNumber === 'string' && body.receiptNumber.trim()
      ? body.receiptNumber.trim().slice(0, 60)
      : undefined;

  const merchantName =
    typeof body.merchantName === 'string' && body.merchantName.trim()
      ? body.merchantName.trim().slice(0, 100)
      : undefined;

  const notes =
    typeof body.notes === 'string' ? body.notes.trim().slice(0, 600) : undefined;

  const added = store.addEvidence(id, {
    type,
    label,
    source,
    submittedBy,
    purchaseDate,
    purchaseTime,
    totalPkr,
    merchantPosTotalPkr,
    merchantName,
    receiptNumber,
    notes,
    excludedOverridePkr,
  });

  const reinvestigateNow = body.reinvestigate !== false;
  let recommendation = null;
  if (reinvestigateNow) {
    recommendation = await runDisputeInvestigation(id);
  }

  const detail = store.getCaseDetail(id);
  res.status(201).json({
    evidence: added,
    recommendation,
    detail,
    runtime: getRuntimeStatus(),
  });
});

app.post('/api/cases/:id/review', (req: Request, res: Response) => {
  const id = String(req.params.id || '').trim();
  if (!store.getCaseRaw(id)) {
    res.status(404).json({ error: `Case ${id} not found.` });
    return;
  }

  const body = req.body ?? {};
  const action = body.action as ReviewActionType;
  if (!ALLOWED_REVIEW_ACTIONS.includes(action)) {
    res.status(400).json({ error: 'Action must be approve, request_evidence, or escalate.' });
    return;
  }

  const reviewerName =
    typeof body.reviewerName === 'string' && body.reviewerName.trim()
      ? body.reviewerName.trim().slice(0, 80)
      : 'Senior Dispute Reviewer';
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';

  const review = store.recordHumanReview(id, {
    action,
    reviewerName,
    note,
  });

  res.status(201).json({
    review,
    detail: store.getCaseDetail(id),
  });
});

app.get('/api/evidence-vault', (_req: Request, res: Response) => {
  res.json({
    offers: store.getAllOffers(),
    bills: store.getAllBills(),
    historicalCases: store.getAllHistoricalCases(),
  });
});

app.get('/api/tests', (_req: Request, res: Response) => {
  res.json(runAutomatedTestSuite());
});

app.post('/api/tests/run', (_req: Request, res: Response) => {
  res.json(runAutomatedTestSuite());
});

app.post('/api/demo/reset', (_req: Request, res: Response) => {
  store.reset();
  res.json({
    ok: true,
    cases: store.listCases(),
    runtime: getRuntimeStatus(),
  });
});

app.post('/api/cases/:id/reset', (req: Request, res: Response) => {
  const id = String(req.params.id || '').trim();
  if (!store.resetCase(id)) {
    res.status(404).json({ error: `Case ${id} not found.` });
    return;
  }
  res.json({ detail: store.getCaseDetail(id), cases: store.listCases(), runtime: getRuntimeStatus() });
});

// Unknown API routes return clean JSON 404
app.use('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, '..', 'dist');
    const fallbackDist = path.resolve(__dirname, 'dist');
    const staticDir = fs.existsSync(distPath) ? distPath : fallbackDist;

    app.use(express.static(staticDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    const status = getRuntimeStatus();
    console.log(
      `Deal Arbitar server listening on http://0.0.0.0:${port} | mode: ${status.executionModeLabel}`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start Deal Arbitar server:', err);
  process.exit(1);
});
