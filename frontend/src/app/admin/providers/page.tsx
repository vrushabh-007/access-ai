'use client';

import React, { useState, useEffect } from 'react';
import { usePluginStore } from '../../../store/pluginStore';
import { CustomPluginInstance } from '../../../types';
import { CreateCustomPluginPayload, pluginService } from '../../../services/plugin.service';
import { StatusBadge } from '../../../components/common/StatusBadge';
import {
  Cpu, Plus, Trash2, Zap, ShieldCheck, AlertCircle, RefreshCw,
  X, Loader2, CheckCircle2, WifiOff, AlertTriangle,
} from 'lucide-react';
import { formatDate } from '../../../utils/formatters';

const BLANK_FORM: CreateCustomPluginPayload = {
  instanceKey: '',
  displayName: '',
  requestFormat: 'OPENAI_CHAT_COMPLETIONS',
  baseUrl: '',
  model: '',
  apiKey: '',
  timeoutSeconds: 30,
  inputPricePer1k: 0.0015,
  outputPricePer1k: 0.0020,
  createdBy: '',
};

interface TestResult {
  instanceKey: string;
  success: boolean;
  latencyMs: number;
  sampleOutput?: string;
  errorMessage?: string;
}

export default function CustomProvidersPage() {
  const {
    customInstances,
    isLoadingCustom,
    loadCustomInstances,
    createCustomInstance,
    deleteCustomInstance,
  } = usePluginStore();

  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CreateCustomPluginPayload>(BLANK_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatusText, setSubmitStatusText] = useState<string>('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Connectivity test state — keyed by instanceKey
  const [testingKey, setTestingKey] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, TestResult>>({});

  // Load real instances from GET /v1/plugins/custom on mount
  useEffect(() => {
    loadCustomInstances();
  }, [loadCustomInstances]);

  const handleDelete = async (instanceKey: string) => {
    setDeleteError(null);
    try {
      await deleteCustomInstance(instanceKey);
      // Clear any stored test result for the deleted plugin
      setTestResults((prev) => {
        const next = { ...prev };
        delete next[instanceKey];
        return next;
      });
    } catch (err: any) {
      setDeleteError(err.message || 'Cannot delete active plugin instance.');
    }
  };

  const handleFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === 'timeoutSeconds'
        ? (value === '' ? undefined : Number(value))
        : name === 'inputPricePer1k' || name === 'outputPricePer1k'
          ? (value === '' ? undefined : Number(value))
          : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSuccessBanner(null);
    setIsSubmitting(true);
    setSubmitStatusText('Testing provider connectivity...');

    const payload: CreateCustomPluginPayload = {
      ...form,
      inputPricePer1k: form.inputPricePer1k != null ? Number(form.inputPricePer1k) : 0,
      outputPricePer1k: form.outputPricePer1k != null ? Number(form.outputPricePer1k) : 0,
      apiKey: form.apiKey?.trim() || undefined,
      createdBy: form.createdBy?.trim() || undefined,
    };

    try {
      // 1. Automatically test connectivity BEFORE adding the plugin
      const testResult = await pluginService.testDraftPlugin(payload);

      if (!testResult.success) {
        // Test failed — reject addition, keep form open, and instruct user to fix configuration
        setSubmitError(
          testResult.errorMessage ||
          'Connection failed. Please check the Base URL, Model Identifier, or API Key and configure correctly before adding.'
        );
        setIsSubmitting(false);
        setSubmitStatusText('');
        return;
      }

      // 2. Test passed — persist the new plugin
      setSubmitStatusText(`Connection verified (${testResult.latencyMs}ms)! Registering provider...`);
      await createCustomInstance(payload);

      const createdKey = form.instanceKey;
      setTestResults((prev) => ({
        ...prev,
        [createdKey]: { instanceKey: createdKey, ...testResult },
      }));

      setSuccessBanner(
        `Provider "${payload.displayName}" passed connectivity test (${testResult.latencyMs}ms latency) and was successfully registered.`
      );
      setForm(BLANK_FORM);
      setShowForm(false);
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to register custom provider.');
    } finally {
      setIsSubmitting(false);
      setSubmitStatusText('');
    }
  };

  const runTestForKey = async (instanceKey: string) => {
    setTestingKey(instanceKey);
    try {
      const result = await pluginService.testPlugin(`custom:${instanceKey}`);
      setTestResults((prev) => ({ ...prev, [instanceKey]: { instanceKey, ...result } }));
    } catch (err: any) {
      setTestResults((prev) => ({
        ...prev,
        [instanceKey]: {
          instanceKey,
          success: false,
          latencyMs: 0,
          errorMessage: err.message || 'Test request failed.',
        },
      }));
    } finally {
      setTestingKey(null);
    }
  };

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Cpu className="w-5 h-5 text-primary" />
            <h1 className="text-2xl font-extrabold text-foreground tracking-tight">Custom Provider Instances</h1>
          </div>
          <p className="text-xs text-muted">
            Register your own REST AI providers. Every new provider is automatically tested for connectivity.
            If testing fails, you will be prompted to adjust the configuration before it can be added.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-refresh-custom-instances"
            onClick={() => loadCustomInstances()}
            disabled={isLoadingCustom}
            className="p-2.5 bg-card-hover border border-border hover:border-muted text-foreground text-xs rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50"
            title="Refresh custom instances"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingCustom ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            id="btn-toggle-create-form"
            onClick={() => { setShowForm((v) => !v); setSubmitError(null); }}
            className="px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 shadow-md shadow-primary/20"
          >
            {showForm ? <><X className="w-4 h-4" /> Cancel</> : <><Plus className="w-4 h-4" /> Register New Provider</>}
          </button>
        </div>
      </div>

      {/* Success banner */}
      {successBanner && (
        <div className="p-4 bg-success/15 border border-success/30 rounded-xl text-xs text-success flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button onClick={() => setSuccessBanner(null)} className="p-1 hover:bg-success/20 rounded">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Inline create form */}
      {showForm && (
        <div className="bg-card border border-primary/40 rounded-2xl p-6 shadow-lg shadow-primary/5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" /> Register New Custom Provider
            </h2>
            <span className="text-[11px] text-muted flex items-center gap-1">
              <Zap className="w-3 h-3 text-warning" /> Auto-validated before adding
            </span>
          </div>

          {/* Validation failure warning */}
          {submitError && (
            <div className="p-4 bg-danger/10 border border-danger/30 rounded-xl text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-danger">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Connectivity Test Failed — Provider Not Added</span>
              </div>
              <p className="text-danger/90 font-mono text-[11px] bg-danger/5 p-2 rounded border border-danger/20">
                {submitError}
              </p>
              <p className="text-muted text-[11px]">
                Please review and correct the <strong>Base URL</strong>, <strong>Model Identifier</strong>, or <strong>API Key</strong> below, then click &ldquo;Test & Add Provider&rdquo; again.
              </p>
            </div>
          )}

          <form id="form-create-custom-instance" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor="field-instanceKey">
                Instance Key <span className="text-danger">*</span>
              </label>
              <input
                id="field-instanceKey"
                name="instanceKey"
                required
                value={form.instanceKey}
                onChange={handleFormChange}
                placeholder="e.g. deepseek-v3"
                className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor="field-displayName">
                Display Name <span className="text-danger">*</span>
              </label>
              <input
                id="field-displayName"
                name="displayName"
                required
                value={form.displayName}
                onChange={handleFormChange}
                placeholder="e.g. DeepSeek V3 (Custom HTTP)"
                className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor="field-requestFormat">
                Request Format <span className="text-danger">*</span>
              </label>
              <select
                id="field-requestFormat"
                name="requestFormat"
                value={form.requestFormat}
                onChange={handleFormChange}
                className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
              >
                <option value="OPENAI_CHAT_COMPLETIONS">OPENAI_CHAT_COMPLETIONS</option>
                <option value="CUSTOM_JSON_PATH">CUSTOM_JSON_PATH</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor="field-baseUrl">
                Base URL <span className="text-danger">*</span>
              </label>
              <input
                id="field-baseUrl"
                name="baseUrl"
                required
                type="url"
                value={form.baseUrl}
                onChange={handleFormChange}
                placeholder="https://api.deepseek.com/v1"
                className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor="field-model">
                Model Identifier <span className="text-danger">*</span>
              </label>
              <input
                id="field-model"
                name="model"
                required
                value={form.model}
                onChange={handleFormChange}
                placeholder="e.g. deepseek-chat"
                className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor="field-apiKey">
                API Key <span className="text-muted font-normal">(written to vault)</span>
              </label>
              <input
                id="field-apiKey"
                name="apiKey"
                type="password"
                value={form.apiKey}
                onChange={handleFormChange}
                placeholder="sk-••••••••"
                className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              />
            </div>

            {/* Input Token Cost */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor="field-inputPricePer1k">
                Input Token Cost ($ / 1k tokens)
              </label>
              <input
                id="field-inputPricePer1k"
                name="inputPricePer1k"
                type="number"
                step="0.000001"
                min="0"
                value={form.inputPricePer1k ?? ''}
                onChange={handleFormChange}
                placeholder="0.001500"
                className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              />
            </div>

            {/* Output Token Cost */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor="field-outputPricePer1k">
                Output Token Cost ($ / 1k tokens)
              </label>
              <input
                id="field-outputPricePer1k"
                name="outputPricePer1k"
                type="number"
                step="0.000001"
                min="0"
                value={form.outputPricePer1k ?? ''}
                onChange={handleFormChange}
                placeholder="0.002000"
                className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor="field-timeoutSeconds">
                Timeout (seconds)
              </label>
              <input
                id="field-timeoutSeconds"
                name="timeoutSeconds"
                type="number"
                min={5}
                max={300}
                value={form.timeoutSeconds}
                onChange={handleFormChange}
                className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor="field-createdBy">
                Created By
              </label>
              <input
                id="field-createdBy"
                name="createdBy"
                value={form.createdBy}
                onChange={handleFormChange}
                placeholder="e.g. admin@unacores.com"
                className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-3 pt-2">
              <button
                id="btn-submit-create-instance"
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{submitStatusText || 'Testing & Registering…'}</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5 text-warning" />
                    <span>Test & Add Provider</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setSubmitError(null); }}
                className="px-4 py-2 bg-card-hover border border-border text-foreground text-xs font-medium rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteError && (
        <div className="p-4 bg-danger/15 border border-danger/30 rounded-xl text-xs text-danger flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Instances list */}
      <div className="space-y-4">
        {isLoadingCustom && customInstances.length === 0 ? (
          <div className="bg-card border border-border rounded-xl p-12 text-center text-muted flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
            <span className="text-xs">Loading custom provider instances…</span>
          </div>
        ) : customInstances.length === 0 ? (
          <div className="bg-card border border-border rounded-xl p-12 text-center text-muted">
            <Cpu className="w-8 h-8 text-primary mx-auto mb-3 opacity-50" />
            <h3 className="text-sm font-bold text-foreground mb-1">No Custom Instances Registered</h3>
            <p className="text-xs max-w-md mx-auto mb-4">
              Click <strong className="text-foreground">Register New Provider</strong> above to add an OpenAI-compatible REST endpoint
              (e.g. DeepSeek, Together AI, Azure OpenAI, Groq). Connectivity is validated automatically prior to saving.
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-lg"
            >
              Add First Provider
            </button>
          </div>
        ) : (
          customInstances.map((inst: CustomPluginInstance) => {
            const testResult = testResults[inst.instanceKey];
            const isTesting = testingKey === inst.instanceKey;

            return (
              <div
                key={inst.id}
                className="bg-card border border-border rounded-2xl p-6 transition-all hover:border-primary/40 shadow-sm space-y-4"
              >
                {/* Instance header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-extrabold text-foreground text-base">{inst.displayName}</h3>
                      <span className="px-2 py-0.5 rounded bg-primary/20 text-primary font-mono text-[10px] font-bold">
                        custom:{inst.instanceKey}
                      </span>
                      <StatusBadge status={inst.enabled ? 'active' : 'disabled'} />
                    </div>
                    <p className="text-xs font-mono text-muted mt-1">{inst.baseUrl}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      id={`btn-test-${inst.instanceKey}`}
                      onClick={() => runTestForKey(inst.instanceKey)}
                      disabled={isTesting}
                      className="px-3 py-1.5 bg-card-hover border border-border hover:border-primary/50 disabled:opacity-50 text-foreground text-xs font-medium rounded-lg transition-colors flex items-center gap-1"
                    >
                      {isTesting
                        ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Testing…</>
                        : <><Zap className="w-3.5 h-3.5 text-warning" /> Test Connectivity</>
                      }
                    </button>
                    <button
                      id={`btn-delete-${inst.instanceKey}`}
                      onClick={() => handleDelete(inst.instanceKey)}
                      className="p-2 border border-border hover:border-danger text-muted hover:text-danger rounded-lg transition-colors"
                      title="Delete Instance"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Connectivity test result banner */}
                {(isTesting || testResult) && (
                  <div className={`rounded-xl px-4 py-3 text-xs flex items-start gap-3 ${isTesting
                    ? 'bg-primary/10 border border-primary/30 text-muted'
                    : testResult?.success
                      ? 'bg-success/10 border border-success/30 text-success'
                      : 'bg-danger/10 border border-danger/30 text-danger'
                    }`}>
                    {isTesting && <Loader2 className="w-4 h-4 animate-spin shrink-0 mt-0.5" />}
                    {!isTesting && testResult?.success && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />}
                    {!isTesting && testResult && !testResult.success && <WifiOff className="w-4 h-4 shrink-0 mt-0.5" />}
                    <div className="space-y-0.5">
                      {isTesting && <span>Running connectivity test against <code className="font-mono">{inst.baseUrl}</code>…</span>}
                      {!isTesting && testResult?.success && (
                        <>
                          <span className="font-semibold">Connection successful</span>
                          <span className="block text-success/70">
                            Latency: {testResult.latencyMs} ms
                            {testResult.sampleOutput && ` · Sample: "${testResult.sampleOutput.slice(0, 60)}…"`}
                          </span>
                        </>
                      )}
                      {!isTesting && testResult && !testResult.success && (
                        <>
                          <span className="font-semibold">Connection failed</span>
                          <span className="block text-danger/70">{testResult.errorMessage}</span>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Detail grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-8 gap-5 text-xs">
                  <div className="col-span-2 sm:col-span-2 lg:col-span-2 min-w-0">
                    <span className="text-muted block text-[11px]">Request Format</span>
                    <span className="font-mono text-foreground font-semibold break-words">{inst.requestFormat}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-muted block text-[11px]">Model Identifier</span>
                    <span className="font-mono text-foreground font-semibold break-words">{inst.model}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-muted block text-[11px]">Input Token Cost</span>
                    <span className="font-mono text-success font-semibold whitespace-nowrap">
                      ${inst.inputPricePer1k != null ? Number(inst.inputPricePer1k).toFixed(6) : '0.000000'} / 1k
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-muted block text-[11px]">Output Token Cost</span>
                    <span className="font-mono text-success font-semibold whitespace-nowrap">
                      ${inst.outputPricePer1k != null ? Number(inst.outputPricePer1k).toFixed(6) : '0.000000'} / 1k
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-muted block text-[11px]">Timeout</span>
                    <span className="font-mono text-foreground font-semibold">{inst.timeoutSeconds ?? 30}s</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-muted block text-[11px]">API Key</span>
                    <span className="font-mono text-success flex items-center gap-1 font-semibold">
                      <ShieldCheck className="w-3 h-3 shrink-0" /> Vaulted
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-muted block text-[11px]">Created At</span>
                    <span className="text-foreground whitespace-nowrap">{formatDate(inst.createdAt)}</span>
                  </div>
                </div>

                {(inst.createdBy || inst.updatedAt) && (
                  <div className="flex flex-wrap gap-4 text-[11px] text-muted pt-1 border-t border-border">
                    {inst.createdBy && <span>Created by: <span className="text-foreground">{inst.createdBy}</span></span>}
                    {inst.updatedAt && <span>Last updated: <span className="text-foreground">{formatDate(inst.updatedAt)}</span></span>}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
