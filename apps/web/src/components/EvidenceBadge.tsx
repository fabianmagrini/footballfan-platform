import type { EvidenceStatus } from '@footballfan/contracts';
import { Badge } from './ui/badge';
const labels = {
  officially_announced: 'Officially announced',
  reported: 'Reported',
  corroborated: 'Independently corroborated',
  speculative: 'Speculative',
  disputed: 'Disputed',
  retracted: 'Retracted'
} satisfies Record<EvidenceStatus, string>;
export function EvidenceBadge({ status }: { status: EvidenceStatus }) {
  const variant =
    status === 'disputed' || status === 'retracted'
      ? 'destructive'
      : status === 'officially_announced' || status === 'corroborated'
        ? 'default'
        : 'outline';
  return <Badge variant={variant}>{labels[status]}</Badge>;
}
