import { useEffect, useState, useCallback, useRef } from 'react';
import { healthCheck, type HealthCheckResult } from '@/services/api';
import { AlertTriangle, X, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';

export default function HealthCheckBar() {
  const [failures, setFailures] = useState<HealthCheckResult[]>([]);
  const [checking, setChecking] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const dismissedRef = useRef(false);
  const autoRetryRef = useRef<number | null>(null);

  const clearAutoRetry = useCallback(() => {
    if (autoRetryRef.current !== null) {
      window.clearTimeout(autoRetryRef.current);
      autoRetryRef.current = null;
    }
  }, []);

  const runCheck = useCallback(async (fromUser = false) => {
    clearAutoRetry();
    setChecking(true);
    if (fromUser) {
      dismissedRef.current = false;
      setDismissed(false);
    }
    const results = await healthCheck.runAll();
    const failed = results.filter((r) => !r.ok);
    setFailures(failed);
    setChecking(false);

    if (failed.length > 0 && !dismissedRef.current) {
      autoRetryRef.current = window.setTimeout(() => {
        runCheck(false);
      }, 15000);
    }
  }, [clearAutoRetry]);

  useEffect(() => {
    runCheck(false);
    return () => clearAutoRetry();
  }, [runCheck, clearAutoRetry]);

  const handleDismiss = () => {
    clearAutoRetry();
    dismissedRef.current = true;
    setDismissed(true);
  };

  if (failures.length === 0 || dismissed) {
    return null;
  }

  return (
    <div className="bg-amber-600/95 backdrop-blur-sm border-b border-amber-500 shrink-0 animate-slide-down">
      <div className="px-4 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <AlertTriangle className="w-4 h-4 text-amber-100 shrink-0" />
          <span className="text-sm font-medium text-amber-50 truncate">
            {failures.length} 个接口不可用，请检查服务
          </span>
          {failures.length > 1 && (
            <button
              onClick={() => setExpanded((v) => !v)}
              className="p-1 text-amber-200 hover:text-amber-50 transition-colors rounded hover:bg-amber-500/50 shrink-0"
            >
              {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => runCheck(true)}
            disabled={checking}
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-amber-900 bg-amber-200 hover:bg-amber-100 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-3 h-3 ${checking ? 'animate-spin' : ''}`} />
            {checking ? '检查中...' : '重试'}
          </button>
          <button
            onClick={handleDismiss}
            className="p-1 text-amber-200 hover:text-amber-50 transition-colors rounded hover:bg-amber-500/50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      {(expanded || failures.length === 1) && failures.length > 0 && (
        <div className="px-4 pb-3 pt-0 border-t border-amber-500/60">
          <ul className="space-y-1.5 mt-2">
            {failures.map((f) => (
              <li key={f.name} className="flex items-start gap-2 text-xs text-amber-50/95">
                <span className="font-semibold text-amber-100 shrink-0 w-16">{f.name}：</span>
                <span className="break-all">
                  {f.error || '未知错误'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
