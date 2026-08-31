'use client';

import React, { useState, useEffect } from 'react';
import { useTenantStore } from '../../../store/tenantStore';
import { usePluginStore } from '../../../store/pluginStore';
import { Tenant, TenantStatus, CreateTenantResponse } from '../../../types/tenant';
import { StatusBadge } from '../../../components/common/StatusBadge';
import {
  Building2,
  Plus,
  Key,
  Copy,
  Check,
  AlertTriangle,
  RefreshCw,
  X,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  RotateCw,
  Edit2,
  Sparkles,
} from 'lucide-react';
import { formatDate } from '../../../utils/formatters';
import { getGatewayUserMessage } from '../../../services/api';

export default function TenantsPage() {
  const {
    tenants,
    isLoading,
    loadTenants,
    createTenant,
    updateTenant,
    rotateApiKey,
  } = useTenantStore();

  const { plugins, loadPlugins } = usePluginStore();

  // Create form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [tenantName, setTenantName] = useState('');
  const [assignedPluginId, setAssignedPluginId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // One-time API Key reveal modal state
  const [revealedKeyInfo, setRevealedKeyInfo] = useState<{
    tenantName: string;
    apiKey: string;
    apiKeyPrefix: string;
    isRotation?: boolean;
  } | null>(null);
  const [hasCopiedKey, setHasCopiedKey] = useState(false);

  // Edit / Reassign modal state
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [editAssignedPlugin, setEditAssignedPlugin] = useState('');
  const [editStatus, setEditStatus] = useState<TenantStatus>('ACTIVE');
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  // Rotating key state
  const [rotatingTenantId, setRotatingTenantId] = useState<string | null>(null);

  // Load real data on mount
  useEffect(() => {
    loadTenants();
    loadPlugins();
  }, [loadTenants, loadPlugins]);

  // List only configured plugins so admin cannot assign an unconfigured plugin
  const configuredPlugins = plugins.filter((p) => p.configured);

  // Set default plugin in create form if available
  useEffect(() => {
    if (!assignedPluginId && configuredPlugins.length > 0) {
      setAssignedPluginId(configuredPlugins[0].id);
    }
  }, [configuredPlugins, assignedPluginId]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantName.trim() || !assignedPluginId) {
      setFormError('Tenant name and assigned plugin are required.');
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    try {
      const response: CreateTenantResponse = await createTenant({
        name: tenantName.trim(),
        assignedPluginId,
      });

      // Reset form
      setTenantName('');
      setShowCreateForm(false);
      setHasCopiedKey(false);

      // Trigger one-time key revelation modal
      setRevealedKeyInfo({
        tenantName: response.name,
        apiKey: response.apiKey,
        apiKeyPrefix: response.apiKeyPrefix,
        isRotation: false,
      });
    } catch (err: any) {
      setFormError(getGatewayUserMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusToggle = async (tenant: Tenant) => {
    const nextStatus: TenantStatus = tenant.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await updateTenant(tenant.id, { status: nextStatus });
    } catch (err: any) {
      window.alert(getGatewayUserMessage(err));
    }
  };

  const handleOpenEdit = (tenant: Tenant) => {
    setEditingTenant(tenant);
    setEditAssignedPlugin(tenant.assignedPluginId);
    setEditStatus(tenant.status);
    setUpdateError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenant) return;

    setIsUpdating(true);
    setUpdateError(null);

    try {
      await updateTenant(editingTenant.id, {
        assignedPluginId: editAssignedPlugin,
        status: editStatus,
      });
      setEditingTenant(null);
    } catch (err: any) {
      setUpdateError(getGatewayUserMessage(err));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRotateKey = async (tenant: Tenant) => {
    const confirm = window.confirm(
      `Rotate API Key for "${tenant.name}"?\n\nThe existing key will be invalidated immediately and cannot be recovered.`
    );
    if (!confirm) return;

    setRotatingTenantId(tenant.id);
    try {
      const response = await rotateApiKey(tenant.id);
      setHasCopiedKey(false);
      setRevealedKeyInfo({
        tenantName: tenant.name,
        apiKey: response.apiKey,
        apiKeyPrefix: response.apiKeyPrefix,
        isRotation: true,
      });
    } catch (err: any) {
      window.alert(getGatewayUserMessage(err));
    } finally {
      setRotatingTenantId(null);
    }
  };

  const handleCopyKey = () => {
    if (!revealedKeyInfo) return;
    navigator.clipboard.writeText(revealedKeyInfo.apiKey);
    setHasCopiedKey(true);
    setTimeout(() => setHasCopiedKey(false), 3000);
  };

  const handleDismissRevealedKey = () => {
    setRevealedKeyInfo(null);
    setHasCopiedKey(false);
  };

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="w-5 h-5 text-primary" />
            <h1 className="text-2xl font-extrabold text-foreground tracking-tight">B2B Tenant Management</h1>
          </div>
          <p className="text-xs text-muted">
            Manage multi-tenant B2B accounts, provision isolated API keys, and route tenant traffic to specific AI plugins (`/v1/admin/tenants`).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              loadTenants();
              loadPlugins();
            }}
            disabled={isLoading}
            className="p-2.5 bg-card-hover border border-border hover:border-muted text-foreground text-xs rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50"
            title="Refresh Tenant Accounts"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            onClick={() => {
              setShowCreateForm((v) => !v);
              setFormError(null);
            }}
            className="px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 shadow-md shadow-primary/20"
          >
            {showCreateForm ? <><X className="w-4 h-4" /> Cancel</> : <><Plus className="w-4 h-4" /> Provision New Tenant</>}
          </button>
        </div>
      </div>

      {/* Inline Create Form */}
      {showCreateForm && (
        <div className="bg-card border border-primary/40 rounded-2xl p-6 shadow-xl shadow-primary/5 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between mb-4 border-b border-border pb-3">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" /> Provision B2B Tenant & Generate API Key
            </h2>
            <button
              onClick={() => setShowCreateForm(false)}
              className="text-muted hover:text-foreground text-xs"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] text-muted font-semibold uppercase tracking-wider block">
                  Tenant Name / Client Identifier <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Financial Services"
                  value={tenantName}
                  onChange={(e) => setTenantName(e.target.value)}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-muted font-semibold uppercase tracking-wider block">
                  Assigned AI Provider Plugin <span className="text-danger">*</span>
                </label>
                <select
                  required
                  value={assignedPluginId}
                  onChange={(e) => setAssignedPluginId(e.target.value)}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                >
                  {configuredPlugins.length === 0 ? (
                    <option value="" disabled>
                      No configured plugins available (configure one in Plugins first)
                    </option>
                  ) : (
                    configuredPlugins.map((plugin) => (
                      <option key={plugin.id} value={plugin.id}>
                        {plugin.displayName} ({plugin.id})
                      </option>
                    ))
                  )}
                </select>
                <span className="text-[10px] text-muted block">
                  Only configured plugins can be selected to ensure zero runtime failure.
                </span>
              </div>
            </div>

            {formError && (
              <div className="p-3 bg-danger/15 border border-danger/30 rounded-lg text-xs text-danger flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 bg-card-hover border border-border hover:border-muted text-foreground text-xs font-semibold rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || configuredPlugins.length === 0}
                className="px-5 py-2 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2 shadow-md shadow-primary/20"
              >
                {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isSubmitting ? 'Creating Tenant...' : 'Generate Tenant & API Key'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tenants List Table */}
      <div className="space-y-4">
        {isLoading && tenants.length === 0 ? (
          <div className="bg-card border border-border rounded-xl p-16 text-center text-muted flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
            <span className="text-xs">Loading tenant directory...</span>
          </div>
        ) : tenants.length === 0 ? (
          <div className="bg-card border border-border rounded-xl p-16 text-center text-muted">
            <Building2 className="w-10 h-10 text-primary mx-auto mb-4 opacity-40" />
            <h3 className="text-sm font-bold text-foreground mb-1">No Tenants Configured Yet</h3>
            <p className="text-xs max-w-md mx-auto mb-6">
              Create your first B2B tenant to issue secure API keys and enable external applications to query `/v1/analyze`.
            </p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="px-5 py-2.5 bg-primary text-white text-xs font-bold rounded-xl shadow-md shadow-primary/20 flex items-center gap-2 mx-auto"
            >
              <Plus className="w-4 h-4" /> Provision First Tenant
            </button>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-background/50 text-muted uppercase font-semibold text-[10px] tracking-wider">
                    <th className="py-3.5 px-5">Tenant Name & ID</th>
                    <th className="py-3.5 px-5">API Key Identifier</th>
                    <th className="py-3.5 px-5">Assigned Plugin</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5">Created At</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {tenants.map((tenant) => {
                    const assignedPlugin = plugins.find((p) => p.id === tenant.assignedPluginId);

                    return (
                      <tr
                        key={tenant.id}
                        className="hover:bg-card-hover/50 transition-colors group"
                      >
                        {/* Tenant Name */}
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                              <Building2 className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="font-bold text-foreground block">{tenant.name}</span>
                              <span className="font-mono text-[10px] text-muted">ID: {tenant.id}</span>
                            </div>
                          </div>
                        </td>

                        {/* Key Prefix */}
                        <td className="py-4 px-5">
                          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] bg-background border border-border px-2.5 py-1 rounded-md text-primary font-semibold">
                            <Key className="w-3 h-3 text-muted" />
                            <span>{tenant.apiKeyPrefix}••••••••</span>
                          </div>
                        </td>

                        {/* Assigned Plugin */}
                        <td className="py-4 px-5">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] bg-primary/15 text-primary px-2.5 py-1 rounded-md font-bold">
                            <Sparkles className="w-3 h-3" />
                            {assignedPlugin ? assignedPlugin.displayName : tenant.assignedPluginId}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-4 px-5">
                          <StatusBadge
                            status={tenant.status === 'ACTIVE' ? 'active' : 'disabled'}
                            label={tenant.status}
                          />
                        </td>

                        {/* Created At */}
                        <td className="py-4 px-5 text-muted">
                          {formatDate(tenant.createdAt)}
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEdit(tenant)}
                              className="p-1.5 bg-card-hover border border-border hover:border-primary/50 text-foreground rounded-lg transition-colors"
                              title="Edit / Reassign Model"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleRotateKey(tenant)}
                              disabled={rotatingTenantId === tenant.id}
                              className="p-1.5 bg-card-hover border border-border hover:border-warning text-muted hover:text-warning rounded-lg transition-colors disabled:opacity-50"
                              title="Rotate API Key"
                            >
                              <RotateCw className={`w-3.5 h-3.5 ${rotatingTenantId === tenant.id ? 'animate-spin' : ''}`} />
                            </button>

                            <button
                              onClick={() => handleStatusToggle(tenant)}
                              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-colors ${
                                tenant.status === 'ACTIVE'
                                  ? 'border-border text-muted hover:text-danger hover:border-danger'
                                  : 'border-success/40 bg-success/15 text-success hover:bg-success/25'
                              }`}
                            >
                              {tenant.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Info Callout */}
      <div className="bg-primary/10 border border-primary/30 p-4 rounded-xl flex items-start gap-3 text-xs text-muted">
        <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div>
          <strong className="text-foreground font-semibold block mb-0.5">Secure Multi-Tenant Architecture</strong>
          Tenants authenticate to <code className="text-primary font-mono">/v1/analyze</code> using their high-entropy hashed API key (<code className="text-primary font-mono">X-Api-Key</code> header). Gateway enforces strict tenant isolation, quotas, and routes each tenant to their assigned AI plugin.
        </div>
      </div>

      {/* Critical UX Modal: One-Time API Key Reveal */}
      {revealedKeyInfo && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-card border border-warning/50 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 bg-warning/10 border-b border-warning/30 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-warning/20 text-warning shrink-0">
                <Key className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-foreground text-base">
                  {revealedKeyInfo.isRotation ? 'New API Key Generated' : 'Tenant API Key Provisioned'}
                </h3>
                <p className="text-xs text-muted">
                  Client: <strong className="text-foreground">{revealedKeyInfo.tenantName}</strong>
                </p>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5">
              {/* Critical Warning Alert */}
              <div className="p-3.5 bg-danger/15 border border-danger/40 rounded-xl text-xs text-danger flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold block text-foreground">Save this key now</span>
                  <p className="text-[11px] leading-relaxed text-danger/90">
                    For security reasons, this raw API key is stored exclusively as a cryptographic SHA-256 hash on the server.
                    <strong> You will never be able to view this key again</strong> after closing this window.
                  </p>
                </div>
              </div>

              {/* Raw Key Display + Copy Button */}
              <div className="space-y-1.5">
                <label className="text-[11px] text-muted font-semibold uppercase tracking-wider block">
                  Tenant API Key (`X-Api-Key`)
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-background border border-border rounded-xl px-3.5 py-2.5 font-mono text-xs text-success break-all select-all font-bold">
                    {revealedKeyInfo.apiKey}
                  </div>
                  <button
                    onClick={handleCopyKey}
                    className="px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shrink-0 shadow-md shadow-primary/20"
                  >
                    {hasCopiedKey ? (
                      <>
                        <Check className="w-4 h-4 text-success" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" /> Copy Key
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Integration snippet */}
              <div className="p-3 bg-background border border-border rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-muted uppercase tracking-wider block">
                  Sample Header Usage:
                </span>
                <code className="text-[11px] text-foreground font-mono block">
                  X-Api-Key: {revealedKeyInfo.apiKey}
                </code>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-border bg-background/50 flex items-center justify-end">
              <button
                onClick={handleDismissRevealedKey}
                className="px-5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-colors"
              >
                I have securely saved this key
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Tenant Modal */}
      {editingTenant && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="p-5 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-primary/20 text-primary">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-foreground text-base">Edit Tenant Configuration</h3>
                  <p className="text-xs text-muted">{editingTenant.name}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingTenant(null)}
                className="p-1 rounded-lg text-muted hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] text-muted font-semibold uppercase tracking-wider block">
                  Reassign AI Provider Plugin
                </label>
                <select
                  value={editAssignedPlugin}
                  onChange={(e) => setEditAssignedPlugin(e.target.value)}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary font-mono"
                >
                  {configuredPlugins.map((plugin) => (
                    <option key={plugin.id} value={plugin.id}>
                      {plugin.displayName} ({plugin.id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-muted font-semibold uppercase tracking-wider block">
                  Account Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as TenantStatus)}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                </select>
              </div>

              {updateError && (
                <div className="p-3 bg-danger/15 border border-danger/30 rounded-lg text-xs text-danger flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{updateError}</span>
                </div>
              )}

              <div className="pt-3 border-t border-border flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingTenant(null)}
                  className="px-4 py-2 bg-card-hover border border-border hover:border-muted text-foreground text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-5 py-2 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2"
                >
                  {isUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
