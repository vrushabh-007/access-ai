'use client';

import React from 'react';
import { mockSystemHealth } from '../../../utils/mockData';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { Activity, Server, Database, Cpu, HardDrive, ShieldCheck, RefreshCw } from 'lucide-react';

export default function SystemHealthPage() {
  const h = mockSystemHealth;

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-5 h-5 text-primary" />
            <h1 className="text-2xl font-extrabold text-foreground tracking-tight">Real-Time System Health Monitoring</h1>
          </div>
          <p className="text-xs text-muted">
            Live telemetry, database pool metrics, and upstream AI vendor endpoint health (`GET /health`).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-success flex items-center gap-1 font-semibold px-3 py-1 rounded-full bg-success/10 border border-success/20">
            <ShieldCheck className="w-4 h-4" /> All Systems Operational
          </span>
        </div>
      </div>

      {/* Core Node Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Server className="w-5 h-5 text-primary" />
              <span className="font-bold text-foreground text-xs">AI Gateway Service</span>
            </div>
            <StatusBadge status={h.gateway.status} />
          </div>
          <div className="text-xs text-muted font-mono flex justify-between pt-2 border-t border-border">
            <span>Ping Latency:</span>
            <span className="text-foreground font-bold">{h.gateway.latencyMs}ms</span>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Database className="w-5 h-5 text-secondary" />
              <span className="font-bold text-foreground text-xs">Database (JPA/Postgres)</span>
            </div>
            <StatusBadge status={h.database.status} />
          </div>
          <div className="text-xs text-muted font-mono flex justify-between pt-2 border-t border-border">
            <span>Active Connections:</span>
            <span className="text-foreground font-bold">{h.database.activeConnections} pool</span>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <HardDrive className="w-5 h-5 text-warning" />
              <span className="font-bold text-foreground text-xs">Redis Cache Engine</span>
            </div>
            <StatusBadge status={h.redis.status} />
          </div>
          <div className="text-xs text-muted font-mono flex justify-between pt-2 border-t border-border">
            <span>Memory Consumption:</span>
            <span className="text-foreground font-bold">{h.redis.memoryUsageMb} MB</span>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Cpu className="w-5 h-5 text-success" />
              <span className="font-bold text-foreground text-xs">Vector DB Index</span>
            </div>
            <StatusBadge status={h.vectorDb.status} />
          </div>
          <div className="text-xs text-muted font-mono flex justify-between pt-2 border-t border-border">
            <span>Indexed Embeddings:</span>
            <span className="text-foreground font-bold">{h.vectorDb.indexedDocs} docs</span>
          </div>
        </div>
      </div>

      {/* Upstream AI Vendor Health */}
      <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Cpu className="w-4 h-4 text-primary" /> Upstream AI Provider Latency Telemetry
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(h.providers).map(([pKey, pVal]) => (
            <div key={pKey} className="bg-background border border-border rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="font-bold text-foreground text-xs uppercase block">{pKey}</span>
                <span className="font-mono text-[11px] text-muted">Ping: {pVal.latencyMs}ms</span>
              </div>
              <StatusBadge status={pVal.status} />
            </div>
          ))}
        </div>
      </div>

      {/* System Meters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-2xl p-6 space-y-3">
          <span className="text-xs font-bold text-foreground uppercase tracking-wider block">Gateway CPU Utilization</span>
          <div className="h-3 w-full bg-background rounded-full overflow-hidden border border-border">
            <div className="h-full bg-primary" style={{ width: '24%' }} />
          </div>
          <div className="flex justify-between text-xs text-muted font-mono">
            <span>Core Usage: 24%</span>
            <span>4 Cores Allocated</span>
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 space-y-3">
          <span className="text-xs font-bold text-foreground uppercase tracking-wider block">JVM Heap Memory</span>
          <div className="h-3 w-full bg-background rounded-full overflow-hidden border border-border">
            <div className="h-full bg-secondary" style={{ width: '42%' }} />
          </div>
          <div className="flex justify-between text-xs text-muted font-mono">
            <span>Heap Used: 420 MB</span>
            <span>1,024 MB Max</span>
          </div>
        </div>
      </div>
    </div>
  );
}
