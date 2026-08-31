'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePluginStore } from '../../../store/pluginStore';
import { useUiStore } from '../../../store/uiStore';
import { CustomPluginInstance } from '../../../types';
import { ProviderCard } from '../../../components/common/ProviderCard';
import { PluginManifest } from '../../../types';
import { Puzzle, Plus, RefreshCw, ShieldCheck, Loader2, X, Settings2, AlertCircle } from 'lucide-react';
import { getGatewayUserMessage } from '../../../services/api';
import { CreateCustomPluginPayload, pluginService } from '../../../services/plugin.service';
import { formatDate } from '../../../utils/formatters';

/**
 * Maps a CustomPluginInstance to PluginManifest so ProviderCard can render it.
 */
function toManifest(inst: CustomPluginInstance): PluginManifest {
    const id = `custom:${inst.instanceKey}`;
    return {
        id,
        displayName: inst.displayName,
        requiredConfigFields: ['baseUrl', 'model'],
        configured: inst.enabled,
        description: `${inst.requestFormat} · ${inst.baseUrl} · model: ${inst.model}`,
    };
}

function EditPluginPanel({
    inst,
    onSave,
    onClose,
    isSaving,
    saveError,
}: {
    inst: CustomPluginInstance;
    onSave: (key: string, payload: Partial<CreateCustomPluginPayload>) => Promise<void>;
    onClose: () => void;
    isSaving: boolean;
    saveError: string | null;
}) {
    const [form, setForm] = useState<Partial<CreateCustomPluginPayload>>({
        displayName: inst.displayName,
        baseUrl: inst.baseUrl,
        model: inst.model,
        apiKey: '',
        timeoutSeconds: inst.timeoutSeconds ?? 30,
        inputPricePer1k: inst.inputPricePer1k ?? 0,
        outputPricePer1k: inst.outputPricePer1k ?? 0,
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setForm((prev) => ({
            ...prev,
            [name]: name === 'timeoutSeconds' || name === 'inputPricePer1k' || name === 'outputPricePer1k'
                ? (value === '' ? undefined : Number(value))
                : value,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const payload: Partial<CreateCustomPluginPayload> = { ...form };
        // Only send apiKey if the user filled it in — blank means "leave unchanged"
        if (!payload.apiKey?.trim()) {
            delete payload.apiKey;
        }
        await onSave(inst.instanceKey, payload);
    };

    return (
        <div className="bg-card border border-primary/40 rounded-2xl p-6 shadow-lg shadow-primary/5 mb-2">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Settings2 className="w-4 h-4 text-primary" /> Editing: <span className="font-mono text-primary">{inst.instanceKey}</span>
                </h2>
                <button
                    onClick={onClose}
                    className="p-1.5 rounded-lg hover:bg-card-hover text-muted hover:text-foreground transition-colors"
                    title="Close editor"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor={`edit-displayName-${inst.instanceKey}`}>
                        Display Name <span className="text-danger">*</span>
                    </label>
                    <input
                        id={`edit-displayName-${inst.instanceKey}`}
                        name="displayName"
                        required
                        value={form.displayName ?? ''}
                        onChange={handleChange}
                        className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
                    />
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor={`edit-baseUrl-${inst.instanceKey}`}>
                        Base URL <span className="text-danger">*</span>
                    </label>
                    <input
                        id={`edit-baseUrl-${inst.instanceKey}`}
                        name="baseUrl"
                        required
                        type="url"
                        value={form.baseUrl ?? ''}
                        onChange={handleChange}
                        className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                    />
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor={`edit-model-${inst.instanceKey}`}>
                        Model Identifier <span className="text-danger">*</span>
                    </label>
                    <input
                        id={`edit-model-${inst.instanceKey}`}
                        name="model"
                        required
                        value={form.model ?? ''}
                        onChange={handleChange}
                        className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                    />
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor={`edit-apiKey-${inst.instanceKey}`}>
                        New API Key <span className="text-muted font-normal">(leave blank to keep existing)</span>
                    </label>
                    <input
                        id={`edit-apiKey-${inst.instanceKey}`}
                        name="apiKey"
                        type="password"
                        value={form.apiKey ?? ''}
                        onChange={handleChange}
                        placeholder="sk-•••••• (blank = unchanged)"
                        className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                    />
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor={`edit-inputPricePer1k-${inst.instanceKey}`}>
                        Input Token Cost ($ / 1k)
                    </label>
                    <input
                        id={`edit-inputPricePer1k-${inst.instanceKey}`}
                        name="inputPricePer1k"
                        type="number"
                        step="0.000001"
                        min="0"
                        value={form.inputPricePer1k ?? ''}
                        onChange={handleChange}
                        className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                    />
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor={`edit-outputPricePer1k-${inst.instanceKey}`}>
                        Output Token Cost ($ / 1k)
                    </label>
                    <input
                        id={`edit-outputPricePer1k-${inst.instanceKey}`}
                        name="outputPricePer1k"
                        type="number"
                        step="0.000001"
                        min="0"
                        value={form.outputPricePer1k ?? ''}
                        onChange={handleChange}
                        className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                    />
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-muted font-semibold uppercase tracking-wider" htmlFor={`edit-timeoutSeconds-${inst.instanceKey}`}>
                        Timeout (seconds)
                    </label>
                    <input
                        id={`edit-timeoutSeconds-${inst.instanceKey}`}
                        name="timeoutSeconds"
                        type="number"
                        min={5}
                        max={300}
                        value={form.timeoutSeconds ?? 30}
                        onChange={handleChange}
                        className="bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
                    />
                </div>

                <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-3 pt-2">
                    <button
                        id={`btn-save-edit-${inst.instanceKey}`}
                        type="submit"
                        disabled={isSaving}
                        className="px-5 py-2 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2"
                    >
                        {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {isSaving ? 'Saving…' : 'Save Changes'}
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 bg-card-hover border border-border text-foreground text-xs font-medium rounded-lg transition-colors"
                    >
                        Cancel
                    </button>
                    {saveError && (
                        <span className="text-xs text-danger flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {saveError}
                        </span>
                    )}
                </div>
            </form>
        </div>
    );
}

export default function PluginManagementPage() {
    const {
        customInstances,
        isLoading,
        isLoadingCustom,
        loadPlugins,
        loadCustomInstances,
        updateCustomInstance,
        deleteCustomInstance,
    } = usePluginStore();
    const { setTestModalOpen } = useUiStore();

    const [editingKey, setEditingKey] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    // Load both lists on mount so the page reflects real backend state immediately
    useEffect(() => {
        loadPlugins();
        loadCustomInstances();
    }, [loadPlugins, loadCustomInstances]);

    const handleRefresh = () => {
        loadPlugins();
        loadCustomInstances();
    };

    const handleEdit = (instanceKey: string) => {
        setSaveError(null);
        setEditingKey((prev) => (prev === instanceKey ? null : instanceKey));
    };

    const handleSave = async (instanceKey: string, payload: Partial<CreateCustomPluginPayload>) => {
        setSaveError(null);
        setIsSaving(true);
        try {
            const inst = customInstances.find((i) => i.instanceKey === instanceKey);
            if (inst) {
                const fullPayload: CreateCustomPluginPayload = {
                    instanceKey,
                    displayName: payload.displayName || inst.displayName,
                    requestFormat: (payload.requestFormat || inst.requestFormat) as any,
                    baseUrl: payload.baseUrl || inst.baseUrl,
                    model: payload.model || inst.model,
                    apiKey: payload.apiKey,
                    authHeaderName: payload.authHeaderName || inst.authHeaderName,
                    authHeaderValueTemplate: payload.authHeaderValueTemplate || inst.authHeaderValueTemplate,
                    extraHeadersJson: payload.extraHeadersJson || inst.extraHeadersJson,
                    requestTemplateJson: payload.requestTemplateJson || inst.requestTemplateJson,
                    responseTextPath: payload.responseTextPath || inst.responseTextPath,
                    responseInputTokensPath: payload.responseInputTokensPath || inst.responseInputTokensPath,
                    responseOutputTokensPath: payload.responseOutputTokensPath || inst.responseOutputTokensPath,
                    timeoutSeconds: payload.timeoutSeconds ?? inst.timeoutSeconds,
                    inputPricePer1k: payload.inputPricePer1k ?? inst.inputPricePer1k,
                    outputPricePer1k: payload.outputPricePer1k ?? inst.outputPricePer1k,
                };

                // If apiKey is not provided in update, test the existing plugin instance directly
                if (payload.apiKey && payload.apiKey.trim()) {
                    const testRes = await pluginService.testDraftPlugin(fullPayload);
                    if (!testRes.success) {
                        setSaveError(
                            `Connectivity test failed: ${testRes.errorMessage || 'Unknown error'}. Please configure the provider correctly before saving.`
                        );
                        setIsSaving(false);
                        return;
                    }
                }
            }

            await updateCustomInstance(instanceKey, payload);
            setEditingKey(null);
        } catch (err: any) {
            setSaveError(err.message || 'Failed to save changes.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (instanceKey: string) => {
        try {
            await deleteCustomInstance(instanceKey);
            if (editingKey === instanceKey) {
                setEditingKey(null);
            }
        } catch (error: any) {
            window.alert(getGatewayUserMessage(error));
        }
    };

    const isRefreshing = isLoading || isLoadingCustom;

    return (
        <div className="p-8 space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <Puzzle className="w-5 h-5 text-primary" />
                        <h1 className="text-2xl font-extrabold text-foreground tracking-tight">Plugin Management Console</h1>
                    </div>
                    <p className="text-xs text-muted">
                        All registered AI provider plugins. Every plugin here is always active — configure or remove them below.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        id="btn-refresh-plugins"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        className="p-2.5 bg-card-hover border border-border hover:border-muted text-foreground text-xs rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50"
                        title="Refresh"
                    >
                        <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} /> Refresh
                    </button>
                    <Link
                        id="btn-add-custom-plugin"
                        href="/admin/providers"
                        className="px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 shadow-md shadow-primary/20"
                    >
                        <Plus className="w-4 h-4" /> Add Custom Plugin
                    </Link>
                </div>
            </div>

            {/* Plugins grid + inline edit */}
            {isRefreshing && customInstances.length === 0 ? (
                <div className="flex items-center justify-center py-20 text-muted gap-3">
                    <Loader2 className="w-5 h-5 text-primary animate-spin" />
                    <span className="text-xs">Loading plugins…</span>
                </div>
            ) : customInstances.length === 0 ? (
                <div className="bg-card border border-border rounded-xl p-16 text-center text-muted">
                    <Puzzle className="w-10 h-10 text-primary mx-auto mb-4 opacity-40" />
                    <h3 className="text-sm font-bold text-foreground mb-2">No Plugins Registered Yet</h3>
                    <p className="text-xs max-w-sm mx-auto mb-6">
                        Click <strong className="text-foreground">Add Custom Plugin</strong> to register your first AI provider.
                        Plugins you add are stored in the local database and persist across restarts.
                    </p>
                    <Link
                        href="/admin/providers"
                        className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 mx-auto shadow-md shadow-primary/20 w-fit"
                    >
                        <Plus className="w-4 h-4" /> Add Your First Plugin
                    </Link>
                </div>
            ) : (
                <div className="space-y-4">
                    {customInstances.map((inst: CustomPluginInstance) => (
                        <div key={inst.id}>
                            {editingKey === inst.instanceKey && (
                                <EditPluginPanel
                                    inst={inst}
                                    onSave={handleSave}
                                    onClose={() => setEditingKey(null)}
                                    isSaving={isSaving}
                                    saveError={saveError}
                                />
                            )}
                            <ProviderCard
                                plugin={toManifest(inst)}
                                onEdit={handleEdit}
                                onTest={(id) => setTestModalOpen(true, id)}
                                onDelete={handleDelete}
                            />
                        </div>
                    ))}
                </div>
            )}

            {/* Info callout */}
            <div className="bg-primary/10 border border-primary/30 p-4 rounded-xl flex items-start gap-3 text-xs text-muted">
                <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                    <strong className="text-foreground font-semibold block mb-0.5">All Plugins Are Always Active</strong>
                    Every registered provider is immediately available for tenant assignment via{' '}
                    <code className="text-primary font-mono font-bold">/v1/admin/tenants</code>. Use the{' '}
                    <strong className="text-foreground">Edit</strong> button to update configuration (endpoint, model, pricing, API key)
                    without redeploying. API keys are stored in the in-process secrets vault — never in plain-text database columns.
                </div>
            </div>
        </div>
    );
}
