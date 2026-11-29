import type { GoodsReceiptItemInput } from '../types';

export const emptyReceiptItem = (): GoodsReceiptItemInput => ({
  product_id: 0,
  quantity_received: 1,
  unit_cost: 0,
});
