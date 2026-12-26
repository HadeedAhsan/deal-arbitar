import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileQuestion,
  XCircle,
} from 'lucide-react';
import { Verdict } from '../../shared/types.ts';
import { VERDICT_META } from '../utils/format.ts';

export function VerdictIcon({
  verdict,
  className = 'h-3.5 w-3.5',
}: {
  verdict: Verdict | null;
  className?: string;
}) {
  switch (verdict) {
    case 'eligible':
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case 'ineligible':
      return <XCircle className={className} aria-hidden="true" />;
    case 'conditional':
      return <Clock className={className} aria-hidden="true" />;
    case 'needs_evidence':
      return <FileQuestion className={className} aria-hidden="true" />;
    case 'escalate':
      return <AlertTriangle className={className} aria-hidden="true" />;
    default:
      return <Clock className={className} aria-hidden="true" />;
  }
}

export function VerdictLabel({
  verdict,
  inverted = false,
}: {
  verdict: Verdict | null;
  inverted?: boolean;
}) {
  if (!verdict) {
    return (
      <span className={`text-xs ${inverted ? 'text-[#CBD5E1]' : 'text-[#667384]'}`}>
        Unreviewed
      </span>
    );
  }
  const meta = VERDICT_META[verdict];

  if (inverted) {
    const darkMap: Record<Verdict, string> = {
      eligible: 'bg-[#0A6E67]/30 border-[#4EAFA6]/50 text-[#D7F3EE]',
      ineligible: 'bg-[#9E2A22]/30 border-[#E08A84]/50 text-[#FDE8E7]',
      conditional: 'bg-[#965A0B]/35 border-[#E2BA74]/50 text-[#FDF0D4]',
      needs_evidence: 'bg-white/10 border-white/20 text-[#E2E8F0]',
      escalate: 'bg-[#965A0B]/35 border-[#E2BA74]/50 text-[#FDF0D4]',
    };
    return (
      <span
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-semibold ${darkMap[verdict]}`}
      >
        <VerdictIcon verdict={verdict} className="h-3.5 w-3.5" />
        {meta.shortLabel}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${meta.chipClass}`}
    >
      <VerdictIcon verdict={verdict} className="h-3.5 w-3.5" />
      {meta.shortLabel}
    </span>
  );
}
