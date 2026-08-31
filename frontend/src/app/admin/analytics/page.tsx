'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { StatsCard } from '../../../components/common/StatsCard';
import { analyticsService } from '../../../services/analytics.service';
import { ExecutiveMetrics } from '../../../types';
import { formatCurrency, formatCompactNumber, formatNumber } from '../../../utils/formatters';
import { BarChart3, TrendingUp, DollarSign, Activity, Users, Clock, ShieldCheck, Cpu, RefreshCw } from 'lucide-react';

export default function AnalyticsDashboardPage() {
  const [activeTab, setActiveTab] = useState<'usage' | 'provider' | 'financial' | 'user'>('usage');
  const [metrics, setMetrics] = useState<ExecutiveMetrics | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchMetrics = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await analyticsService.getExecutiveMetrics();
      setMetrics(data);
    } catch (err) {
      console.error('Failed to load metrics:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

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

  const providerEntries = Object.entries(m.providerTokens || {});
  const totalTokensCalculated = providerEntries.reduce((sum, [, t]) => sum + t, 0) || m.totalTokens || 1;
  const colors = ['bg-primary', 'bg-secondary', 'bg-success', 'bg-warning', 'bg-muted'];

  const providerDistribution = providerEntries.length > 0
    ? providerEntries.map(([name, tokens], idx) => ({
        name,
        tokens,
        requests: (m.providerRequests || {})[name] || 0,
        share: Math.round((tokens / totalTokensCalculated) * 100) || 0,
        color: colors[idx % colors.length],
      }))
    : [
        { name: 'Mock Adapter (Zero Cost)', tokens: 0, requests: 0, share: 100, color: 'bg-primary' },
      ];

  const maxHourly = Math.max(...(m.hourlyDistribution || [1]), 1);

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="w-5 h-5 text-primary" />
            <h1 className="text-2xl font-extrabold text-foreground tracking-tight">Advanced Platform Analytics</h1>
          </div>
          <p className="text-xs text-muted">
            Deep insights into LLM token consumption, financial cost distribution, provider latency, and tenant activity.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchMetrics}
            disabled={isLoading}
            className="px-3.5 py-1.5 bg-card border border-border hover:border-primary text-foreground text-xs font-semibold rounded-xl transition-colors flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-primary ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <div className="flex items-center gap-1 bg-card border border-border p-1 rounded-xl text-xs">
            {(['usage', 'provider', 'financial', 'user'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  activeTab === tab ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-foreground'
                }`}
              >
                {tab} Analytics
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Tokens"
          value={formatCompactNumber(m.totalTokens)}
          change={m.totalTokens > 0 ? '+100%' : '0%'}
          icon={Activity}
        />
        <StatsCard
          title="Total Cost (USD)"
          value={formatCurrency(m.totalCostUsd)}
          change="Audited"
          isPositive={true}
          icon={DollarSign}
        />
        <StatsCard
          title="Avg Latency"
          value={`${Math.round(m.avgResponseTimeMs)}ms`}
          change="Real-time"
          icon={Clock}
        />
        <StatsCard
          title="Success Rate"
          value={`${m.successRate}%`}
          change={m.successRate >= 99 ? 'Healthy' : 'Degraded'}
          icon={ShieldCheck}
        />
      </div>

      {/* Dynamic Tab Content */}
      {activeTab === 'usage' && (
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" /> Request Throughput Activity (Past 24 Hours)
              </h3>
              <span className="text-xs text-muted font-mono">Total Calls: {formatNumber(m.totalRequests)}</span>
            </div>
            <div className="h-48 flex items-end justify-between gap-2 pt-6 border-b border-border">
              {(m.hourlyDistribution || Array(24).fill(0)).map((val, idx) => (
                <div key={idx} className="flex-1 bg-primary/20 hover:bg-primary rounded-t transition-colors relative group">
                  <div
                    style={{ height: `${val > 0 ? (val / maxHourly) * 100 : 4}%` }}
                    className="bg-primary rounded-t w-full min-h-[4px]"
                  />
                  <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] font-mono bg-card px-1.5 py-0.5 rounded border border-border text-foreground opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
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
        </div>
      )}

      {activeTab === 'provider' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Cpu className="w-4 h-4 text-primary" /> Token Volume Share by Provider
            </h3>
            <div className="space-y-3">
              {providerDistribution.map((p, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-foreground">{p.name}</span>
                    <span className="text-muted font-mono">{formatNumber(p.tokens)} tokens ({p.share}%)</span>
                  </div>
                  <div className="h-2 w-full bg-background rounded-full overflow-hidden border border-border">
                    <div className={`h-full ${p.color}`} style={{ width: `${p.share}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-success" /> Gateway Request Volume by Provider
            </h3>
            <div className="space-y-3">
              {providerDistribution.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-background border border-border rounded-xl text-xs">
                  <span className="font-semibold text-foreground">{p.name}</span>
                  <span className="font-mono text-primary font-bold">{p.requests} total requests</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'financial' && (
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-success" /> Cost Accounting & Token Pricing
          </h3>
          <p className="text-xs text-muted leading-relaxed">
            Every dollar of provider cost is calculated at call-time from the active provider pricing snapshot in <code className="font-mono text-primary">ai_provider_config</code>. Total audited spend across all tenant sessions: <strong className="text-success font-mono">{formatCurrency(m.totalCostUsd)}</strong>.
          </p>
        </div>
      )}

      {activeTab === 'user' && (
        <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" /> Active Tenants & Tenant Sessions
          </h3>
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-background border border-border rounded-xl">
              <span className="text-xs text-muted font-semibold block">Active Bank Tenants</span>
              <span className="text-2xl font-extrabold text-foreground mt-1 block">{formatNumber(m.activeUsers)}</span>
            </div>
            <div className="p-4 bg-background border border-border rounded-xl">
              <span className="text-xs text-muted font-semibold block">Total Decision Sessions</span>
              <span className="text-2xl font-extrabold text-primary mt-1 block">{formatNumber(m.activeTenantSessions)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

