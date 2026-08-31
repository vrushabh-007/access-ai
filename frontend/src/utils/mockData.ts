import {
  User,
  PluginManifest,
  CustomPluginInstance,
  UsageLogRow,
  SystemHealthStatus,
  ExecutiveMetrics,
} from '../types';

export const mockCurrentUser: User = {
  id: 'usr-admin-01',
  name: 'Vrushabh (Platform Admin)',
  email: 'admin@unacores.com',
  role: 'SUPER_ADMIN',
  avatarUrl: undefined,
  status: 'ACTIVE',
  lastLogin: new Date().toISOString(),
};

export const mockUsers: User[] = [
  mockCurrentUser,
];

export const mockCustomPluginInstances: CustomPluginInstance[] = [];

export const mockPlugins: PluginManifest[] = [];

export const mockUsageLogs: UsageLogRow[] = [];

export const mockSystemHealth: SystemHealthStatus = {
  gateway: { status: 'UP', latencyMs: 10 },
  database: { status: 'UP', activeConnections: 5 },
  redis: { status: 'UP', memoryUsageMb: 32 },
  vectorDb: { status: 'UP', indexedDocs: 0 },
  providers: {
    openai: { status: 'UP', latencyMs: 0 },
    gemini: { status: 'UP', latencyMs: 0 },
    groq: { status: 'UP', latencyMs: 85 },
    llama: { status: 'UP', latencyMs: 0 },
  },
};

export const mockExecutiveMetrics: ExecutiveMetrics = {
  totalRequests: 0,
  requestsChangePercent: 0,
  activeUsers: 1,
  activeTenantSessions: 0,
  totalTokens: 0,
  avgResponseTimeMs: 85,
  successRate: 100,
  errorRate: 0,
  totalCostUsd: 0,
};
