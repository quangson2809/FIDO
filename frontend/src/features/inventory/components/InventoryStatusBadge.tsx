import { Badge } from '../../../shared/ui/badge';
import { inventoryStatusLabel, inventoryStatusTone } from '../model/inventoryLabels';

export function InventoryStatusBadge({ status }: { status: string }) {
  return <Badge tone={inventoryStatusTone(status)}>{inventoryStatusLabel(status)}</Badge>;
}
