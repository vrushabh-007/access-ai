export type TenantStatus = 'ACTIVE' | 'SUSPENDED';

/**
 * Tenant summary matching the backend TenantSummaryResponse / Tenant entity.
 * Note: Raw API key is NEVER stored here and never returned by the list endpoint.
 */
export interface Tenant {
  id: string;
  name: string;
  apiKeyPrefix: string;
  assignedPluginId: string;
  status: TenantStatus;
  createdAt: string;
}

export interface CreateTenantPayload {
  name: string;
  assignedPluginId: string;
}

/**
 * Returned exactly once when a tenant is created.
 * Contains the raw apiKey string which must be shown to the admin immediately.
 */
export interface CreateTenantResponse {
  id: string;
  name: string;
  apiKeyPrefix: string;
  assignedPluginId: string;
  status: TenantStatus;
  apiKey: string;
}

export interface UpdateTenantPayload {
  assignedPluginId?: string;
  status?: TenantStatus;
}
