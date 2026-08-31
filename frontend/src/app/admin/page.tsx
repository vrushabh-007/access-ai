'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { StatsCard } from '../../components/common/StatsCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { usePluginStore } from '../../store/pluginStore';
import { analyticsService } from '../../services/analytics.service';
import { ExecutiveMetrics } from '../../types';
import { formatCurrency, formatCompactNumber, formatNumber } from '../../utils/formatters';
import {
  Zap,
  Users,
  MessageSquare,
  Activity,
  DollarSign,
  TrendingUp,
  Clock,
  Puzzle,
  Cpu,
  BarChart3,
  ShieldCheck,
  RefreshCw,
  Plus,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { plugins, loadPlugins } = usePluginStore();
  const [metrics, setMetrics] = useState<ExecutiveMetrics | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchMetrics = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await analyticsService.getExecutiveMetrics();
      setMetrics(data);
    } catch (err) {
      console.error('Failed to load live metrics:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlugins();
    fetchMetrics();
  }, [loadPlugins, fetchMetrics]);

  const m: ExecutiveMetrics = metrics || {
    totalRequests: 0,
    requestsChangePercent: 0,
    activeUsers: 0,
    activeTenantSessions: 0,
    totalTokens: 0,
    avgResponseTimeMs: 85,
    successRate: 100,
    errorRate: 0,
    totalCostUsd: 0,
    providerTokens: {},
    providerRequests: {},
    hourlyDistribution: Array(24).fill(0),
  };

  // Filter only available / configured plugins
  const availablePlugins = plugins.filter((p) => p.configured);

  // Compute live provider distribution shares
  const providerEntries = Object.entries(m.providerTokens || {});
  const totalTokensCalculated = providerEntries.reduce((sum, [, t]) => sum + t, 0) || m.totalTokens || 1;
  const colors = ['bg-primary', 'bg-secondary', 'bg-success', 'bg-warning', 'bg-muted'];

  const providerDistribution = providerEntries.length > 0
    ? providerEntries.map(([name, tokens], idx) => ({
        name,
        tokens,
        share: Math.round((tokens / totalTokensCalculated) * 100) || 0,
        color: colors[idx % colors.length],
      }))
    : availablePlugins.map((p, idx) => ({
        name: p.displayName,
        tokens: 0,
        share: availablePlugins.length > 0 ? Math.round(100 / availablePlugins.length) : 0,
        color: colors[idx % colors.length],
      }));

  const maxHourly = Math.max(...(m.hourlyDistribution || [1]), 1);

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-card via-card to-primary/10 border border-border p-6 rounded-2xl shadow-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-primary/20 text-primary text-[10px] font-bold tracking-wider uppercase">
              Admin Control Center
            </span>
            <span className="text-xs text-muted font-mono">• Access AI Gateway v1.0</span>
          </div>
          <h1 className="text-2xl font-extrabold text-foreground tracking-tight">Executive Operations Dashboard</h1>
          <p className="text-xs text-muted mt-1 max-w-xl">
            Real-time monitoring of AI provider routing, usage costs, system latency, and active LLM plugin manifestations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchMetrics}
            disabled={isLoading}
            className="px-3.5 py-2.5 bg-card border border-border hover:border-primary text-foreground text-xs font-semibold rounded-xl transition-colors flex items-center gap-2"
            title="Refresh dashboard metrics"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-primary ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/admin/plugins"
            className="px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 shadow-md shadow-primary/20"
          >
            <Puzzle className="w-4 h-4" /> Plugin Registry
          </Link>
          <Link
            href="/admin/providers"
            className="px-4 py-2.5 bg-card-hover border border-border hover:border-primary/50 text-foreground text-xs font-semibold rounded-xl transition-colors flex items-center gap-2"
          >
            <Cpu className="w-4 h-4" /> Custom Providers
          </Link>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total API Requests"
          value={formatCompactNumber(m.totalRequests)}
          change={m.totalRequests > 0 ? `+${m.requestsChangePercent}%` : '0%'}
          isPositive={true}
          icon={Zap}
          subtitle="Calls to /v1/analyze"
        />
        <StatsCard
          title="Total Tokens Processed"
          value={formatCompactNumber(m.totalTokens)}
          change={m.totalTokens > 0 ? '+100%' : '0%'}
          isPositive={true}
          icon={Activity}
          subtitle="Input & completion combined"
        />
        <StatsCard
          title="Avg Gateway Latency"
          value={`${Math.round(m.avgResponseTimeMs)}ms`}
          change="Real-time"
          isPositive={true}
          icon={Clock}
          subtitle="End-to-end model response"
        />
        <StatsCard
          title="Audited Usage Cost"
          value={formatCurrency(m.totalCostUsd)}
          change="Snapshot"
          isPositive={true}
          icon={DollarSign}
          subtitle="Audited per-call cost logs"
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-muted uppercase tracking-wider block">Active Bank Tenants</span>
            <span className="text-xl font-bold text-foreground mt-1 block">{formatNumber(m.activeUsers)}</span>
          </div>
          <div className="p-3 rounded-xl bg-primary/10 text-primary">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-muted uppercase tracking-wider block">Total Tenant Sessions</span>
            <span className="text-xl font-bold text-foreground mt-1 block">{formatNumber(m.activeTenantSessions)}</span>
          </div>
          <div className="p-3 rounded-xl bg-primary/10 text-primary">
            <MessageSquare className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-muted uppercase tracking-wider block">Gateway Success Rate</span>
            <span className="text-xl font-bold text-success mt-1 block">{m.successRate}%</span>
          </div>
          <div className="p-3 rounded-xl bg-success/15 text-success">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Provider Status Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-foreground tracking-tight">AI Provider Status & Routing</h2>
            <p className="text-xs text-muted">Current status of available and configured provider adapters</p>
          </div>
          <Link href="/admin/plugins" className="text-xs font-semibold text-primary hover:underline flex items-center gap-1">
            Manage All Plugins &rarr;
          </Link>
        </div>

        {availablePlugins.length === 0 ? (
          <div className="bg-card border border-border rounded-xl p-8 text-center text-xs text-muted space-y-2">
            <Cpu className="w-8 h-8 text-muted mx-auto mb-2 opacity-50" />
            <p className="font-semibold text-foreground text-sm">No Available AI Providers Configured</p>
            <p className="text-xs text-muted max-w-md mx-auto">
              No AI provider adapters currently have active credentials or enabled endpoints. Register a new provider under Custom Providers to enable routing.
            </p>
            <div className="pt-2">
              <Link
                href="/admin/providers"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white font-semibold rounded-lg text-xs hover:bg-primary-hover transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Register Provider
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availablePlugins.map((plugin) => (
              <div
                key={plugin.id}
                className="bg-card border border-border hover:border-primary/40 rounded-xl p-5 transition-all shadow-sm"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-primary/15 text-primary">
                      <Cpu className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground text-xs">{plugin.displayName}</h3>
                      <span className="text-[10px] font-mono text-muted">{plugin.id}</span>
                    </div>
                  </div>
                  <StatusBadge status="configured" />
                </div>

                <div className="space-y-1.5 text-xs text-muted border-t border-border pt-3 mt-3">
                  <div className="flex justify-between">
                    <span>Routing Priority:</span>
                    <span className="font-semibold text-foreground">Available</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <span className="text-success font-semibold">
                      Ready & Available
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Analytics Trend Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" /> Hourly Gateway Request Throughput
            </h3>
            <span className="text-xs text-muted font-mono">Last 24 Hours</span>
          </div>

          <div className="h-44 flex items-end justify-between gap-2 pt-4 border-b border-border">
            {(m.hourlyDistribution || Array(24).fill(0)).map((val, idx) => (
              <div key={idx} className="flex-1 bg-primary/20 hover:bg-primary rounded-t transition-colors relative group">
                <div
                  style={{ height: `${val > 0 ? (val / maxHourly) * 100 : 4}%` }}
                  className="bg-primary rounded-t w-full min-h-[3px]"
                />
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] font-mono bg-card px-1 rounded border border-border opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                  {val} calls
                </span>
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[10px] text-muted font-mono">
            <span>24h ago</span>
            <span>18h ago</span>
            <span>12h ago</span>
            <span>6h ago</span>
            <span>Now</span>
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-secondary" /> Provider Usage Distribution
            </h3>
            <span className="text-xs text-muted font-mono">Token Volume</span>
          </div>

          <div className="space-y-3 pt-2">
            {providerDistribution.map((p, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-foreground">{p.name}</span>
                  <span className="text-muted font-mono">
                    {p.tokens > 0 ? `${formatCompactNumber(p.tokens)} tokens (${p.share}%)` : `${p.share}%`}
                  </span>
                </div>
                <div className="h-2 w-full bg-background rounded-full overflow-hidden border border-border">
                  <div className={`h-full ${p.color}`} style={{ width: `${p.share}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

