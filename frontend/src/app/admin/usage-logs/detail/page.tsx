'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useUsageLogDetailStore } from '../../../../store/usageLogDetailStore';
import { StatusBadge } from '../../../../components/common/StatusBadge';
import { formatCurrency, formatNumber, formatDate } from '../../../../utils/formatters';
import {
    ArrowLeft, Building2, Cpu, Clock, Hash,
    DollarSign, AlertCircle, Copy, Check, FileText, Coins,
} from 'lucide-react';

function CopyButton({ text }: { text: string }) {
    const [isCopied, setIsCopied] = React.useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        } catch {
            /* clipboard may be unavailable */
        }
    };

    return (
        <button
            onClick={handleCopy}
            className="flex items-center gap-1 text-[10px] text-muted hover:text-foreground transition-colors"
            title="Copy to clipboard"
        >
            {isCopied ? <Check className="w-3 h-3 text-success" /> : <Copy className="w-3 h-3" />}
            {isCopied ? 'Copied' : 'Copy'}
        </button>
    );
}

function formatJsonSafe(raw: string | undefined | null): string | null {
    if (!raw) {
        return null;
    }
    try {
        return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
        return raw;
    }
}

export default function UsageLogDetailPage() {
    const router = useRouter();
    const { selectedLog } = useUsageLogDetailStore();

    if (!selectedLog) {
        return (
            <div className="p-8 max-w-4xl mx-auto space-y-6">
                <button
                    onClick={() => router.push('/admin/usage-logs')}
                    className="flex items-center gap-2 text-xs font-semibold text-muted hover:text-foreground transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" /> Back to Usage Logs
                </button>
                <div className="bg-card border border-border rounded-xl p-12 text-center space-y-3">
                    <AlertCircle className="w-8 h-8 text-muted mx-auto" />
                    <p className="text-sm font-semibold text-foreground">No Log Selected</p>
                    <p className="text-xs text-muted">Navigate here by clicking a row on the Usage Logs page.</p>
                </div>
            </div>
        );
    }

    const log = selectedLog;
    const totalTokens = (log.inputTokens || 0) + (log.outputTokens || 0);
    const formattedRequest = formatJsonSafe(log.requestData);
    const formattedResponse = formatJsonSafe(log.responseData);

    return (
        <div className="p-8 max-w-5xl mx-auto space-y-6">
            {/* Back button */}
            <button
                onClick={() => router.push('/admin/usage-logs')}
                className="flex items-center gap-2 text-xs font-semibold text-muted hover:text-foreground transition-colors"
            >
                <ArrowLeft className="w-4 h-4" /> Back to Usage Logs
            </button>

            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
                <div>
                    <div className="flex items-center gap-2.5 mb-1">
                        <FileText className="w-5 h-5 text-primary" />
                        <h1 className="text-2xl font-extrabold text-foreground tracking-tight">Log Details</h1>
                    </div>
                    <p className="text-xs text-muted font-mono">{log.id}</p>
                </div>
                <StatusBadge status={log.status} />
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetaCard icon={Building2} label="Tenant / Bank" value={log.tenantName || log.callerService || 'System'} />
                <MetaCard icon={Cpu} label="Provider" value={log.provider} subValue={log.model} />
                <MetaCard icon={Clock} label="Timestamp" value={formatDate(log.createdAt)} />
                <MetaCard icon={Hash} label="Total Tokens" value={formatNumber(totalTokens)} subValue={`In: ${formatNumber(log.inputTokens || 0)}  ·  Out: ${formatNumber(log.outputTokens || 0)}`} />
            </div>

            {/* Cost Breakdown */}
            <div className="bg-card border border-border rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4">
                    <DollarSign className="w-4 h-4 text-success" />
                    <span className="text-xs font-bold text-foreground uppercase tracking-wider">Cost Breakdown</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-background rounded-lg p-3 border border-border">
                        <span className="text-[10px] text-muted uppercase font-semibold block">Input Cost</span>
                        <span className="text-sm font-bold text-foreground font-mono">{formatCurrency(log.inputCost || 0)}</span>
                    </div>
                    <div className="bg-background rounded-lg p-3 border border-border">
                        <span className="text-[10px] text-muted uppercase font-semibold block">Output Cost</span>
                        <span className="text-sm font-bold text-foreground font-mono">{formatCurrency(log.outputCost || 0)}</span>
                    </div>
                    <div className="bg-success/5 rounded-lg p-3 border border-success/20">
                        <span className="text-[10px] text-success uppercase font-semibold block">Total Cost</span>
                        <span className="text-sm font-bold text-success font-mono">{formatCurrency(log.totalCost || 0)}</span>
                    </div>
                </div>
            </div>

            {/* Error Message (if present) */}
            {log.errorMessage && (
                <div className="bg-danger/10 border border-danger/30 rounded-xl p-4 flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 text-danger shrink-0 mt-0.5" />
                    <div>
                        <span className="text-[11px] font-bold text-danger uppercase tracking-wider block mb-1">Error Details</span>
                        <pre className="text-xs font-mono text-danger/90 whitespace-pre-wrap break-words">{log.errorMessage}</pre>
                    </div>
                </div>
            )}

            {/* Request Data */}
            <DataSection
                title="Request Data — Sent to AI"
                data={formattedRequest}
                emptyLabel="No request data was captured for this call"
                variant="input"
            />

            {/* AI Response */}
            <DataSection
                title="AI Response / Reasoning"
                data={formattedResponse}
                emptyLabel="No response data was captured for this call"
                variant="output"
            />

            {/* Additional Metadata */}
            <div className="bg-card border border-border rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4">
                    <Coins className="w-4 h-4 text-primary" />
                    <span className="text-xs font-bold text-foreground uppercase tracking-wider">Additional Metadata</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2 text-xs">
                    <MetaRow label="Caller Service" value={log.callerService} />
                    <MetaRow label="Caller User ID" value={log.callerUserId} />
                    <MetaRow label="Tenant ID" value={log.tenantId} />
                    <MetaRow label="Conversation ID" value={log.callerConversationId} />
                </div>
            </div>
        </div>
    );
}

