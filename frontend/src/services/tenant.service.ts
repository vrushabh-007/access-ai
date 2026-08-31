import { apiClient, getApiErrorMessage } from './api';
import {
  Tenant,
  CreateTenantPayload,
  CreateTenantResponse,
  UpdateTenantPayload,
} from '../types/tenant';

export const tenantService = {
  /**
   * List all registered B2B tenants.
   * Calls GET /v1/admin/tenants with X-Service-Token authentication.
   */
  async getTenants(): Promise<Tenant[]> {
    try {
      const res = await apiClient.get<Tenant[]>('/v1/admin/tenants');
      return res.data;
    } catch (err: any) {
      throw new Error(getApiErrorMessage(err));
    }
  },

  /**
   * Create a new B2B tenant account.
   * Returns the raw API key exactly once in the response.
   * Calls POST /v1/admin/tenants with X-Service-Token authentication.
   */
  async createTenant(payload: CreateTenantPayload): Promise<CreateTenantResponse> {
    try {
      const res = await apiClient.post<CreateTenantResponse>('/v1/admin/tenants', payload);
      return res.data;
    } catch (err: any) {
      throw new Error(getApiErrorMessage(err));
    }
  },

  /**
   * Update tenant's assigned plugin or status (ACTIVE / SUSPENDED).
   * Calls PUT /v1/admin/tenants/{id} with X-Service-Token authentication.
   */
  async updateTenant(id: string, payload: UpdateTenantPayload): Promise<Tenant> {
    try {
      const res = await apiClient.put<Tenant>(`/v1/admin/tenants/${id}`, payload);
      return res.data;
    } catch (err: any) {
      throw new Error(getApiErrorMessage(err));
    }
  },

  /**
   * Regenerate/rotate a tenant's API key.
   * Returns the new raw API key once.
   * Calls POST /v1/admin/tenants/{id}/rotate-key with X-Service-Token authentication.
   */
  async rotateApiKey(id: string): Promise<CreateTenantResponse> {
    try {
      const res = await apiClient.post<CreateTenantResponse>(`/v1/admin/tenants/${id}/rotate-key`);
      return res.data;
    } catch (err: any) {
      throw new Error(getApiErrorMessage(err));
    }
  },
};
