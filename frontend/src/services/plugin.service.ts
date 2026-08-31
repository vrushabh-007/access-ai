import { apiClient, getApiErrorMessage } from './api';
import { PluginManifest, CustomPluginInstance } from '../types';


export interface CreateCustomPluginPayload {
  instanceKey: string;
  displayName: string;
  requestFormat: 'OPENAI_CHAT_COMPLETIONS' | 'CUSTOM_JSON_PATH';
  baseUrl: string;
  model: string;
  apiKey?: string;
  authHeaderName?: string;
  authHeaderValueTemplate?: string;
  extraHeadersJson?: string;
  requestTemplateJson?: string;
  responseTextPath?: string;
  responseInputTokensPath?: string;
  responseOutputTokensPath?: string;
  timeoutSeconds?: number;
  inputPricePer1k?: number;
  outputPricePer1k?: number;
  createdBy?: string;
}

export const pluginService = {
  async getPlugins(): Promise<PluginManifest[]> {
    const res = await apiClient.get<PluginManifest[]>('/v1/plugins');
    return res.data;
  },

  async getCustomInstanceDetails(): Promise<CustomPluginInstance[]> {
    try {
      const res = await apiClient.get<CustomPluginInstance[]>('/v1/plugins/custom');
      return res.data;
    } catch (err: any) {
      throw new Error(getApiErrorMessage(err));
    }
  },


  async testPlugin(pluginId: string): Promise<{ success: boolean; latencyMs: number; sampleOutput?: string; errorMessage?: string }> {
    try {
      const res = await apiClient.post(`/v1/plugins/test?pluginId=${encodeURIComponent(pluginId)}`);
      return res.data;
    } catch (err: any) {
      throw new Error(getApiErrorMessage(err));
    }
  },

  async testDraftPlugin(payload: CreateCustomPluginPayload): Promise<{ success: boolean; latencyMs: number; sampleOutput?: string; errorMessage?: string }> {
    try {
      const res = await apiClient.post('/v1/plugins/test-draft', payload);
      return res.data;
    } catch (err: any) {
      throw new Error(getApiErrorMessage(err));
    }
  },

  async createCustomPlugin(payload: CreateCustomPluginPayload): Promise<CustomPluginInstance> {
    try {
      const res = await apiClient.post<CustomPluginInstance>('/v1/plugins/custom', payload);
      return res.data;
    } catch (err: any) {
      throw new Error(getApiErrorMessage(err));
    }
  },

  async updateCustomPlugin(instanceKey: string, payload: Partial<CreateCustomPluginPayload>): Promise<CustomPluginInstance> {
    try {
      const res = await apiClient.put<CustomPluginInstance>(`/v1/plugins/custom/${instanceKey}`, payload);
      return res.data;
    } catch (err: any) {
      throw new Error(getApiErrorMessage(err));
    }
  },

  async deleteCustomPlugin(instanceKey: string): Promise<void> {
    try {
      await apiClient.delete(`/v1/plugins/custom/${instanceKey}`);
    } catch (err: any) {
      throw new Error(getApiErrorMessage(err));
    }
  },
};