function MetaCard({
    icon: Icon,
    label,
    value,
    subValue,
}: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: string;
    subValue?: string;
}) {
    return (
        <div className="bg-card border border-border rounded-xl p-4 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
                <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
                <span className="text-[10px] text-muted uppercase font-semibold tracking-wider block">{label}</span>
                <span className="text-sm font-bold text-foreground block truncate" title={value}>{value}</span>
                {subValue && (
                    <span className="text-[10px] text-muted font-mono block truncate" title={subValue}>{subValue}</span>
                )}
            </div>
        </div>
    );
}

function MetaRow({ label, value }: { label: string; value?: string | null }) {
    return (
        <div className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-b-0">
            <span className="text-muted font-medium">{label}</span>
            <span className="font-mono text-foreground truncate max-w-[220px]" title={value || '—'}>{value || '—'}</span>
        </div>
    );
}

function DataSection({
    title,
    data,
    emptyLabel,
    variant,
}: {
    title: string;
    data: string | null;
    emptyLabel: string;
    variant: 'input' | 'output';
}) {
    const borderColor = variant === 'input' ? 'border-primary/30' : 'border-success/30';
    const labelColor = variant === 'input' ? 'text-primary' : 'text-success';
    const bgAccent = variant === 'input' ? 'bg-primary/5' : 'bg-success/5';

    return (
        <div className={`border ${borderColor} rounded-xl overflow-hidden ${bgAccent}`}>
            <div className={`flex items-center justify-between px-5 py-3 border-b ${borderColor}`}>
                <span className={`text-[11px] font-bold uppercase tracking-wider ${labelColor}`}>
                    {title}
                </span>
                {data && <CopyButton text={data} />}
            </div>
            <div className="px-5 py-4 max-h-[32rem] overflow-y-auto">
                {data ? (
                    <pre className="text-[11px] font-mono text-foreground/90 whitespace-pre-wrap break-words leading-relaxed">
                        {data}
                    </pre>
                ) : (
                    <span className="text-xs text-muted italic">{emptyLabel}</span>
                )}
            </div>
        </div>
    );
}
