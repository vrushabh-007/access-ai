'use client';

import React, { useState } from 'react';
import {
    BookOpen, ShieldCheck, Key, Code, Copy, Check, Send,
    Building2, Cpu, FileText, Activity, Layers, CheckCircle2,
    AlertCircle, Sparkles, Terminal, ArrowRight,
} from 'lucide-react';
import { SERVICE_TOKEN } from '../../../services/api';

export default function UnifiedAdminApiDocsPage() {
    const [activeCategory, setActiveCategory] = useState<'decisioning' | 'tenants' | 'plugins' | 'analytics' | 'health'>('decisioning');
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

    // Interactive tester states
    const [apiKeyInput, setApiKeyInput] = useState('tk_demo123456.sec_sample_key_998877');
    const [selectedEndpoint, setSelectedEndpoint] = useState<'/v1/analyze/loan-eligibility' | '/v1/analyze/cashflow-analysis' | '/v1/analyze'>('/v1/analyze/loan-eligibility');
    const [testPayload, setTestPayload] = useState(
        JSON.stringify(
            {
                data: {
                    applicant: {
                        name: 'Rahul Sharma',
                        monthlyIncome: 85000,
                        monthlyExpenses: 32000,
                        creditScore: 780,
                        existingEmi: 12000,
                        employmentType: 'Salaried',
                    },
                },
            },
            null,
            2
        )
    );
    const [testResponse, setTestResponse] = useState<string | null>(null);
    const [isTesting, setIsTesting] = useState(false);

    const copyCode = (code: string, index: number) => {
        navigator.clipboard.writeText(code);
        setCopiedIndex(index);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    const handlePayloadPreset = (endpoint: '/v1/analyze/loan-eligibility' | '/v1/analyze/cashflow-analysis' | '/v1/analyze') => {
        setSelectedEndpoint(endpoint);
        if (endpoint === '/v1/analyze/loan-eligibility') {
            setTestPayload(
                JSON.stringify(
                    {
                        data: {
                            applicant: {
                                name: 'Rahul Sharma',
                                monthlyIncome: 85000,
                                monthlyExpenses: 32000,
                                creditScore: 780,
                                existingEmi: 12000,
                                employmentType: 'Salaried',
                            },
                        },
                    },
                    null,
                    2
                )
            );
        } else if (endpoint === '/v1/analyze/cashflow-analysis') {
            setTestPayload(
                JSON.stringify(
                    {
                        data: {
                            accountSummary: {
                                monthlyInflow: 120000,
                                monthlyOutflow: 85000,
                                averageBalance: 45000,
                                overdraftCount: 0,
                                recurringDeposits: true,
                            },
                        },
                    },
                    null,
                    2
                )
            );
        } else {
            setTestPayload(
                JSON.stringify(
                    {
                        promptId: 1,
                        data: {
                            monthlyIncome: 75000,
                            obligations: 15000,
                            creditScore: 740,
                        },
                    },
                    null,
                    2
                )
            );
        }
    };

    const handleExecuteTest = async () => {
        setIsTesting(true);
        setTestResponse(null);
        try {
            let parsedBody;
            try {
                parsedBody = JSON.parse(testPayload);
            } catch (err: any) {
                setTestResponse(JSON.stringify({ error: 'Invalid JSON payload format: ' + err.message }, null, 2));
                setIsTesting(false);
                return;
            }

            const res = await fetch(selectedEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Api-Key': apiKeyInput,
                },
                body: JSON.stringify(parsedBody),
            });

            const data = await res.json();
            setTestResponse(JSON.stringify(data, null, 2));
        } catch (err: any) {
            setTestResponse(JSON.stringify({ error: err.message || 'Request failed' }, null, 2));
        } finally {
            setIsTesting(false);
        }
    };

    return (
        <div className="p-8 space-y-8 max-w-6xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
                <div>
                    <div className="flex items-center gap-2.5 mb-1">
                        <div className="p-2 rounded-lg bg-primary/20 text-primary">
                            <BookOpen className="w-5 h-5" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-extrabold text-foreground tracking-tight">API Reference & Documentation</h1>
                            <p className="text-xs text-muted">
                                Production specifications, contract definitions, authentication guidelines, and interactive playground.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Category Navigator */}
                <div className="flex flex-wrap items-center gap-1.5 bg-card border border-border p-1.5 rounded-xl text-xs">
                    <button
                        onClick={() => setActiveCategory('decisioning')}
                        className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                            activeCategory === 'decisioning'
                                ? 'bg-primary text-white shadow-sm shadow-primary/30'
                                : 'text-muted hover:text-foreground'
                        }`}
                    >
                        <Sparkles className="w-3.5 h-3.5" /> Bank Decisioning
                    </button>
                    <button
                        onClick={() => setActiveCategory('tenants')}
                        className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                            activeCategory === 'tenants'
                                ? 'bg-primary text-white shadow-sm shadow-primary/30'
                                : 'text-muted hover:text-foreground'
                        }`}
                    >
                        <Building2 className="w-3.5 h-3.5" /> Tenants
                    </button>
                    <button
                        onClick={() => setActiveCategory('plugins')}
                        className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                            activeCategory === 'plugins'
                                ? 'bg-primary text-white shadow-sm shadow-primary/30'
                                : 'text-muted hover:text-foreground'
                        }`}
                    >
                        <Cpu className="w-3.5 h-3.5" /> Providers
                    </button>
                    <button
                        onClick={() => setActiveCategory('analytics')}
                        className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                            activeCategory === 'analytics'
                                ? 'bg-primary text-white shadow-sm shadow-primary/30'
                                : 'text-muted hover:text-foreground'
                        }`}
                    >
                        <FileText className="w-3.5 h-3.5" /> Usage Logs
                    </button>
                    <button
                        onClick={() => setActiveCategory('health')}
                        className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                            activeCategory === 'health'
                                ? 'bg-primary text-white shadow-sm shadow-primary/30'
                                : 'text-muted hover:text-foreground'
                        }`}
                    >
                        <Activity className="w-3.5 h-3.5" /> Health
                    </button>
                </div>
            </div>

            {/* Authentication Architecture Callout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-card border border-border rounded-xl p-5 space-y-2.5">
                    <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
                        <Key className="w-4 h-4" /> 1. Bank API Authentication (`X-Api-Key`)
                    </div>
                    <p className="text-xs text-muted leading-relaxed">
                        Banks and financial institutions access all <code className="font-mono text-primary">/v1/analyze*</code> decisioning endpoints using their provisioned API key formatted as <code className="font-mono text-foreground">{'{lookupId}.{secret}'}</code>.
                    </p>
                    <div className="font-mono text-xs bg-background p-2.5 rounded-lg border border-border text-foreground flex items-center justify-between">
                        <span>X-Api-Key: tk_a1B2c3D4e5F6.k7L8m9N0p1Q2...</span>
                    </div>
                </div>

                <div className="bg-card border border-border rounded-xl p-5 space-y-2.5">
                    <div className="flex items-center gap-2 text-success font-bold text-xs uppercase tracking-wider">
                        <ShieldCheck className="w-4 h-4" /> 2. Admin & Gateway Management (`X-Service-Token`)
                    </div>
                    <p className="text-xs text-muted leading-relaxed">
                        Operator management endpoints (<code className="font-mono text-success">/v1/admin/*</code> and <code className="font-mono text-success">/v1/plugins*</code>) require the shared service token.
                    </p>
                    <div className="font-mono text-xs bg-background p-2.5 rounded-lg border border-border text-foreground flex items-center justify-between">
                        <span>X-Service-Token: {SERVICE_TOKEN}</span>
                    </div>
                </div>
            </div>

            {/* CATEGORY 1: Bank Decisioning APIs */}
            {activeCategory === 'decisioning' && (
                <div className="space-y-6">
                    {/* Interactive Live Playground */}
                    <div className="bg-card border border-border rounded-2xl p-6 space-y-5 shadow-sm">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-4">
                            <div>
                                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                                    <Sparkles className="w-4 h-4 text-warning" /> Interactive Decisioning Playground
                                </h3>
                                <p className="text-xs text-muted">Test decisioning models live directly against the running AI Gateway.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => handlePayloadPreset('/v1/analyze/loan-eligibility')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                                        selectedEndpoint === '/v1/analyze/loan-eligibility'
                                            ? 'bg-primary text-white border-primary'
                                            : 'bg-background border-border text-muted hover:text-foreground'
                                    }`}
                                >
                                    Loan Eligibility
                                </button>
                                <button
                                    onClick={() => handlePayloadPreset('/v1/analyze/cashflow-analysis')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                                        selectedEndpoint === '/v1/analyze/cashflow-analysis'
                                            ? 'bg-primary text-white border-primary'
                                            : 'bg-background border-border text-muted hover:text-foreground'
                                    }`}
                                >
                                    Cash Flow Analysis
                                </button>
                                <button
                                    onClick={() => handlePayloadPreset('/v1/analyze')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                                        selectedEndpoint === '/v1/analyze'
                                            ? 'bg-primary text-white border-primary'
                                            : 'bg-background border-border text-muted hover:text-foreground'
                                    }`}
                                >
                                    Generic Template
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-3">
                                <div>
                                    <label className="text-[11px] font-bold text-muted uppercase tracking-wider block mb-1">
                                        Target Route & API Key
                                    </label>
                                    <div className="flex gap-2">
                                        <span className="px-2.5 py-2 bg-background border border-border text-primary font-mono text-xs rounded-lg font-bold">
                                            POST {selectedEndpoint}
                                        </span>
                                    </div>
                                    <input
                                        type="text"
                                        value={apiKeyInput}
                                        onChange={(e) => setApiKeyInput(e.target.value)}
                                        placeholder="Enter Bank X-Api-Key (e.g. tk_a1b2c3.sec_xyz)"
                                        className="mt-2 w-full bg-background border border-border rounded-lg px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus:border-primary"
                                    />
                                </div>

                                <div>
                                    <label className="text-[11px] font-bold text-muted uppercase tracking-wider block mb-1">
                                        Request JSON Body
                                    </label>
                                    <textarea
                                        rows={8}
                                        value={testPayload}
                                        onChange={(e) => setTestPayload(e.target.value)}
                                        className="w-full bg-background border border-border rounded-xl p-3 font-mono text-xs text-foreground focus:outline-none focus:border-primary"
                                    />
                                </div>

                                <button
                                    onClick={handleExecuteTest}
                                    disabled={isTesting}
                                    className="w-full py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-md shadow-primary/20"
                                >
                                    <Send className="w-3.5 h-3.5" /> {isTesting ? 'Analyzing with Model...' : 'Execute Live Assessment'}
                                </button>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[11px] font-bold text-muted uppercase tracking-wider block">
                                    Model Response / Reasoning
                                </label>
                                <div className="h-[285px] bg-background border border-border rounded-xl p-4 overflow-y-auto font-mono text-xs">
                                    {testResponse ? (
                                        <pre className="text-foreground whitespace-pre-wrap leading-relaxed">
                                            {testResponse}
                                        </pre>
                                    ) : (
                                        <div className="h-full flex flex-col items-center justify-center text-muted italic text-center p-4">
                                            <span>Execute a live call to inspect structured JSON output and token accounting.</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Endpoint 1: POST /v1/analyze/loan-eligibility */}
                    <EndpointCard
                        method="POST"
                        path="/v1/analyze/loan-eligibility"
                        title="Dedicated Loan Eligibility Assessment"
                        description="Executes a specialized loan qualification prompt against raw applicant data. Returns structured JSON with qualification boolean, max loan capacity, and credit reasoning."
                        authType="X-Api-Key"
                        curlSnippet={`curl -X POST "http://localhost:8081/v1/analyze/loan-eligibility" \\
  -H "Content-Type: application/json" \\
  -H "X-Api-Key: tk_a1B2c3D4e5F6.k7L8m9N0p1Q2..." \\
  -d '{
    "data": {
      "applicant": {
        "monthlyIncome": 85000,
        "monthlyExpenses": 32000,
        "creditScore": 780,
        "existingEmi": 12000
      }
    }
  }'`}
                        sampleResponse={`{
  "sessionId": "e5c2b3a1-7d84-482a-9f56-0d123456789a",
  "output": {
    "eligible": true,
    "maxLoanAmount": 650000,
    "reasoning": "High credit score (780) and debt-to-income ratio under 40%."
  },
  "parsed": true,
  "provider": "gemini",
  "model": "gemini-1.5-flash",
  "inputTokens": 142,
  "outputTokens": 38,
  "totalTokens": 180
}`}
                        index={1}
                        copiedIndex={copiedIndex}
                        onCopy={copyCode}
                    />

                    {/* Endpoint 2: POST /v1/analyze/cashflow-analysis */}
                    <EndpointCard
                        method="POST"
                        path="/v1/analyze/cashflow-analysis"
                        title="Dedicated Cash Flow Analysis"
                        description="Evaluates transaction and cash flow patterns. Returns net flow, liquidity trends, and financial risk flags."
                        authType="X-Api-Key"
                        curlSnippet={`curl -X POST "http://localhost:8081/v1/analyze/cashflow-analysis" \\
  -H "Content-Type: application/json" \\
  -H "X-Api-Key: tk_a1B2c3D4e5F6.k7L8m9N0p1Q2..." \\
  -d '{
    "data": {
      "monthlyInflow": 120000,
      "monthlyOutflow": 85000,
      "averageBalance": 45000,
      "overdraftCount": 0
    }
  }'`}
                        sampleResponse={`{
  "sessionId": "4a9c8f12-2b34-4c5d-8e9f-a1b2c3d4e5f6",
  "output": {
    "monthlyInflow": 120000,
    "monthlyOutflow": 85000,
    "netCashFlow": 35000,
    "trend": "improving",
    "riskFlags": [],
    "summary": "Positive monthly cash flow with zero overdraft incidents."
  },
  "parsed": true,
  "provider": "openai",
  "model": "gpt-4o-mini",
  "inputTokens": 165,
  "outputTokens": 45,
  "totalTokens": 210
}`}
                        index={2}
                        copiedIndex={copiedIndex}
                        onCopy={copyCode}
                    />

                    {/* Endpoint 3: POST /v1/analyze */}
                    <EndpointCard
                        method="POST"
                        path="/v1/analyze"
                        title="Generic Template Decisioning Engine"
                        description="Runs any operator-configured prompt template by numeric ID against arbitrary applicant or financial payload."
                        authType="X-Api-Key"
                        curlSnippet={`curl -X POST "http://localhost:8081/v1/analyze" \\
  -H "Content-Type: application/json" \\
  -H "X-Api-Key: tk_a1B2c3D4e5F6.k7L8m9N0p1Q2..." \\
  -d '{
    "promptId": 1,
    "data": {
      "monthlyIncome": 75000,
      "creditScore": 740
    }
  }'`}
                        sampleResponse={`{
  "sessionId": "b07fa847-a123-4567-89ab-cdef01234567",
  "output": {
    "eligible": true,
    "maxLoanAmount": 500000,
    "reasoning": "Strong credit profile."
  },
  "parsed": true,
  "provider": "custom:groq-llama",
  "model": "llama-3.3-70b-versatile",
  "inputTokens": 110,
  "outputTokens": 28,
  "totalTokens": 138
}`}
                        index={3}
                        copiedIndex={copiedIndex}
                        onCopy={copyCode}
                    />
                </div>
            )}

            {/* CATEGORY 2: Tenant Management APIs */}
            {activeCategory === 'tenants' && (
                <div className="space-y-6">
                    <EndpointCard
                        method="POST"
                        path="/v1/admin/tenants"
                        title="Provision New Bank Tenant"
                        description="Onboards a new bank tenant, assigns their subscribed AI model plugin, and generates a structured API key returned exactly ONCE."
                        authType="X-Service-Token"
                        curlSnippet={`curl -X POST "http://localhost:8081/v1/admin/tenants" \\
  -H "Content-Type: application/json" \\
  -H "X-Service-Token: ${SERVICE_TOKEN}" \\
  -d '{
    "name": "HDFC Commercial Bank",
    "assignedPluginId": "gemini"
  }'`}
                        sampleResponse={`{
  "id": "7b8a1c92-3d4e-5f6a-7b8c-9d0e1f2a3b4c",
  "name": "HDFC Commercial Bank",
  "rawApiKey": "tk_8f9e0a1b2c3d.sec_948f93018274a019b8c7d6e5f4a3b2c1",
  "apiKeyPrefix": "tk_8f9e0a1b2c3d",
  "assignedPluginId": "gemini",
  "status": "ACTIVE",
  "createdAt": "2026-08-27T10:00:00Z"
}`}
                        index={4}
                        copiedIndex={copiedIndex}
                        onCopy={copyCode}
                    />

                    <EndpointCard
                        method="GET"
                        path="/v1/admin/tenants"
                        title="List All Provisioned Tenants"
                        description="Retrieves summaries of all tenants with status and assigned providers. Secrets and raw hashes are never exposed."
                        authType="X-Service-Token"
                        curlSnippet={`curl -X GET "http://localhost:8081/v1/admin/tenants" \\
  -H "X-Service-Token: ${SERVICE_TOKEN}"`}
                        sampleResponse={`[
  {
    "id": "7b8a1c92-3d4e-5f6a-7b8c-9d0e1f2a3b4c",
    "name": "HDFC Commercial Bank",
    "apiKeyPrefix": "tk_8f9e0a1b2c3d",
    "assignedPluginId": "gemini",
    "status": "ACTIVE",
    "createdAt": "2026-08-27T10:00:00Z"
  }
]`}
                        index={5}
                        copiedIndex={copiedIndex}
                        onCopy={copyCode}
                    />

                    <EndpointCard
                        method="POST"
                        path="/v1/admin/tenants/{id}/rotate-key"
                        title="Rotate Tenant API Key"
                        description="Generates a new API key pair for an existing tenant and returns the raw secret once. The old key is invalidated immediately."
                        authType="X-Service-Token"
                        curlSnippet={`curl -X POST "http://localhost:8081/v1/admin/tenants/7b8a1c92-3d4e-5f6a-7b8c-9d0e1f2a3b4c/rotate-key" \\
  -H "X-Service-Token: ${SERVICE_TOKEN}"`}
                        sampleResponse={`{
  "id": "7b8a1c92-3d4e-5f6a-7b8c-9d0e1f2a3b4c",
  "name": "HDFC Commercial Bank",
  "rawApiKey": "tk_1a2b3c4d5e6f.sec_new_rotated_key_77889900",
  "apiKeyPrefix": "tk_1a2b3c4d5e6f",
  "assignedPluginId": "gemini",
  "status": "ACTIVE",
  "createdAt": "2026-08-27T10:00:00Z"
}`}
                        index={6}
                        copiedIndex={copiedIndex}
                        onCopy={copyCode}
                    />
                </div>
            )}

            {/* CATEGORY 3: Provider & Plugin Management APIs */}
            {activeCategory === 'plugins' && (
                <div className="space-y-6">
                    <EndpointCard
                        method="GET"
                        path="/v1/plugins"
                        title="List Installed Plugins & Manifests"
                        description="Returns all registered AI provider adapters (built-in and custom database instances) and their readiness configuration status."
                        authType="X-Service-Token"
                        curlSnippet={`curl -X GET "http://localhost:8081/v1/plugins" \\
  -H "X-Service-Token: ${SERVICE_TOKEN}"`}
                        sampleResponse={`[
  {
    "id": "gemini",
    "name": "Google Gemini (Built-in)",
    "description": "Native Gemini 1.5 Flash adapter",
    "configured": true,
    "model": "gemini-1.5-flash"
  },
  {
    "id": "custom:groq-llama",
    "name": "Groq Llama 3.3 (Custom)",
    "description": "High-throughput inference on Groq",
    "configured": true,
    "model": "llama-3.3-70b-versatile"
  }
]`}
                        index={7}
                        copiedIndex={copiedIndex}
                        onCopy={copyCode}
                    />

                    <EndpointCard
                        method="POST"
                        path="/v1/plugins/custom"
                        title="Register Custom REST Provider Instance"
                        description="Dynamically registers any OpenAI-compatible or custom REST endpoint without code redeployment. API keys are encrypted into local AES-256-GCM vault."
                        authType="X-Service-Token"
                        curlSnippet={`curl -X POST "http://localhost:8081/v1/plugins/custom" \\
  -H "Content-Type: application/json" \\
  -H "X-Service-Token: ${SERVICE_TOKEN}" \\
  -d '{
    "instanceKey": "deepseek-v3",
    "displayName": "DeepSeek V3 Chat",
    "requestFormat": "OPENAI_CHAT_COMPLETIONS",
    "baseUrl": "https://api.deepseek.com/v1",
    "model": "deepseek-chat",
    "apiKey": "sk-your-vaulted-key",
    "inputPricePer1k": 0.00014,
    "outputPricePer1k": 0.00028
  }'`}
                        sampleResponse={`{
  "id": "9a8b7c6d-5e4f-3a2b-1c0d-e9f8a7b6c5d4",
  "instanceKey": "deepseek-v3",
  "displayName": "DeepSeek V3 Chat",
  "requestFormat": "OPENAI_CHAT_COMPLETIONS",
  "baseUrl": "https://api.deepseek.com/v1",
  "model": "deepseek-chat",
  "inputPricePer1k": 0.000140,
  "outputPricePer1k": 0.000280,
  "enabled": true
}`}
                        index={8}
                        copiedIndex={copiedIndex}
                        onCopy={copyCode}
                    />

                    <EndpointCard
                        method="POST"
                        path="/v1/plugins/test-draft"
                        title="Pre-Flight Draft Provider Connectivity Test"
                        description="Tests connectivity and token generation for an unpersisted draft configuration. Validates endpoints before committing them to production."
                        authType="X-Service-Token"
                        curlSnippet={`curl -X POST "http://localhost:8081/v1/plugins/test-draft" \\
  -H "Content-Type: application/json" \\
  -H "X-Service-Token: ${SERVICE_TOKEN}" \\
  -d '{
    "instanceKey": "temp-test",
    "requestFormat": "OPENAI_CHAT_COMPLETIONS",
    "baseUrl": "https://api.groq.com/openai/v1",
    "model": "llama-3.3-70b-versatile",
    "apiKey": "gsk_test_key"
  }'`}
                        sampleResponse={`{
  "pluginId": "temp-test",
  "success": true,
  "latencyMs": 284,
  "sampleOutput": "Connectivity test successful."
}`}
                        index={9}
                        copiedIndex={copiedIndex}
                        onCopy={copyCode}
                    />
                </div>
            )}

            {/* CATEGORY 4: Analytics & Usage Audit APIs */}
            {activeCategory === 'analytics' && (
                <div className="space-y-6">
                    <EndpointCard
                        method="GET"
                        path="/v1/admin/usage-logs"
                        title="Retrieve Auditable AI Usage & Cost Logs"
                        description="Returns all logged decisioning requests with token counts, call-time calculated pricing, raw input data, and full AI response reasoning."
                        authType="X-Service-Token"
                        curlSnippet={`curl -X GET "http://localhost:8081/v1/admin/usage-logs" \\
  -H "X-Service-Token: ${SERVICE_TOKEN}"`}
                        sampleResponse={`[
  {
    "id": "e5c2b3a1-7d84-482a-9f56-0d123456789a",
    "tenantId": "7b8a1c92-3d4e-5f6a-7b8c-9d0e1f2a3b4c",
    "tenantName": "HDFC Commercial Bank",
    "provider": "gemini",
    "model": "gemini-1.5-flash",
    "inputTokens": 142,
    "outputTokens": 38,
    "totalTokens": 180,
    "inputCost": 0.000071,
    "outputCost": 0.000038,
    "totalCost": 0.000109,
    "requestData": "{\\"applicant\\":{\\"monthlyIncome\\":85000}}",
    "responseData": "{\\"eligible\\":true,\\"maxLoanAmount\\":650000}",
    "status": "success",
    "createdAt": "2026-08-27T10:15:30Z"
  }
]`}
                        index={10}
                        copiedIndex={copiedIndex}
                        onCopy={copyCode}
                    />

                    <EndpointCard
                        method="GET"
                        path="/v1/admin/metrics"
                        title="Executive Dashboard KPI Metrics"
                        description="Returns computed platform analytics including total calls, active sessions, 24-hour hourly distributions, and provider token breakdowns."
                        authType="X-Service-Token"
                        curlSnippet={`curl -X GET "http://localhost:8081/v1/admin/metrics" \\
  -H "X-Service-Token: ${SERVICE_TOKEN}"`}
                        sampleResponse={`{
  "totalRequests": 1250,
  "activeUsers": 12,
  "activeTenantSessions": 1250,
  "totalTokens": 284000,
  "successRate": 99.4,
  "errorRate": 0.6,
  "totalCostUsd": 1.428500,
  "providerTokens": {
    "gemini": 180000,
    "openai": 104000
  }
}`}
                        index={11}
                        copiedIndex={copiedIndex}
                        onCopy={copyCode}
                    />
                </div>
            )}

            {/* CATEGORY 5: Health & System APIs */}
            {activeCategory === 'health' && (
                <div className="space-y-6">
                    <EndpointCard
                        method="GET"
                        path="/health"
                        title="Gateway Health & Liveness Probe"
                        description="Unauthenticated public health probe for load balancers, orchestrators, and uptime monitors."
                        authType="Public (No Auth)"
                        curlSnippet={`curl -X GET "http://localhost:8081/health"`}
                        sampleResponse={`{
  "status": "UP",
  "service": "ai-gateway",
  "timestamp": 1787827200000
}`}
                        index={12}
                        copiedIndex={copiedIndex}
                        onCopy={copyCode}
                    />
                </div>
            )}
        </div>
    );
}

