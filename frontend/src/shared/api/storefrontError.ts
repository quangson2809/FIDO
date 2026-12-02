import { isDisplayableApiMessage, normalizeApiError } from './apiError';

export function getStorefrontErrorMessage(error: unknown, fallback: string): string {
  const { status, message } = normalizeApiError(error);
  if (!status) return fallback;

  if (isDisplayableApiMessage(message)) return message;
  if (status === 401) return 'Vui lòng đăng nhập hoặc đăng nhập lại để tiếp tục.';
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
  return fallback;
}
