import { create } from 'zustand';
import { PluginManifest, CustomPluginInstance } from '../types';
import { mockPlugins } from '../utils/mockData';
import { pluginService, CreateCustomPluginPayload } from '../services/plugin.service';

interface PluginState {
    plugins: PluginManifest[];
    customInstances: CustomPluginInstance[];
    isLoading: boolean;
    isLoadingCustom: boolean;

    loadPlugins: () => Promise<void>;
    loadCustomInstances: () => Promise<void>;
    createCustomInstance: (payload: CreateCustomPluginPayload) => Promise<void>;
    updateCustomInstance: (instanceKey: string, payload: Partial<CreateCustomPluginPayload>) => Promise<void>;
    deleteCustomInstance: (instanceKey: string) => Promise<void>;
}

export const usePluginStore = create<PluginState>((set, get) => ({
    plugins: mockPlugins,
    // Start empty — loadCustomInstances() populates from GET /v1/plugins/custom on mount
    customInstances: [],
    isLoading: false,
    isLoadingCustom: false,

    loadPlugins: async () => {
        set({ isLoading: true });
        try {
            const fetchedPlugins = await pluginService.getPlugins();
            set({ plugins: fetchedPlugins, isLoading: false });
        } catch {
            set({ isLoading: false });
        }
    },

    loadCustomInstances: async () => {
        set({ isLoadingCustom: true });
        try {
            const instances = await pluginService.getCustomInstanceDetails();
            set({ customInstances: instances, isLoadingCustom: false });
        } catch {
            set({ isLoadingCustom: false });
        }
    },

    createCustomInstance: async (payload: CreateCustomPluginPayload) => {
        await pluginService.createCustomPlugin(payload);
        // Reload both: custom instances for the detail page, plugins for the switcher
        await Promise.all([get().loadCustomInstances(), get().loadPlugins()]);
    },

    updateCustomInstance: async (instanceKey: string, payload: Partial<CreateCustomPluginPayload>) => {
        await pluginService.updateCustomPlugin(instanceKey, payload);
        await Promise.all([get().loadCustomInstances(), get().loadPlugins()]);
    },

    deleteCustomInstance: async (instanceKey: string) => {
        await pluginService.deleteCustomPlugin(instanceKey);
        await Promise.all([get().loadCustomInstances(), get().loadPlugins()]);
    },
}));