interface EndpointCardProps {
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    path: string;
    title: string;
    description: string;
    authType: string;
    curlSnippet: string;
    sampleResponse: string;
    index: number;
    copiedIndex: number | null;
    onCopy: (code: string, idx: number) => void;
}

function EndpointCard({
    method,
    path,
    title,
    description,
    authType,
    curlSnippet,
    sampleResponse,
    index,
    copiedIndex,
    onCopy,
}: EndpointCardProps) {
    const [viewMode, setViewMode] = useState<'curl' | 'response'>('curl');

    const methodColor = {
        GET: 'bg-primary/20 text-primary',
        POST: 'bg-success/20 text-success',
        PUT: 'bg-warning/20 text-warning',
        DELETE: 'bg-danger/20 text-danger',
    }[method];

    return (
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm hover:border-primary/40 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-3">
                    <span className={`px-2.5 py-1 font-mono font-extrabold text-xs rounded-lg ${methodColor}`}>
                        {method}
                    </span>
                    <span className="font-mono text-foreground font-bold text-sm">{path}</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-background border border-border text-muted">
                        {authType}
                    </span>
                </div>
            </div>

            <div>
                <h4 className="text-sm font-bold text-foreground mb-1">{title}</h4>
                <p className="text-xs text-muted leading-relaxed">{description}</p>
            </div>

            {/* Code / Response Switcher */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setViewMode('curl')}
                            className={`text-xs font-bold uppercase tracking-wider px-2 py-1 rounded-md transition-colors ${
                                viewMode === 'curl' ? 'bg-primary/10 text-primary' : 'text-muted hover:text-foreground'
                            }`}
                        >
                            cURL Example
                        </button>
                        <button
                            onClick={() => setViewMode('response')}
                            className={`text-xs font-bold uppercase tracking-wider px-2 py-1 rounded-md transition-colors ${
                                viewMode === 'response' ? 'bg-primary/10 text-primary' : 'text-muted hover:text-foreground'
                            }`}
                        >
                            Response (200 OK)
                        </button>
                    </div>

                    <button
                        onClick={() => onCopy(viewMode === 'curl' ? curlSnippet : sampleResponse, index)}
                        className="text-xs text-muted hover:text-foreground flex items-center gap-1 transition-colors"
                    >
                        {copiedIndex === index ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedIndex === index ? 'Copied!' : 'Copy'}
                    </button>
                </div>

                <pre className="bg-background border border-border p-4 rounded-xl font-mono text-xs text-foreground overflow-x-auto whitespace-pre leading-relaxed">
                    {viewMode === 'curl' ? curlSnippet : sampleResponse}
                </pre>
            </div>
        </div>
    );
}
