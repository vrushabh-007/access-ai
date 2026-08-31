import React, { useState } from 'react';
import { useUiStore } from '../../store/uiStore';
import { usePluginStore } from '../../store/pluginStore';
import { X, Cpu, Key, ShieldCheck, Cloud, HardDrive, Sparkles } from 'lucide-react';
import { RequestFormat } from '../../types';

type ProviderHostingType = 'CLOUD_API' | 'LOCAL_HOSTED';

interface PresetTemplate {
  name: string;
  type: ProviderHostingType;
  instanceKey: string;
  displayName: string;
  baseUrl: string;
  model: string;
  requestFormat: RequestFormat;
  requiresApiKey: boolean;
}

const PRESET_TEMPLATES: PresetTemplate[] = [
  // Cloud API Presets
  {
    name: 'OpenRouter (Nemotron 3.5 Free)',
    type: 'CLOUD_API',
    instanceKey: 'openrouter-nemotron',
    displayName: 'OpenRouter Nemotron 3.5',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'nvidia/nemotron-3.5-lightning:free',
    requestFormat: 'OPENAI_CHAT_COMPLETIONS',
    requiresApiKey: true,
  },
  {
    name: 'Groq (Llama 3.3 Versatile)',
    type: 'CLOUD_API',
    instanceKey: 'groq-llama3',
    displayName: 'Groq Llama-3.3 70B',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    requestFormat: 'OPENAI_CHAT_COMPLETIONS',
    requiresApiKey: true,
  },
  {
    name: 'OpenAI (GPT-4o Mini)',
    type: 'CLOUD_API',
    instanceKey: 'openai-gpt4o-mini',
    displayName: 'OpenAI GPT-4o Mini',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    requestFormat: 'OPENAI_CHAT_COMPLETIONS',
    requiresApiKey: true,
  },
  {
    name: 'Together AI (Llama 3.3)',
    type: 'CLOUD_API',
    instanceKey: 'together-llama3',
    displayName: 'Together AI Llama 3.3',
    baseUrl: 'https://api.together.xyz/v1',
    model: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    requestFormat: 'OPENAI_CHAT_COMPLETIONS',
    requiresApiKey: true,
  },
  {
    name: 'DeepSeek (DeepSeek V3 / Chat)',
    type: 'CLOUD_API',
    instanceKey: 'deepseek-chat',
    displayName: 'DeepSeek V3',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    requestFormat: 'OPENAI_CHAT_COMPLETIONS',
    requiresApiKey: true,
  },
  // Locally Hosted Presets
  {
    name: 'Ollama Local (Llama 3)',
    type: 'LOCAL_HOSTED',
    instanceKey: 'ollama-llama3',
    displayName: 'Ollama Llama-3 (Local)',
    baseUrl: 'http://localhost:11434/v1',
    model: 'llama3',
    requestFormat: 'OPENAI_CHAT_COMPLETIONS',
    requiresApiKey: false,
  },
  {
    name: 'Ollama Local (Mistral)',
    type: 'LOCAL_HOSTED',
    instanceKey: 'ollama-mistral',
    displayName: 'Ollama Mistral (Local)',
    baseUrl: 'http://localhost:11434/v1',
    model: 'mistral',
    requestFormat: 'OPENAI_CHAT_COMPLETIONS',
    requiresApiKey: false,
  },
  {
    name: 'Ollama Local (Phi 3)',
    type: 'LOCAL_HOSTED',
    instanceKey: 'ollama-phi3',
    displayName: 'Ollama Phi-3 (Local)',
    baseUrl: 'http://localhost:11434/v1',
    model: 'phi3',
    requestFormat: 'OPENAI_CHAT_COMPLETIONS',
    requiresApiKey: false,
  },
  {
    name: 'LM Studio (Local Server)',
    type: 'LOCAL_HOSTED',
    instanceKey: 'lmstudio-local',
    displayName: 'LM Studio (Local)',
    baseUrl: 'http://localhost:1234/v1',
    model: 'local-model',
    requestFormat: 'OPENAI_CHAT_COMPLETIONS',
    requiresApiKey: false,
  },
  {
    name: 'LocalAI (Local Server)',
    type: 'LOCAL_HOSTED',
    instanceKey: 'localai-local',
    displayName: 'LocalAI (Local)',
    baseUrl: 'http://localhost:8080/v1',
    model: 'gpt-3.5-turbo',
    requestFormat: 'OPENAI_CHAT_COMPLETIONS',
    requiresApiKey: false,
  },
  {
    name: 'vLLM (Local Cluster)',
    type: 'LOCAL_HOSTED',
    instanceKey: 'vllm-local',
    displayName: 'vLLM Local Server',
    baseUrl: 'http://localhost:8000/v1',
    model: 'meta-llama/Meta-Llama-3-8B-Instruct',
    requestFormat: 'OPENAI_CHAT_COMPLETIONS',
    requiresApiKey: false,
  },
];

