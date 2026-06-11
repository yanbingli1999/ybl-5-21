import { useEffect, useState, useCallback } from 'react';
import { healthCheck, type HealthCheckResult } from '@/services/api';
import { AlertTriangle, X, RefreshCw } from 'lucide-react';

export default function HealthCheckBar() {
  const [failures, setFailures] = useState<HealthCheckResult[]>([]);
  const [checking, setChecking] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  const runCheck = useCallback(async () => {
    setChecking(true);
    setDismissed(false);
    const results = await healthCheck.runAll();
    const failed = results.filter((r) => !r.ok);
    setFailures(failed);
    setChecking(false);
  }, []);

  useEffect(() => {
    runCheck();
  }, [runCheck]);

  useEffect(() => {
    if (failures.length > 0 && !checking) {
      const timer = setTimeout(() => {
        runCheck();
      }, 15000);
      return () => clearTimeout(timer);
    }
  }, [failures, checking, runCheck]);

  if (failures.length === 0 || dismissed) {
    return null;
  }

  return (
    <div className="bg-amber-600/95 backdrop-blur-sm border-b border-amber-500 px-4 py-2 flex items-center justify-between gap-3 shrink-0 animate-pulse-once">
      <div className="flex items-center gap-2 min-w-0">
        <AlertTriangle className="w-4 h-4 text-amber-100 shrink-0" />
        <span className="text-sm text-amber-50 truncate">
          {failures.map((f) => f.name).join('、')}不可用
          {failures.length === 1 && failures[0].error ? `：${failures[0].error}` : ''}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={runCheck}
          disabled={checking}
          className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-amber-900 bg-amber-200 hover:bg-amber-100 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-3 h-3 ${checking ? 'animate-spin' : ''}`} />
          {checking ? '检查中...' : '重试'}
        </button>
        <button
          onClick={() => setDismissed(true)}
          className="p-1 text-amber-200 hover:text-amber-50 transition-colors rounded hover:bg-amber-500/50"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
