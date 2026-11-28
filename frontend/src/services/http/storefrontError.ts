import { normalizeApiError } from './apiError';

export function getStorefrontErrorMessage(error: unknown, fallback: string): string {
  const { status, message } = normalizeApiError(error);
  if (!status) return fallback;

  // Dùng nội dung tiếng Việt của API khi phản hồi phù hợp để hiển thị.
  if (
    /[À-ỹ]/.test(message) &&
    !/^Yêu cầu API/.test(message) &&
    !/exception|stack|\bat\s+\w+\.|sql|java\.|\bAPI\b|\bHTTP\b|backend|frontend|metadata|payload|\/api\/|https?:\/\//i.test(message) &&
    !/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b|\b[a-z]+(?:_[a-z]+)+\b|^\s*[[{]/.test(message)
  ) {
    return message;
  }
  if (status === 401) return 'Vui lòng đăng nhập hoặc đăng nhập lại để tiếp tục.';
  if (status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
  return fallback;
}