export const CreateProviderModal: React.FC = () => {
  const { createModalOpen, setCreateModalOpen } = useUiStore();
  const { createCustomInstance } = usePluginStore();

  const [hostingType, setHostingType] = useState<ProviderHostingType>('CLOUD_API');
  const [instanceKey, setInstanceKey] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [requestFormat, setRequestFormat] = useState<RequestFormat>('OPENAI_CHAT_COMPLETIONS');
  const [baseUrl, setBaseUrl] = useState('https://openrouter.ai/api/v1');
  const [model, setModel] = useState('nvidia/nemotron-3.5-lightning:free');
  const [apiKey, setApiKey] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!createModalOpen) return null;

  const handleApplyPreset = (presetName: string) => {
    const preset = PRESET_TEMPLATES.find((p) => p.name === presetName);
    if (!preset) return;

    setHostingType(preset.type);
    setInstanceKey(preset.instanceKey);
    setDisplayName(preset.displayName);
    setBaseUrl(preset.baseUrl);
    setModel(preset.model);
    setRequestFormat(preset.requestFormat);
  };

  const handleHostingTypeChange = (type: ProviderHostingType) => {
    setHostingType(type);
    if (type === 'LOCAL_HOSTED') {
      setBaseUrl('http://localhost:11434/v1');
      setModel('llama3');
      setInstanceKey('ollama-llama3');
      setDisplayName('Ollama Llama-3 (Local)');
    } else {
      setBaseUrl('https://openrouter.ai/api/v1');
      setModel('nvidia/nemotron-3.5-lightning:free');
      setInstanceKey('openrouter-nemotron');
      setDisplayName('OpenRouter Nemotron 3.5');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instanceKey || !displayName || !baseUrl || !model) return;

    setSubmitting(true);
    try {
      await createCustomInstance({
        instanceKey,
        displayName,
        requestFormat,
        baseUrl,
        model,
        apiKey,
      });
      setCreateModalOpen(false);
      // Reset form
      setInstanceKey('');
      setDisplayName('');
      setApiKey('');
    } finally {
      setSubmitting(false);
    }
  };

  const currentPresets = PRESET_TEMPLATES.filter((p) => p.type === hostingType);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-primary/20 text-primary">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-foreground text-base">Add AI Provider Plugin</h3>
              <p className="text-xs text-muted">Register a Cloud API or Locally Hosted AI model (saved to database)</p>
            </div>
          </div>
          <button
            onClick={() => setCreateModalOpen(false)}
            className="p-1 rounded-lg text-muted hover:text-foreground hover:bg-card-hover"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
          {/* Hosting Type Selector Toggle */}
          <div>
            <label className="block text-xs font-semibold text-foreground mb-2">Select Provider Hosting Mode</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleHostingTypeChange('CLOUD_API')}
                className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all ${
                  hostingType === 'CLOUD_API'
                    ? 'border-primary bg-primary/10 text-foreground shadow-md'
                    : 'border-border bg-background text-muted hover:text-foreground hover:border-muted'
                }`}
              >
                <Cloud className={`w-4 h-4 ${hostingType === 'CLOUD_API' ? 'text-primary' : 'text-muted'}`} />
                <div className="text-left">
                  <div className="text-xs font-bold">Cloud API Model</div>
                  <div className="text-[10px] text-muted">OpenRouter, OpenAI, Groq, DeepSeek</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleHostingTypeChange('LOCAL_HOSTED')}
                className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all ${
                  hostingType === 'LOCAL_HOSTED'
                    ? 'border-primary bg-primary/10 text-foreground shadow-md'
                    : 'border-border bg-background text-muted hover:text-foreground hover:border-muted'
                }`}
              >
                <HardDrive className={`w-4 h-4 ${hostingType === 'LOCAL_HOSTED' ? 'text-primary' : 'text-muted'}`} />
                <div className="text-left">
                  <div className="text-xs font-bold">Locally Hosted AI</div>
                  <div className="text-[10px] text-muted">Ollama, LM Studio, LocalAI, vLLM</div>
                </div>
              </button>
            </div>
          </div>

          {/* Quick Preset Templates */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-foreground flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-primary" /> Quick Preset Templates
              </label>
              <span className="text-[10px] text-muted">Auto-populates fields below</span>
            </div>
            <select
              onChange={(e) => handleApplyPreset(e.target.value)}
              defaultValue=""
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
            >
              <option value="" disabled>-- Select a Provider Preset Template --</option>
              {currentPresets.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Instance Key (Slug)</label>
              <input
                type="text"
                placeholder="groq-llama3"
                value={instanceKey}
                onChange={(e) => setInstanceKey(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                required
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              />
              <span className="text-[10px] text-muted">ID: custom:{instanceKey || 'slug'}</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Display Name</label>
              <input
                type="text"
                placeholder="Groq Llama-3 70B"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Request Protocol Format</label>
            <select
              value={requestFormat}
              onChange={(e) => setRequestFormat(e.target.value as RequestFormat)}
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
            >
              <option value="OPENAI_CHAT_COMPLETIONS">OPENAI_CHAT_COMPLETIONS (Standard for Ollama, OpenRouter, Groq, OpenAI, LocalAI)</option>
              <option value="CUSTOM_JSON_PATH">CUSTOM_JSON_PATH (Template + JSONPath output extraction)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Base Endpoint URL</label>
              <input
                type="url"
                placeholder={hostingType === 'LOCAL_HOSTED' ? 'http://localhost:11434/v1' : 'https://api.openai.com/v1'}
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                required
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Model Name</label>
              <input
                type="text"
                placeholder={hostingType === 'LOCAL_HOSTED' ? 'llama3' : 'gpt-4o-mini'}
                value={model}
                onChange={(e) => setModel(e.target.value)}
                required
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-foreground">
                API Key {hostingType === 'LOCAL_HOSTED' ? '(Optional for Local Servers)' : '(Secrets Manager)'}
              </label>
              <span className="text-[10px] text-success flex items-center gap-1 font-semibold">
                <ShieldCheck className="w-3 h-3" /> Never stored in DB
              </span>
            </div>
            <div className="relative">
              <Key className="w-4 h-4 text-muted absolute left-3 top-2.5" />
              <input
                type="password"
                placeholder={hostingType === 'LOCAL_HOSTED' ? 'Optional for local endpoint' : 'gsk_... or sk-...'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full bg-background border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="px-4 py-2 bg-card-hover border border-border hover:border-muted text-foreground text-xs font-semibold rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-primary hover:bg-primary-hover disabled:bg-border text-white text-xs font-bold rounded-lg transition-colors shadow-md shadow-primary/20 flex items-center gap-1.5"
            >
              {submitting ? 'Saving Instance...' : 'Register Custom Instance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
