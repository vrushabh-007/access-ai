import { UsageLogRow, ExecutiveMetrics, SessionAuditRow } from '../types';
import { apiClient, getApiErrorMessage } from './api';

export const analyticsService = {
  async getExecutiveMetrics(): Promise<ExecutiveMetrics> {
    try {
      const response = await apiClient.get<ExecutiveMetrics>('/v1/admin/metrics');
      return response.data;
    } catch (error) {
      console.warn('Could not fetch live executive metrics, using default baseline:', getApiErrorMessage(error));
      return {
        totalRequests: 0,
        requestsChangePercent: 0,
        activeUsers: 0,
        activeTenantSessions: 0,
        totalTokens: 0,
        avgResponseTimeMs: 0,
        successRate: 100,
        errorRate: 0,
        totalCostUsd: 0,
        providerTokens: {},
        providerRequests: {},
        hourlyDistribution: Array(24).fill(0),
      };
    }
  },

  async getUsageLogs(): Promise<UsageLogRow[]> {
    try {
      const response = await apiClient.get<UsageLogRow[]>('/v1/admin/usage-logs');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch usage logs:', getApiErrorMessage(error));
      throw new Error(getApiErrorMessage(error));
    }
  },

  async getSessionAuditLogs(): Promise<SessionAuditRow[]> {
    try {
      const response = await apiClient.get<SessionAuditRow[]>('/v1/admin/audit-logs');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch session audit logs:', getApiErrorMessage(error));
      throw new Error(getApiErrorMessage(error));
    }
  },
};

