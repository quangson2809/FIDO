import { Badge } from '../../../../shared/ui/badge';
import { productStatusLabel, productStatusTone } from '../../model/productLabels';

export function ProductStatusBadge({ status }: { status: string }) {
  return <Badge tone={productStatusTone(status)}>{productStatusLabel(status)}</Badge>;
}
