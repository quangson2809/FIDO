import { Badge } from '../../../shared/ui/badge';
import { adminOrderStatusLabel, orderStatusTone } from '../model/orderLabels';

export function OrderStatusBadge({ status }: { status: string }) {
  return <Badge tone={orderStatusTone(status)}>{adminOrderStatusLabel(status)}</Badge>;
}
