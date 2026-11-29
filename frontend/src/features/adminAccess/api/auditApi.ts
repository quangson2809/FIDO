import { apiClient } from '../../../shared/api/apiClient';
import type { ApiListResponse } from '../../../shared/api/types';
import type { AuditLogDto, AuditQuery } from '../types';

export const auditApi = {
  async getAuditLogs(query?: AuditQuery): Promise<ApiListResponse<AuditLogDto>> {
    return apiClient.get<ApiListResponse<AuditLogDto>>('/admin/audit-logs', { params: query });
  },
};
