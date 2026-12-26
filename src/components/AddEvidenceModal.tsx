import { FilePlus2, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { DisputeCase, EvidenceRecord } from '../../shared/types.ts';

interface AddEvidenceModalProps {
  dispute: DisputeCase;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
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
  }) => Promise<void>;
}

export function AddEvidenceModal({
  dispute,
  submitting,
  onClose,
  onSubmit,
}: AddEvidenceModalProps) {
  const suggested = dispute.suggestedNewEvidence;

  const [type, setType] = useState<EvidenceRecord['type']>('full_receipt');
  const [label, setLabel] = useState(
    suggested ? suggested.payload.label : `Full receipt for ${dispute.billId ?? dispute.id}`
  );
  const [source, setSource] = useState(
    suggested ? suggested.payload.source : 'Merchant POS reprint'
  );
  const [submittedBy, setSubmittedBy] = useState<EvidenceRecord['submittedBy']>(
    suggested ? suggested.payload.submittedBy : 'merchant'
  );
  const [purchaseDate, setPurchaseDate] = useState(
    suggested?.payload.purchaseDate ?? ''
  );
  const [purchaseTime, setPurchaseTime] = useState(
    suggested?.payload.purchaseTime ?? ''
  );
  const [totalPkr, setTotalPkr] = useState(
    suggested?.payload.totalPkr ? String(suggested.payload.totalPkr) : ''
  );
  const [merchantPosTotalPkr, setMerchantPosTotalPkr] = useState('');
  const [receiptNumber, setReceiptNumber] = useState(
    suggested?.payload.receiptNumber ?? ''
  );
  const [notes, setNotes] = useState(suggested?.payload.notes ?? '');
  const [reinvestigate, setReinvestigate] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function applySuggestedPreset() {
    if (!suggested) return;
    setType(suggested.payload.type);
    setLabel(suggested.payload.label);
    setSource(suggested.payload.source);
    setSubmittedBy(suggested.payload.submittedBy);
    setPurchaseDate(suggested.payload.purchaseDate ?? '');
    setPurchaseTime(suggested.payload.purchaseTime ?? '');
    setTotalPkr(
      suggested.payload.totalPkr ? String(suggested.payload.totalPkr) : ''
    );
    setMerchantPosTotalPkr('');
    setReceiptNumber(suggested.payload.receiptNumber ?? '');
    setNotes(suggested.payload.notes);
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!label.trim()) {
      setError('Please enter a short label describing this evidence.');
      return;
    }

    const parsedTotal = totalPkr.trim() ? Number(totalPkr) : undefined;
    if (parsedTotal !== undefined && (!Number.isFinite(parsedTotal) || parsedTotal <= 0)) {
      setError('Bill total must be a positive PKR amount.');
      return;
    }

    const parsedPosTotal = merchantPosTotalPkr.trim()
      ? Number(merchantPosTotalPkr)
      : undefined;
    if (
      parsedPosTotal !== undefined &&
      (!Number.isFinite(parsedPosTotal) || parsedPosTotal <= 0)
    ) {
      setError('Merchant POS total must be a positive PKR amount.');
      return;
    }

    try {
      await onSubmit({
        type,
        label: label.trim(),
        source: source.trim() || 'Manual intake',
        submittedBy,
        purchaseDate: purchaseDate.trim() || null,
        purchaseTime: purchaseTime.trim() || undefined,
        totalPkr: parsedTotal,
        merchantPosTotalPkr: parsedPosTotal,
        receiptNumber: receiptNumber.trim() || undefined,
        notes: notes.trim(),
        reinvestigate,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit evidence.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1D2E]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-evidence-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#E4E4DE] bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#EFEFEA] px-6 py-4">
          <div>
            <h2
              id="add-evidence-title"
              className="flex items-center gap-2 font-['Plus_Jakarta_Sans'] text-base font-semibold text-[#0F1D2E]"
            >
              <FilePlus2 className="h-4 w-4 text-[#0D7A72]" aria-hidden="true" />
              Add evidence to {dispute.id}
            </h2>
            <p className="mt-0.5 text-xs text-[#526072]">
              Prior records stay intact. New evidence runs through the same rules engine.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#6B7785] hover:bg-[#F5F5F2] hover:text-[#0F1D2E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {suggested && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#BBE0DB] bg-[#ECF7F5] p-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#0A625C]">
                  Demo preset ready
                </p>
                <p className="mt-0.5 text-xs text-[#234541]">
                  {suggested.description}
                </p>
              </div>
              <button
                type="button"
                onClick={applySuggestedPreset}
                className="shrink-0 whitespace-nowrap rounded-lg border border-[#0D7A72] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A625C] hover:bg-[#F4FAF9]"
              >
                Load preset
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#EBC8C4] bg-[#FCF2F1] px-3.5 py-2.5 text-xs font-medium text-[#A62C22]"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="ev-label" className="block text-xs font-medium text-[#0F1D2E]">
              Label
            </label>
            <input
              id="ev-label"
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D2D2C9] bg-[#FAFAF8] px-3 py-2 text-sm text-[#0F1D2E] focus:border-[#0D7A72] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-type" className="block text-xs font-medium text-[#0F1D2E]">
                Type
              </label>
              <select
                id="ev-type"
                value={type}
                onChange={(e) => setType(e.target.value as EvidenceRecord['type'])}
                className="mt-1 w-full rounded-lg border border-[#D2D2C9] bg-[#FAFAF8] px-3 py-2 text-sm text-[#0F1D2E] focus:border-[#0D7A72] focus:bg-white focus:outline-none"
              >
                <option value="full_receipt">Full receipt</option>
                <option value="merchant_pos_log">Merchant POS log</option>
                <option value="bill_snippet">Bill snippet</option>
                <option value="customer_statement">Customer statement</option>
                <option value="photo_metadata">Photo metadata</option>
              </select>
            </div>

            <div>
              <label htmlFor="ev-submitter" className="block text-xs font-medium text-[#0F1D2E]">
                Submitted by
              </label>
              <select
                id="ev-submitter"
                value={submittedBy}
                onChange={(e) =>
                  setSubmittedBy(e.target.value as EvidenceRecord['submittedBy'])
                }
                className="mt-1 w-full rounded-lg border border-[#D2D2C9] bg-[#FAFAF8] px-3 py-2 text-sm text-[#0F1D2E] focus:border-[#0D7A72] focus:bg-white focus:outline-none"
              >
                <option value="merchant">Merchant</option>
                <option value="customer">Customer</option>
                <option value="reviewer">Human reviewer</option>
                <option value="system">System record</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-date" className="block text-xs font-medium text-[#0F1D2E]">
                Purchase date
              </label>
              <input
                id="ev-date"
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D2D2C9] bg-[#FAFAF8] px-3 py-2 font-mono text-sm text-[#0F1D2E] focus:border-[#0D7A72] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-total" className="block text-xs font-medium text-[#0F1D2E]">
                Bill total (PKR)
              </label>
              <input
                id="ev-total"
                type="number"
                min="1"
                step="1"
                placeholder="e.g. 2500"
                value={totalPkr}
                onChange={(e) => setTotalPkr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D2D2C9] bg-[#FAFAF8] px-3 py-2 font-mono text-sm text-[#0F1D2E] tabular-nums focus:border-[#0D7A72] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-pos" className="block text-xs font-medium text-[#0F1D2E]">
                POS total (optional)
              </label>
              <input
                id="ev-pos"
                type="number"
                min="1"
                step="1"
                placeholder="Only if POS conflicts"
                value={merchantPosTotalPkr}
                onChange={(e) => setMerchantPosTotalPkr(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D2D2C9] bg-[#FAFAF8] px-3 py-2 font-mono text-sm text-[#0F1D2E] tabular-nums focus:border-[#0D7A72] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ev-receipt" className="block text-xs font-medium text-[#0F1D2E]">
                Receipt # (optional)
              </label>
              <input
                id="ev-receipt"
                type="text"
                placeholder="e.g. SLK-88412"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#D2D2C9] bg-[#FAFAF8] px-3 py-2 font-mono text-sm text-[#0F1D2E] focus:border-[#0D7A72] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-notes" className="block text-xs font-medium text-[#0F1D2E]">
              Notes
            </label>
            <textarea
              id="ev-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D2D2C9] bg-[#FAFAF8] px-3 py-2 text-sm text-[#0F1D2E] focus:border-[#0D7A72] focus:bg-white focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#0F1D2E]">
            <input
              type="checkbox"
              checked={reinvestigate}
              onChange={(e) => setReinvestigate(e.target.checked)}
              className="h-4 w-4 rounded border-[#D2D2C9] text-[#0D7A72] focus:ring-[#0D7A72]"
            />
            <span>Reinvestigate immediately after saving</span>
          </label>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#EFEFEA] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-[#D2D2C9] bg-white px-4 py-2 text-sm font-medium text-[#526072] hover:bg-[#FAFAF8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0D7A72] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0A625C] disabled:opacity-60"
            >
              {submitting
                ? 'Saving…'
                : reinvestigate
                  ? 'Add & reinvestigate'
                  : 'Add evidence'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
