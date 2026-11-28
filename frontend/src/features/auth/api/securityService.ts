import { apiClient } from '../../../services/http/apiClient';

type PasswordResetTokenResponse = {
  reset_token: string;
  expires_in: number;
};

export const securityService = {
  sendOtp: (email: string) => apiClient.post<void>('/email/send-otp', { email }),
  async verifyOtp(email: string, otp: string): Promise<PasswordResetTokenResponse> {
    const response = await apiClient.post<{ data: PasswordResetTokenResponse }>(
      '/auth/email/verify-otp', { email, otp },
    );
    return response.data;
  },
  changePassword: (otp: string, password: string, confirm_password: string) =>
    apiClient.post<void>('/me/password', { otp, password, confirm_password }),
  reset: (reset_token: string, password: string, confirm_password: string) =>
    apiClient.post<void>('/auth/password-reset/confirm', { reset_token, password, confirm_password }),
};
