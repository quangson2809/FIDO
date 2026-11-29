const labels: Record<string, string> = {
  ON_SALE: 'Đang bán',
  STOPPED: 'Ngừng bán',
  ACTIVE: 'Đang sử dụng',
  INACTIVE: 'Ngừng sử dụng',
  DRAFT: 'Bản nháp',
};
export const productStatusLabel = (status: string): string => labels[status] ?? status;
export const productStatusTone = (status: string): 'muted' | 'pending' | 'active' =>
  ['INACTIVE', 'STOPPED'].includes(status)
    ? 'muted'
    : ['DRAFT'].includes(status)
      ? 'pending'
      : 'active';
