'use client';

import React, { useState } from 'react';
import { Settings, Shield, Cpu, Key, Save, Check } from 'lucide-react';

export default function SettingsPage() {
  const [serviceToken, setServiceToken] = useState('dev-secret-token');
  const [defaultProvider, setDefaultProvider] = useState('groq');
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="p-8 space-y-6 max-w-4xl mx-auto">
      <div className="border-b border-border pb-6">
        <div className="flex items-center gap-2 mb-1">
          <Settings className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-extrabold text-foreground tracking-tight">System & AI Gateway Settings</h1>
        </div>
        <p className="text-xs text-muted">
          Configure service-to-service shared secrets, default LLM provider routing, and security defaults.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Security Section */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground border-b border-border pb-3">
            <Shield className="w-4 h-4 text-primary" /> Service-to-Service Security (`X-Service-Token`)
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Shared Service Secret Token</label>
            <div className="relative">
              <Key className="w-4 h-4 text-muted absolute left-3 top-2.5" />
              <input
                type="password"
                value={serviceToken}
                onChange={(e) => setServiceToken(e.target.value)}
                className="w-full bg-background border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              />
            </div>
            <p className="text-[10px] text-muted mt-1">
              Passed by `FIU-Unacores-V2` backend in the `X-Service-Token` HTTP header for `/v1/*` route authorization.
            </p>
          </div>
        </div>

        {/* AI Defaults Section */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground border-b border-border pb-3">
            <Cpu className="w-4 h-4 text-secondary" /> AI Gateway Default Provider Fallback
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Primary Fallback Provider</label>
              <select
                value={defaultProvider}
                onChange={(e) => setDefaultProvider(e.target.value)}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              >
                <option value="groq">Groq LPUs (llama-3.1-8b-instant)</option>
                <option value="openai">OpenAI (gpt-4o-mini)</option>
                <option value="gemini">Google Gemini (gemini-1.5-flash)</option>
                <option value="llama">Local Llama Server (llama3)</option>
                <option value="mock">Mock Adapter (dev mode)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Max HTTP Timeout (Seconds)</label>
              <input
                type="number"
                defaultValue={30}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          {saved && (
            <span className="text-xs text-success font-semibold flex items-center gap-1">
              <Check className="w-4 h-4" /> Settings Saved Successfully
            </span>
          )}

          <button
            type="submit"
            className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 shadow-md shadow-primary/20"
          >
            <Save className="w-4 h-4" /> Save Configuration
          </button>
        </div>
      </form>
    </div>
  );
}
