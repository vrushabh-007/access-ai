import { create } from 'zustand';
import {
  Tenant,
  CreateTenantPayload,
  CreateTenantResponse,
  UpdateTenantPayload,
} from '../types/tenant';
import { tenantService } from '../services/tenant.service';

interface TenantState {
  tenants: Tenant[];
  isLoading: boolean;

  loadTenants: () => Promise<void>;
  createTenant: (payload: CreateTenantPayload) => Promise<CreateTenantResponse>;
  updateTenant: (id: string, payload: UpdateTenantPayload) => Promise<Tenant>;
  rotateApiKey: (id: string) => Promise<CreateTenantResponse>;
}

export const useTenantStore = create<TenantState>((set, get) => ({
  tenants: [],
  isLoading: false,

  loadTenants: async () => {
    set({ isLoading: true });
    try {
      const fetchedTenants = await tenantService.getTenants();
      set({ tenants: fetchedTenants, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  createTenant: async (payload: CreateTenantPayload) => {
    const res = await tenantService.createTenant(payload);
    // Reload tenant list to reflect the new tenant with its apiKeyPrefix
    await get().loadTenants();
    // Return the response object which includes the raw apiKey (exactly once)
    return res;
  },

  updateTenant: async (id: string, payload: UpdateTenantPayload) => {
    const updated = await tenantService.updateTenant(id, payload);
    set((state) => ({
      tenants: state.tenants.map((t) => (t.id === id ? updated : t)),
    }));
    return updated;
  },

  rotateApiKey: async (id: string) => {
    const res = await tenantService.rotateApiKey(id);
    await get().loadTenants();
    return res;
  },
}));
