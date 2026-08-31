import React, { useState } from 'react';
import { useUiStore } from '../../store/uiStore';
import { pluginService } from '../../services/plugin.service';
import { X, Zap, CheckCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { formatLatency } from '../../utils/formatters';

export const TestProviderModal: React.FC = () => {
  const { testModalOpen, setTestModalOpen, selectedTestPluginId } = useUiStore();
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    latencyMs: number;
    sampleOutput?: string;
    errorMessage?: string;
  } | null>(null);

  if (!testModalOpen || !selectedTestPluginId) return null;

  const handleRunTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await pluginService.testPlugin(selectedTestPluginId);
      setTestResult(res);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in duration-200">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-primary/20 text-primary">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-foreground text-base">Test Provider Connectivity</h3>
              <p className="text-xs text-mono text-muted">plugin: {selectedTestPluginId}</p>
            </div>
          </div>
          <button
            onClick={() => setTestModalOpen(false)}
            className="p-1 rounded-lg text-muted hover:text-foreground hover:bg-card-hover"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs text-muted">
            Fires a lightweight test completion ping against provider instance{' '}
            <span className="font-mono text-primary font-bold">{selectedTestPluginId}</span> to validate credentials, base URL endpoints, and model responsiveness before making it active.
          </p>

          {testResult && (
            <div className={`p-4 rounded-xl border ${
              testResult.success ? 'bg-success/10 border-success/30 text-success' : 'bg-danger/10 border-danger/30 text-danger'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold flex items-center gap-1.5">
                  {testResult.success ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                  {testResult.success ? 'Connectivity Verified (200 OK)' : 'Test Failed'}
                </span>
                <span className="font-mono text-xs font-semibold">{formatLatency(testResult.latencyMs)}</span>
              </div>
              <p className="text-xs font-mono bg-background/80 p-2.5 rounded border border-border text-foreground whitespace-pre-wrap leading-relaxed">
                {testResult.sampleOutput || testResult.errorMessage}
              </p>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              onClick={() => setTestModalOpen(false)}
              className="px-4 py-2 bg-card-hover border border-border text-foreground text-xs font-semibold rounded-lg"
            >
              Close
            </button>
            <button
              onClick={handleRunTest}
              disabled={testing}
              className="px-5 py-2 bg-primary hover:bg-primary-hover disabled:bg-border text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2"
            >
              {testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
              {testing ? 'Testing...' : 'Execute Test Ping'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
