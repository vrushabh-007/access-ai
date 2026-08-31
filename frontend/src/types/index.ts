export * from './tenant';
export type UserRole = 'ADMIN' | 'SUPER_ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  status: 'ACTIVE' | 'SUSPENDED';
  lastLogin: string;
}

export interface PluginManifest {
  id: string;
  displayName: string;
  requiredConfigFields: string[];
  configured: boolean;
  version?: string;
  description?: string;
}

export type RequestFormat = 'OPENAI_CHAT_COMPLETIONS' | 'CUSTOM_JSON_PATH';

export interface CustomPluginInstance {
  id: string;
  instanceKey: string;
  displayName: string;
  requestFormat: RequestFormat;
  baseUrl: string;
  model: string;
  authHeaderName?: string;
  authHeaderValueTemplate?: string;
  apiKeySecretRef?: string;
  extraHeadersJson?: string;
  requestTemplateJson?: string;
  responseTextPath?: string;
  responseInputTokensPath?: string;
  responseOutputTokensPath?: string;
  timeoutSeconds?: number;
  inputPricePer1k?: number;
  outputPricePer1k?: number;
  enabled: boolean;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UsageLogRow {
  id: string;
  callerService?: string;
  callerUserId?: string;
  callerConversationId?: string;
  tenantId?: string;
  tenantName?: string;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens?: number;
  inputCost?: number;
  outputCost?: number;
  totalCost: number;
  requestData?: string;
  responseData?: string;
  status: 'success' | 'error' | 'timeout' | string;
  errorMessage?: string;
  createdAt: string;
  latencyMs?: number;
}

export interface SessionAuditRow {
  id: string;
  tenantId: string;
  tenantName: string;
  promptTemplateId: number;
  inputData: string;
  outputData: string;
  isParsed: boolean;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  status: string;
  errorMessage?: string;
  createdAt: string;
}

export interface SystemHealthStatus {
  gateway: { status: 'UP' | 'DOWN' | 'DEGRADED'; latencyMs: number };
  database: { status: 'UP' | 'DOWN'; activeConnections: number };
  redis: { status: 'UP' | 'DOWN'; memoryUsageMb: number };
  vectorDb: { status: 'UP' | 'DOWN'; indexedDocs: number };
  providers: {
    openai: { status: 'UP' | 'DOWN'; latencyMs: number };
    gemini: { status: 'UP' | 'DOWN'; latencyMs: number };
    groq: { status: 'UP' | 'DOWN'; latencyMs: number };
    llama: { status: 'UP' | 'DOWN'; latencyMs: number };
  };
}

export interface ExecutiveMetrics {
  totalRequests: number;
  requestsChangePercent: number;
  activeUsers: number;
  activeTenantSessions: number;
  totalTokens: number;
  avgResponseTimeMs: number;
  successRate: number;
  errorRate: number;
  totalCostUsd: number;
  providerTokens?: Record<string, number>;
  providerRequests?: Record<string, number>;
  hourlyDistribution?: number[];
}

