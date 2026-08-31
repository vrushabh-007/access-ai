import React from 'react';
import { PluginManifest } from '../../types';
import { StatusBadge } from './StatusBadge';
import { Cpu, CheckCircle, AlertTriangle, ShieldCheck, Zap, Trash2, Settings2 } from 'lucide-react';

interface ProviderCardProps {
    plugin: PluginManifest;
    onTest?: (pluginId: string) => void;
    onEdit?: (instanceKey: string) => void;
    onDelete?: (instanceKey: string) => void;
}

export const ProviderCard: React.FC<ProviderCardProps> = ({ plugin, onTest, onEdit, onDelete }) => {
    const isCustom = plugin.id.startsWith('custom:');
    const instanceKey = isCustom ? plugin.id.replace('custom:', '') : '';

    return (
        <div className={`bg-card border rounded-xl p-5 transition-all duration-200 shadow-sm relative flex flex-col justify-between ${
            plugin.configured ? 'border-primary/40 hover:border-primary' : 'border-border hover:border-border'
        }`}>
            <div>
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-lg bg-primary/15 text-primary">
                            <Cpu className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="font-bold text-foreground text-base tracking-tight">{plugin.displayName}</h3>
                                {isCustom && (
                                    <span className="px-1.5 py-0.5 bg-primary/20 text-primary text-[10px] font-semibold rounded font-mono">
                                        CUSTOM DB
                                    </span>
                                )}
                            </div>
                            <span className="text-xs font-mono text-muted">id: {plugin.id}</span>
                        </div>
                    </div>
                </div>

                <p className="text-xs text-muted mb-4 line-clamp-2 leading-relaxed">
                    {plugin.description || 'Interchangeable LLM provider plugin module.'}
                </p>

                <div className="space-y-2 mb-5">
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-muted flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-primary" /> Configuration Status:</span>
                        {plugin.configured ? (
                            <span className="text-success font-semibold flex items-center gap-1">
                                <CheckCircle className="w-3.5 h-3.5" /> Configured
                            </span>
                        ) : (
                            <span className="text-warning font-semibold flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5" /> Unconfigured
                            </span>
                        )}
                    </div>

                    <div className="flex items-center justify-between text-xs">
                        <span className="text-muted">Required Config Fields:</span>
                        <span className="font-mono text-xs text-muted">
                            {plugin.requiredConfigFields.length === 0 ? 'None (Mock)' : plugin.requiredConfigFields.join(', ')}
                        </span>
                    </div>
                </div>
            </div>

            <div className="pt-4 border-t border-border flex items-center gap-2">
                {onTest && (
                    <button
                        onClick={() => onTest(plugin.id)}
                        className="flex-1 py-2 px-3 bg-card-hover border border-border hover:border-primary/50 text-foreground text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5"
                    >
                        <Zap className="w-3.5 h-3.5 text-warning" /> Test
                    </button>
                )}

                {isCustom && onEdit && (
                    <button
                        onClick={() => onEdit(instanceKey)}
                        className="flex-1 py-2 px-3 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
                    >
                        <Settings2 className="w-3.5 h-3.5" /> Edit
                    </button>
                )}

                {isCustom && onDelete && (
                    <button
                        onClick={() => {
                            if (window.confirm(`Delete custom provider plugin instance '${instanceKey}'?`)) {
                                onDelete(instanceKey);
                            }
                        }}
                        className="p-2 bg-card-hover border border-border hover:border-red-500 hover:text-red-500 text-muted rounded-lg transition-colors"
                        title="Delete Custom Plugin"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                )}
            </div>
        </div>
    );
};
