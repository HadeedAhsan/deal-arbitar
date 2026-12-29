import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BillRecord,
  HistoricalCaseRecord,
  OfferRecord,
} from '../../shared/types.ts';
import { formatPkr, formatShortDate, VERDICT_META } from '../utils/format.ts';

interface EvidenceVaultViewProps {
  offers: OfferRecord[];
  bills: BillRecord[];
  historicalCases: HistoricalCaseRecord[];
  loading: boolean;
}

type VaultSection = 'offers' | 'bills' | 'history';

export function EvidenceVaultView({
  offers,
  bills,
  historicalCases,
  loading,
}: EvidenceVaultViewProps) {
  const [section, setSection] = useState<VaultSection>('offers');
  const [search, setSearch] = useState('');

  const q = search.trim().toLowerCase();

  const filteredOffers = useMemo(
    () =>
      offers.filter(
        (o) =>
          !q ||
          `${o.id} ${o.title} ${o.merchantName} ${o.city} ${o.excludedCategories.join(' ')}`
            .toLowerCase()
            .includes(q)
      ),
    [offers, q]
  );

  const filteredBills = useMemo(
    () =>
      bills.filter(
        (b) =>
          !q ||
          `${b.id} ${b.merchantName} ${b.receiptNumber} ${b.branch} ${b.items.map((i) => i.name).join(' ')}`
            .toLowerCase()
            .includes(q)
      ),
    [bills, q]
  );

  const filteredHistory = useMemo(
    () =>
      historicalCases.filter(
        (h) =>
          !q ||
          `${h.id} ${h.offerId} ${h.merchantId} ${h.summary} ${h.keyRule}`
            .toLowerCase()
            .includes(q)
      ),
    [historicalCases, q]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F1D2E]">
          Evidence Vault
        </h1>
        <p className="mt-1 text-sm text-[#526072]">
          Explore the fictional offers, receipts, and past decisions behind each recommendation. Bill B106 is deliberately missing to test incomplete evidence.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-[#E4E4DE] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#EFEFEA] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Evidence dataset">
            {(
              [
                { id: 'offers', label: 'Offers', count: filteredOffers.length },
                { id: 'bills', label: 'Bills', count: filteredBills.length },
                { id: 'history', label: 'Historical cases', count: filteredHistory.length },
              ] as Array<{ id: VaultSection; label: string; count: number }>
            ).map((tab) => {
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSection(tab.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#0F1D2E] text-white'
                      : 'bg-[#F5F5F2] text-[#526072] hover:bg-[#E9E9E2]'
                  }`}
                >
                  {tab.label}
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-[#CBD5E1]' : 'text-[#6B7785]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7785]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search records…"
              aria-label="Filter evidence vault"
              className="w-full rounded-lg border border-[#DCDCD5] bg-[#FAFAF8] py-1.5 pl-9 pr-3 text-sm text-[#0F1D2E] focus:border-[#0D7A72] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-[#6B7785]">
            Loading evidence datasets…
          </div>
        ) : section === 'offers' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFEFEA] bg-[#FAFAF8] text-[#526072]">
                  <th className="px-4 py-3 font-semibold">Offer</th>
                  <th className="px-4 py-3 font-semibold">Merchant &amp; terms</th>
                  <th className="px-4 py-3 text-right font-semibold">Rate / cap</th>
                  <th className="px-4 py-3 text-right font-semibold">Min spend</th>
                  <th className="px-4 py-3 font-semibold">Valid dates</th>
                  <th className="px-4 py-3 font-semibold">Days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F0EC]">
                {filteredOffers.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FAFAF8]">
                    <td className="px-4 py-3 font-mono font-semibold text-[#0A625C]">
                      {o.id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0F1D2E]">{o.title}</p>
                      <p className="text-[#526072]">
                        {o.merchantName} · {o.city}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0F1D2E]">
                      {o.discountPercent}%
                      <span className="block text-[11px] text-[#6B7785]">
                        {o.maxDiscountPkr ? `Cap ${formatPkr(o.maxDiscountPkr)}` : 'No cap'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0F1D2E]">
                      {formatPkr(o.minSpendPkr)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[#526072]">
                      {o.validFrom} → {o.validTo}
                    </td>
                    <td className="px-4 py-3 text-[#526072]">
                      {o.validDays.join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : section === 'bills' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFEFEA] bg-[#FAFAF8] text-[#526072]">
                  <th className="px-4 py-3 font-semibold">Bill</th>
                  <th className="px-4 py-3 font-semibold">Merchant</th>
                  <th className="px-4 py-3 font-semibold">Receipt #</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F0EC]">
                {filteredBills.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FAFAF8]">
                    <td className="px-4 py-3 font-mono font-semibold text-[#0A625C]">
                      {b.id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0F1D2E]">{b.merchantName}</p>
                      <p className="text-[#526072]">{b.branch}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#526072]">
                      {b.receiptNumber}
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {b.purchaseDate ? (
                        <span className="text-[#0F1D2E]">{b.purchaseDate}</span>
                      ) : (
                        <span className="font-sans font-semibold text-[#A62C22]">
                          Missing
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#0F1D2E]">
                      {formatPkr(b.totalPkr)}
                      {b.merchantPosReportedTotalPkr !== undefined && (
                        <span className="block text-[11px] text-[#A62C22]">
                          POS {formatPkr(b.merchantPosReportedTotalPkr)}
                        </span>
                      )}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-[#526072]">
                      {b.sourceNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFEFEA] bg-[#FAFAF8] text-[#526072]">
                  <th className="px-4 py-3 font-semibold">Case</th>
                  <th className="px-4 py-3 font-semibold">Offer</th>
                  <th className="px-4 py-3 font-semibold">Summary</th>
                  <th className="px-4 py-3 font-semibold">Verdict</th>
                  <th className="px-4 py-3 text-right font-semibold">Awarded</th>
                  <th className="px-4 py-3 font-semibold">Resolved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F0EC]">
                {filteredHistory.map((h) => (
                  <tr key={h.id} className="hover:bg-[#FAFAF8]">
                    <td className="px-4 py-3 font-mono font-semibold text-[#0A625C]">
                      {h.id}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#0F1D2E]">
                      {h.offerId}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-[#0F1D2E]">{h.summary}</p>
                      <p className="mt-0.5 text-[#6B7785]">{h.keyRule}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold ${VERDICT_META[h.verdict].textClass}`}>
                        {VERDICT_META[h.verdict].shortLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0F1D2E]">
                      {formatPkr(h.discountAwardedPkr)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[#526072]">
                      {formatShortDate(h.resolvedDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
