import React from 'react';

interface StatusBadgeProps {
  status: 'UP' | 'DOWN' | 'DEGRADED' | 'active' | 'configured' | 'success' | 'error' | 'timeout' | string;
  label?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const normalized = status.toLowerCase();

  let colorClasses = 'bg-background border-border text-muted';
  if (['up', 'active', 'configured', 'success'].includes(normalized)) {
    colorClasses = 'bg-success/15 border-success/30 text-success';
  } else if (['down', 'error'].includes(normalized)) {
    colorClasses = 'bg-danger/15 border-danger/30 text-danger';
  } else if (['degraded', 'timeout', 'unconfigured'].includes(normalized)) {
    colorClasses = 'bg-warning/15 border-warning/30 text-warning';
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${colorClasses}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
      {label || status.toUpperCase()}
    </span>
  );
};
