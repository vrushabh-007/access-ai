'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { analyticsService } from '../../../services/analytics.service';
import { UsageLogRow } from '../../../types';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { formatCurrency, formatNumber, formatDate } from '../../../utils/formatters';
import { useUsageLogDetailStore } from '../../../store/usageLogDetailStore';
import * as XLSX from 'xlsx';
import {
    FileText, Download, Filter, RefreshCw, AlertCircle,
    Building2, Zap, DollarSign, Activity,
    ChevronLeft, ChevronRight, Search, ExternalLink,
} from 'lucide-react';

export default function UsageLogsPage() {
    const router = useRouter();
    const setSelectedLog = useUsageLogDetailStore((s) => s.setSelectedLog);

    const [logs, setLogs] = useState<UsageLogRow[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [providerFilter, setProviderFilter] = useState<string>('all');
    const [tenantFilter, setTenantFilter] = useState<string>('all');
    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 10;

    const fetchLogs = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await analyticsService.getUsageLogs();
            setLogs(data);
        } catch (err: any) {
            setError(err?.message || 'Failed to load AI usage logs.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    const uniqueProviders = Array.from(new Set(logs.map((l) => l.provider).filter(Boolean))).sort();
    const uniqueTenants = Array.from(
        new Set(logs.map((l) => l.tenantName || l.callerService || '').filter(Boolean))
    ).sort();

    const filteredLogs = logs
        .filter((log) => {
            if (providerFilter !== 'all' && log.provider !== providerFilter) {
                return false;
            }
            const tenantLabel = log.tenantName || log.callerService || '';
            if (tenantFilter !== 'all' && tenantLabel !== tenantFilter) {
                return false;
            }
            if (search) {
                const term = search.toLowerCase();
                return (
                    (log.id && log.id.toLowerCase().includes(term)) ||
                    (log.tenantName && log.tenantName.toLowerCase().includes(term)) ||
                    (log.callerService && log.callerService.toLowerCase().includes(term)) ||
                    (log.provider && log.provider.toLowerCase().includes(term)) ||
                    (log.model && log.model.toLowerCase().includes(term))
                );
            }
            return true;
        });

    const totalPages = Math.ceil(filteredLogs.length / pageSize) || 1;
    const startIndex = (currentPage - 1) * pageSize;
    const pageData = filteredLogs.slice(startIndex, startIndex + pageSize);

    const totalCalls = logs.length;
    const totalTokens = logs.reduce((acc, l) => acc + (l.inputTokens || 0) + (l.outputTokens || 0), 0);
    const totalCost = logs.reduce((acc, l) => acc + (l.totalCost || 0), 0);

    const handleRowClick = (row: UsageLogRow) => {
        setSelectedLog(row);
        router.push('/admin/usage-logs/detail');
    };

    const handleExportXlsx = () => {
        const rows = filteredLogs.map((l) => ({
            'Request ID': l.id,
            'Tenant ID': l.tenantId || '',
            'Tenant Name': l.tenantName || '',
            'Caller Service': l.callerService || '',
            'Provider': l.provider,
            'Model': l.model,
            'Input Tokens': l.inputTokens || 0,
            'Output Tokens': l.outputTokens || 0,
            'Total Tokens': (l.inputTokens || 0) + (l.outputTokens || 0),
            'Input Cost (USD)': l.inputCost ? Number(l.inputCost.toFixed(6)) : 0,
            'Output Cost (USD)': l.outputCost ? Number(l.outputCost.toFixed(6)) : 0,
            'Total Cost (USD)': l.totalCost ? Number(l.totalCost.toFixed(6)) : 0,
            'Status': l.status,
            'Error Message': l.errorMessage || '',
            'Request Data': l.requestData || '',
            'Response Data': l.responseData || '',
            'Timestamp': l.createdAt,
        }));

        const worksheet = XLSX.utils.json_to_sheet(rows);

        /* Auto-size columns based on header + content width */
        const headerKeys = Object.keys(rows[0] || {});
        worksheet['!cols'] = headerKeys.map((key) => {
            const maxContentLen = rows.reduce((max, row) => {
                const val = String((row as Record<string, unknown>)[key] ?? '');
                return Math.max(max, val.length);
            }, key.length);
            return { wch: Math.min(maxContentLen + 2, 60) };
        });

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Usage Logs');
        XLSX.writeFile(workbook, `ai_usage_logs_${Date.now()}.xlsx`);
    };

    return (
        <div className="p-8 space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <FileText className="w-5 h-5 text-primary" />
                        <h1 className="text-2xl font-extrabold text-foreground tracking-tight">AI Gateway Usage & Cost Logs</h1>
                    </div>
                    <p className="text-xs text-muted">
                        Auditable per-call token counts, cost, request data and AI reasoning (<code className="font-mono text-primary">ai_usage_log</code>).
                        Click any row to view full details.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={fetchLogs}
                        disabled={isLoading}
                        className="px-3.5 py-2 bg-card border border-border hover:border-primary text-foreground text-xs font-semibold rounded-xl transition-colors flex items-center gap-2"
                        title="Refresh logs"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 text-primary ${isLoading ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                    <button
                        onClick={handleExportXlsx}
                        disabled={filteredLogs.length === 0}
                        className="px-4 py-2 bg-card-hover border border-border hover:border-primary disabled:opacity-50 text-foreground text-xs font-semibold rounded-xl transition-colors flex items-center gap-2"
                    >
                        <Download className="w-4 h-4 text-primary" /> Export .xlsx
                    </button>
                </div>
            </div>

            {/* Summary KPI Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between">
                    <div>
                        <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block">Total Tracked Calls</span>
                        <span className="text-xl font-bold text-foreground mt-0.5 block">{formatNumber(totalCalls)}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                        <Zap className="w-4 h-4" />
                    </div>
                </div>

                <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between">
                    <div>
                        <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block">Total Processed Tokens</span>
                        <span className="text-xl font-bold text-foreground mt-0.5 block">{formatNumber(totalTokens)}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                        <Activity className="w-4 h-4" />
                    </div>
                </div>

                <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-between">
                    <div>
                        <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block">Cumulative Audited Cost</span>
                        <span className="text-xl font-bold text-success mt-0.5 block">{formatCurrency(totalCost)}</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-success/15 text-success">
                        <DollarSign className="w-4 h-4" />
                    </div>
                </div>
            </div>

            {/* Error Banner */}
            {error && (
                <div className="bg-danger/10 border border-danger/30 text-danger p-4 rounded-xl flex items-center gap-3 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {/* Filter Toolbar */}
            <div className="flex flex-wrap items-center gap-3 bg-card border border-border p-4 rounded-xl">
                <Filter className="w-4 h-4 text-muted shrink-0" />

                <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-foreground">Provider:</span>
                    <select
                        value={providerFilter}
                        onChange={(e) => { setProviderFilter(e.target.value); setCurrentPage(1); }}
                        className="bg-background border border-border text-foreground text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-primary font-mono"
                    >
                        <option value="all">All ({logs.length})</option>
                        {uniqueProviders.map((p) => (
                            <option key={p} value={p}>
                                {p} ({logs.filter((l) => l.provider === p).length})
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-foreground">Tenant:</span>
                    <select
                        value={tenantFilter}
                        onChange={(e) => { setTenantFilter(e.target.value); setCurrentPage(1); }}
                        className="bg-background border border-border text-foreground text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-primary font-mono"
                    >
                        <option value="all">All Tenants</option>
                        {uniqueTenants.map((t) => (
                            <option key={t} value={t}>
                                {t} ({logs.filter((l) => (l.tenantName || l.callerService || '') === t).length})
                            </option>
                        ))}
                    </select>
                </div>

                {(providerFilter !== 'all' || tenantFilter !== 'all') && (
                    <button
                        onClick={() => { setProviderFilter('all'); setTenantFilter('all'); setCurrentPage(1); }}
                        className="text-[10px] text-primary hover:text-foreground font-semibold transition-colors ml-auto"
                    >
                        Clear Filters
                    </button>
                )}
            </div>

            {/* Table */}
            {isLoading ? (
                <div className="bg-card border border-border rounded-xl p-12 text-center text-muted text-xs flex flex-col items-center justify-center gap-3">
                    <RefreshCw className="w-6 h-6 text-primary animate-spin" />
                    <span>Loading AI usage logs from gateway...</span>
                </div>
            ) : filteredLogs.length === 0 ? (
                <div className="bg-card border border-border rounded-xl p-12 text-center text-muted text-xs space-y-2">
                    <FileText className="w-8 h-8 text-muted mx-auto mb-2 opacity-50" />
                    <p className="font-semibold text-foreground text-sm">No AI Usage Logs Recorded</p>
                    <p className="text-xs text-muted max-w-md mx-auto">
                        Once banks or internal callers make decisioning requests via <code className="font-mono text-primary">POST /v1/analyze</code>, auditable token consumption and pricing calculations will appear here.
                    </p>
                </div>
            ) : (
                <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
                    {/* Search bar */}
                    <div className="p-4 border-b border-border flex items-center justify-between gap-4">
                        <div className="relative flex-1 max-w-sm">
                            <Search className="w-4 h-4 absolute left-3 top-3 text-muted" />
                            <input
                                type="text"
                                placeholder="Search logs by ID, tenant, provider, or model..."
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                                className="w-full bg-background border border-border rounded-lg pl-9 pr-4 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition-colors"
                            />
                        </div>
                        <div className="text-xs text-muted">
                            Showing {filteredLogs.length === 0 ? 0 : startIndex + 1} to {Math.min(startIndex + pageSize, filteredLogs.length)} of {filteredLogs.length} entries
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-foreground">
                            <thead className="bg-background/50 text-xs uppercase tracking-wider text-muted border-b border-border">
                                <tr>
                                    <th className="px-4 py-3.5 font-semibold">Request ID</th>
                                    <th className="px-4 py-3.5 font-semibold">Tenant / Bank</th>
                                    <th className="px-4 py-3.5 font-semibold">Provider & Model</th>
                                    <th className="px-4 py-3.5 font-semibold">Tokens (In / Out)</th>
                                    <th className="px-4 py-3.5 font-semibold">Total Cost</th>
                                    <th className="px-4 py-3.5 font-semibold">Status</th>
                                    <th className="px-4 py-3.5 font-semibold">Timestamp</th>
                                    <th className="px-4 py-3.5 font-semibold w-8"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {pageData.map((row) => (
                                    <tr
                                        key={row.id}
                                        className="hover:bg-card-hover/80 transition-colors cursor-pointer group"
                                        onClick={() => handleRowClick(row)}
                                    >
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            <span className="font-mono text-xs font-bold text-foreground" title={row.id}>
                                                {row.id ? `${row.id.substring(0, 8)}...` : 'N/A'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-1.5">
                                                <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                                                <span className="font-semibold text-xs text-foreground truncate max-w-[140px]" title={row.tenantName || row.callerService}>
                                                    {row.tenantName || row.callerService || 'System'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="font-mono text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded w-fit">
                                                    {row.provider}
                                                </span>
                                                <span className="font-mono text-[10px] text-muted truncate max-w-[120px]" title={row.model}>
                                                    {row.model}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            <div className="flex flex-col">
                                                <span className="font-mono text-xs text-foreground font-medium">
                                                    {formatNumber(row.inputTokens)} / {formatNumber(row.outputTokens)}
                                                </span>
                                                <span className="font-mono text-[10px] text-muted">
                                                    Total: {formatNumber((row.inputTokens || 0) + (row.outputTokens || 0))}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            <span className="font-mono text-xs font-bold text-success">
                                                {formatCurrency(row.totalCost)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            <div className="flex flex-col gap-1">
                                                <StatusBadge status={row.status} />
                                                {row.errorMessage && (
                                                    <span className="text-[10px] text-danger font-mono truncate max-w-[150px]" title={row.errorMessage}>
                                                        {row.errorMessage}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            <span className="text-xs text-muted whitespace-nowrap">
                                                {formatDate(row.createdAt)}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            <ExternalLink className="w-3.5 h-3.5 text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="p-4 border-t border-border flex items-center justify-between">
                        <span className="text-xs text-muted">Page {currentPage} of {totalPages}</span>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                                disabled={currentPage === 1}
                                className="p-2 border border-border rounded-lg text-muted hover:text-foreground disabled:opacity-40 disabled:hover:text-muted transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="p-2 border border-border rounded-lg text-muted hover:text-foreground disabled:opacity-40 disabled:hover:text-muted transition-colors"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
