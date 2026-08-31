'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { DataTable, Column } from '../../../components/common/DataTable';
import { analyticsService } from '../../../services/analytics.service';
import { SessionAuditRow } from '../../../types';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { formatDate, formatNumber } from '../../../utils/formatters';
import { Shield, RefreshCw, AlertCircle, Building2, CheckCircle2, XCircle } from 'lucide-react';

export default function AuditLogsPage() {
  const [sessions, setSessions] = useState<SessionAuditRow[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAuditLogs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await analyticsService.getSessionAuditLogs();
      setSessions(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load session audit trail.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  const columns: Column<SessionAuditRow>[] = [
    {
      header: 'Session ID',
      accessorKey: 'id',
      cell: (row) => (
        <span className="font-mono text-xs font-bold text-foreground" title={row.id}>
          {row.id ? `${row.id.substring(0, 8)}...` : 'N/A'}
        </span>
      ),
    },
    {
      header: 'Tenant / Bank',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="font-semibold text-xs text-foreground truncate max-w-[140px]" title={row.tenantName}>
            {row.tenantName || 'Unknown Tenant'}
          </span>
        </div>
      ),
    },
    {
      header: 'Prompt Template',
      cell: (row) => (
        <span className="font-mono text-[10px] text-primary font-bold bg-primary/10 px-2 py-0.5 rounded">
          Template #{row.promptTemplateId}
        </span>
      ),
    },
    {
      header: 'Provider & Model',
      cell: (row) => (
        <span className="font-mono text-xs text-foreground">
          {row.provider} / {row.model}
        </span>
      ),
    },
    {
      header: 'JSON Parsed',
      cell: (row) => (
        <div className="flex items-center gap-1">
          {row.isParsed ? (
            <span className="inline-flex items-center gap-1 text-xs text-success font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" /> Parsed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-warning font-semibold">
              <XCircle className="w-3.5 h-3.5" /> Raw
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Tokens (In / Out)',
      cell: (row) => (
        <span className="font-mono text-xs text-foreground">
          {formatNumber(row.inputTokens)} / {formatNumber(row.outputTokens)}
        </span>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Timestamp',
      cell: (row) => <span className="text-xs text-muted whitespace-nowrap">{formatDate(row.createdAt)}</span>,
    },
  ];

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-5 h-5 text-primary" />
            <h1 className="text-2xl font-extrabold text-foreground tracking-tight">Decisioning Session Audit Trail</h1>
          </div>
          <p className="text-xs text-muted">
            Immutable audit record of all tenant analysis sessions, payload transformations, and model responses (<code className="font-mono text-primary">tenant_session</code>).
          </p>
        </div>

        <button
          onClick={fetchAuditLogs}
          disabled={isLoading}
          className="px-3.5 py-2 bg-card border border-border hover:border-primary text-foreground text-xs font-semibold rounded-xl transition-colors flex items-center gap-2"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-primary ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-danger/10 border border-danger/30 text-danger p-4 rounded-xl flex items-center gap-3 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center text-muted text-xs flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-6 h-6 text-primary animate-spin" />
          <span>Loading session audit records...</span>
        </div>
      ) : sessions.length === 0 ? (
        <div className="bg-card border border-border rounded-xl p-12 text-center text-muted text-xs space-y-2">
          <Shield className="w-8 h-8 text-muted mx-auto mb-2 opacity-50" />
          <p className="font-semibold text-foreground text-sm">No Decisioning Sessions Yet</p>
          <p className="text-xs text-muted max-w-md mx-auto">
            Audit logs are recorded automatically each time a bank calls <code className="font-mono text-primary">POST /v1/analyze</code>.
          </p>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={sessions}
          searchPlaceholder="Search audit trail by session ID, tenant, provider, or model..."
        />
      )}
    </div>
  );
}

