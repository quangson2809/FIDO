const labels: Record<string, string> = {
  ACTIVE: 'Đang sử dụng',
  INACTIVE: 'Ngừng sử dụng',
};
export const accountStatusLabel = (status: string): string => labels[status] ?? status;
