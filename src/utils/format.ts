import { CaseStatus, Verdict } from '../../shared/types.ts';

export function formatPkr(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return '—';
  return `Rs ${Math.round(amount).toLocaleString('en-PK')}`;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return 'Missing';
  const parsed = new Date(iso.includes('T') ? iso : `${iso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDateTime(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const VERDICT_META: Record<
  Verdict,
  {
    label: string;
    shortLabel: string;
    textClass: string;
    chipClass: string;
    nextAction: string;
  }
> = {
  eligible: {
    label: 'Eligible',
    shortLabel: 'Eligible',
    textClass: 'text-[#0A625C]',
    chipClass: 'bg-[#ECF7F5] border-[#BBE0DB] text-[#0A625C]',
    nextAction: 'Approve discount or escalate if needed',
  },
  ineligible: {
    label: 'Ineligible',
    shortLabel: 'Ineligible',
    textClass: 'text-[#A62C22]',
    chipClass: 'bg-[#FCF2F1] border-[#EBC8C4] text-[#A62C22]',
    nextAction: 'Approve rejection & record rationale',
  },
  conditional: {
    label: 'Conditional',
    shortLabel: 'Conditional',
    textClass: 'text-[#9A5D0A]',
    chipClass: 'bg-[#FDF6E9] border-[#F0D9AD] text-[#9A5D0A]',
    nextAction: 'Add dated receipt to verify weekday',
  },
  needs_evidence: {
    label: 'Needs evidence',
    shortLabel: 'Needs evidence',
    textClass: 'text-[#526072]',
    chipClass: 'bg-[#F4F4F0] border-[#D8D8D0] text-[#3F4D5E]',
    nextAction: 'Request missing bill record',
  },
  escalate: {
    label: 'Escalate',
    shortLabel: 'Escalate',
    textClass: 'text-[#9A5D0A]',
    chipClass: 'bg-[#FDF6E9] border-[#F0D9AD] text-[#804A04]',
    nextAction: 'Escalate to senior reviewer',
  },
};

export const STATUS_META: Record<
  CaseStatus,
  { label: string; textClass: string; dotClass: string }
> = {
  pending_review: {
    label: 'Open',
    textClass: 'text-[#0F1D2E]',
    dotClass: 'bg-[#0D7A72]',
  },
  conditional: {
    label: 'Conditional',
    textClass: 'text-[#9A5D0A]',
    dotClass: 'bg-[#C7831A]',
  },
  needs_evidence: {
    label: 'Needs evidence',
    textClass: 'text-[#526072]',
    dotClass: 'bg-[#6B7785]',
  },
  escalated: {
    label: 'Escalated',
    textClass: 'text-[#9A5D0A]',
    dotClass: 'bg-[#B45309]',
  },
  resolved: {
    label: 'Resolved',
    textClass: 'text-[#0A625C]',
    dotClass: 'bg-[#0D7A72]',
  },
};
