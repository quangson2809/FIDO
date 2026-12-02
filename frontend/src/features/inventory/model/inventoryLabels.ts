const labels: Record<string, string> = {
  ACTIVE: 'Đang sử dụng',
  INACTIVE: 'Ngừng sử dụng',
  DRAFT: 'Bản nháp',
  CONFIRMED: 'Đã xác nhận',
  CANCELLED: 'Đã hủy',
  OPENING: 'Tồn đầu kỳ',
  GOODS_RECEIPT: 'Nhập hàng',
  ADJUSTMENT: 'Điều chỉnh tồn kho',
  ORDER: 'Xuất theo đơn',
  ORDER_CANCEL_REVERSAL: 'Hoàn kho do hủy đơn',
  RETURN_RESTOCK: 'Nhận lại hàng trả về',
};
export const inventoryStatusLabel = (status: string): string => labels[status] ?? status;
export const inventoryStatusTone = (status: string): 'muted' | 'pending' | 'active' =>
  ['CANCELLED', 'INACTIVE'].includes(status)
    ? 'muted'
    : ['DRAFT'].includes(status)
      ? 'pending'
      : 'active';
