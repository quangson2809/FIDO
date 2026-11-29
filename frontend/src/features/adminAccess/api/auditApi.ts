import { apiClient } from '../../../services/http/apiClient';
import type { ApiListResponse } from '../../../types/api';
import type { AuditLogDto, AuditQuery } from '../types';

export const auditApi = {
  async getAuditLogs(query?: AuditQuery): Promise<ApiListResponse<AuditLogDto>> {
    return apiClient.get<ApiListResponse<AuditLogDto>>('/admin/audit-logs', { params: query });
  },
};
