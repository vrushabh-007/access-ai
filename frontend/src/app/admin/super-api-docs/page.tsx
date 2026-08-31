'use client';

import React, { useState } from 'react';
import { Cpu, ShieldCheck, Code, Copy, Check, Send, Key, AlertOctagon } from 'lucide-react';
import { SERVICE_TOKEN } from '../../../services/api';

export default function SuperAdminApiDocsPage() {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const copyCode = (code: string, index: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const createCustomCurl = `curl -X POST "http://localhost:8081/v1/plugins/custom" \\
  -H "Content-Type: application/json" \\
  -H "X-Service-Token: ${SERVICE_TOKEN}" \\
  -d '{
    "instanceKey": "deepseek-v3",
    "displayName": "DeepSeek V3 (Custom HTTP)",
    "requestFormat": "OPENAI_CHAT_COMPLETIONS",
    "baseUrl": "https://api.deepseek.com/v1",
    "model": "deepseek-chat",
    "apiKey": "sk-your-secret-api-key"
  }'`;

  const deleteCustomCurl = `curl -X DELETE "http://localhost:8081/v1/plugins/custom/deepseek-v3" \\
  -H "X-Service-Token: ${SERVICE_TOKEN}"`;

  return (
    <div className="p-8 space-y-8 max-w-5xl mx-auto">
      <div className="border-b border-border pb-6">
        <div className="flex items-center gap-2.5 mb-1">
          <div className="p-2 rounded-lg bg-danger/20 text-danger">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-foreground tracking-tight">Super Admin Provider & Secrets API Reference</h1>
            <span className="px-2 py-0.5 rounded bg-danger/20 text-danger font-mono text-[10px] font-bold">
              ROLE: SUPER_ADMIN ONLY
            </span>
          </div>
        </div>
        <p className="text-xs text-muted mt-1">
          Super Administrator endpoints for generic REST provider registration, secret key vaulting, and lifecycle management.
        </p>
      </div>

      {/* Security Callout */}
      <div className="bg-danger/10 border border-danger/30 p-4 rounded-xl text-xs text-muted flex items-start gap-3">
        <AlertOctagon className="w-5 h-5 text-danger shrink-0 mt-0.5" />
        <div>
          <strong className="text-foreground font-bold block mb-0.5">Secrets Management Policy</strong>
          API keys submitted in <code className="text-danger font-mono font-bold">POST /v1/plugins/custom</code> are written directly to the in-memory/Vault secrets store under a generated reference key (<code className="text-foreground font-mono">custom-plugin-api-key:&#123;instanceKey&#125;</code>). Plaintext keys are <strong>never</strong> persisted to database columns or returned in API responses.
        </div>
      </div>

      {/* Endpoint 1: POST /v1/plugins/custom */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 bg-success/20 text-success font-mono font-extrabold text-xs rounded-lg">
              POST
            </span>
            <span className="font-mono text-foreground font-bold text-sm">/v1/plugins/custom</span>
          </div>
          <span className="text-xs text-muted">Register New Generic REST Instance</span>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">cURL Command</h4>
            <button onClick={() => copyCode(createCustomCurl, 1)} className="text-xs text-muted hover:text-foreground flex items-center gap-1">
              {copiedIndex === 1 ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedIndex === 1 ? 'Copied!' : 'Copy Code'}
            </button>
          </div>
          <pre className="bg-background border border-border p-4 rounded-xl font-mono text-xs text-foreground overflow-x-auto whitespace-pre">
            {createCustomCurl}
          </pre>
        </div>
      </div>

      {/* Endpoint 2: DELETE /v1/plugins/custom/{instanceKey} */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 bg-danger/20 text-danger font-mono font-extrabold text-xs rounded-lg">
              DELETE
            </span>
            <span className="font-mono text-foreground font-bold text-sm">/v1/plugins/custom/&#123;instanceKey&#125;</span>
          </div>
          <span className="text-xs text-muted">Remove Generic Instance & Secret</span>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">cURL Command</h4>
            <button onClick={() => copyCode(deleteCustomCurl, 2)} className="text-xs text-muted hover:text-foreground flex items-center gap-1">
              {copiedIndex === 2 ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedIndex === 2 ? 'Copied!' : 'Copy Code'}
            </button>
          </div>
          <pre className="bg-background border border-border p-4 rounded-xl font-mono text-xs text-foreground overflow-x-auto whitespace-pre">
            {deleteCustomCurl}
          </pre>
        </div>
      </div>
    </div>
  );
}
