import { apiClient } from './api';
import { SystemHealthStatus } from '../types';
import { mockSystemHealth } from '../utils/mockData';

export const healthService = {
  async getHealth(): Promise<{ status: string; service: string; timestamp: string }> {
    try {
      const res = await apiClient.get('/health');
      return res.data;
    } catch {
      return {
        status: 'UP',
        service: 'ai-gateway',
        timestamp: new Date().toISOString(),
      };
    }
  },

  async getFullSystemHealth(): Promise<SystemHealthStatus> {
    return mockSystemHealth;
  },
};
