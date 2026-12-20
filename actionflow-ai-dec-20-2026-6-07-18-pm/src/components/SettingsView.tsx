import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Loader2,
  LogOut,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  PROBLEM_CATEGORIES,
  type AppPreferences,
  type ProblemCategory,
  type UserSession,
} from '../types/actionflow';
import {
  fetchHealthStatus,
  testGeminiConnection,
  type HealthResponse,
  type PingResponse,
} from '../utils/api';
import { estimateStorageUsageKb } from '../utils/storage';
import ConfirmModal from './ConfirmModal';

interface SettingsViewProps {
  preferences: AppPreferences;
  session: UserSession;
  problemsCount: number;
  tasksCount: number;
  onUpdatePreferences: (prefs: AppPreferences) => void;
  onLoadExamples: () => void;
  onResetAllData: () => void;
  onSignOut: () => void;
}

export default function SettingsView({
  preferences,
  session,
  problemsCount,
  tasksCount,
  onUpdatePreferences,
  onLoadExamples,
  onResetAllData,
  onSignOut,
}: SettingsViewProps) {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState('');
  const [pingResult, setPingResult] = useState<PingResponse | null>(null);
  const [pinging, setPinging] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [storageKb, setStorageKb] = useState(() => estimateStorageUsageKb());

  useEffect(() => {
    let active = true;
    fetchHealthStatus()
      .then((res) => {
        if (active) setHealth(res);
      })
      .catch((err) => {
        if (active) setHealthError(err instanceof Error ? err.message : 'Unable to reach server.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setStorageKb(estimateStorageUsageKb());
  }, [problemsCount, tasksCount]);

  const handleTestConnection = async () => {
    setPinging(true);
    setPingResult(null);
    const result = await testGeminiConnection();
    setPingResult(result);
    setPinging(false);
  };

  const updatePref = <K extends keyof AppPreferences>(key: K, value: AppPreferences[K]) => {
    onUpdatePreferences({ ...preferences, [key]: value });
    setSavedNotice('Preferences saved');
    setTimeout(() => setSavedNotice(''), 2000);
  };

  return (
    <div className="animate-fade-in max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-slate-400">Configuration & status</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">Settings</h1>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {savedNotice}
          </span>
        )}
      </div>

      {/* Gemini API Connection Status (no key inputs) */}
      <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Gemini AI Connection</h2>
            <p className="mt-1 text-xs text-slate-400">
              All Gemini requests run through the ActionFlow server route. Credentials are managed
              externally in <strong className="text-slate-300">Settings &gt; Secrets</strong>.
            </p>
          </div>
          <button
            type="button"
            disabled={pinging}
            onClick={() => void handleTestConnection()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {pinging ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Testing…
              </>
            ) : (
              <>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Verify Live Connection
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-slate-800/80 pt-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-400">Server Configuration</p>
            {healthError ? (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-rose-400">
                <WifiOff className="h-4 w-4" aria-hidden="true" />
                Server unreachable
              </p>
            ) : !health ? (
              <p className="mt-1.5 text-sm text-slate-400">Checking server…</p>
            ) : health.geminiConfigured ? (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400">
                <Wifi className="h-4 w-4" aria-hidden="true" />
                Configured on server
              </p>
            ) : (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-amber-300">
                <WifiOff className="h-4 w-4" aria-hidden="true" />
                Key not detected in environment
              </p>
            )}
          </div>
          <div>
            <p className="text-xs text-slate-400">Active Model</p>
            <p className="mt-1.5 font-mono text-sm text-slate-200">
              {health?.model || 'gemini-helium'}
            </p>
          </div>
        </div>

        {pingResult && (
          <div
            className={`rounded-lg border p-3 text-xs ${
              pingResult.connected
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
            }`}
          >
            {pingResult.connected ? (
              <span className="tabular-nums">
                Connection verified successfully using {pingResult.model} ({pingResult.latencyMs} ms).
              </span>
            ) : (
              <span>{pingResult.error || 'Live verification failed.'}</span>
            )}
          </div>
        )}
      </section>

      {/* Workspace Preferences */}
      <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Application Preferences</h2>
          <p className="mt-1 text-xs text-slate-400">
            Customize defaults for problem intake, tables, and printable PDF reports.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="pref-org" className="block text-xs font-medium text-slate-300">
              Workspace / Organization Name
            </label>
            <input
              id="pref-org"
              type="text"
              value={preferences.organizationName}
              onChange={(e) => updatePref('organizationName', e.target.value)}
              maxLength={80}
              className="mt-1.5 w-full rounded-lg border border-slate-700/90 bg-[#090E1A] px-3.5 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pref-cat" className="block text-xs font-medium text-slate-300">
              Default Problem Category
            </label>
            <select
              id="pref-cat"
              value={preferences.defaultCategory}
              onChange={(e) => updatePref('defaultCategory', e.target.value as ProblemCategory)}
              className="mt-1.5 w-full rounded-lg border border-slate-700/90 bg-[#090E1A] px-3.5 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {PROBLEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-800/80 pt-4">
          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-200">
                Open AI Workflow automatically on submit
              </p>
              <p className="text-xs text-slate-400">
                Navigate straight to the live 4-stage progress view after submitting a problem.
              </p>
            </div>
            <input
              type="checkbox"
              checked={preferences.autoOpenAnalysisAfterSubmit}
              onChange={(e) => updatePref('autoOpenAnalysisAfterSubmit', e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-600 bg-[#090E1A] text-indigo-600 focus:ring-indigo-500"
            />
          </label>

          <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-200">Compact table density</p>
              <p className="text-xs text-slate-400">
                Reduce row padding in Problem Management for higher scan density.
              </p>
            </div>
            <input
              type="checkbox"
              checked={preferences.compactTables}
              onChange={(e) => updatePref('compactTables', e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-600 bg-[#090E1A] text-indigo-600 focus:ring-indigo-500"
            />
          </label>
        </div>
      </section>

      {/* Account Session */}
      <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Active Profile</h2>
          <p className="mt-1 text-xs text-slate-400">
            Signed in as <span className="text-slate-200 font-medium">{session.name}</span> ·{' '}
            {session.role} · {session.email}
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </section>

      {/* Local Storage & Data Reset */}
      <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Local Storage & Data Reset</h2>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            Currently storing {problemsCount} {problemsCount === 1 ? 'problem' : 'problems'} and{' '}
            {tasksCount} action {tasksCount === 1 ? 'task' : 'tasks'} ({storageKb} KB in browser
            LocalStorage).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onLoadExamples}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Load Example Cases</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/20 whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset All Data</span>
          </button>
        </div>
      </section>

      <ConfirmModal
        open={confirmReset}
        title="Reset all workspace data?"
        description="This permanently removes all submitted problems, AI multi-agent analyses, action plan tasks, and activity logs from browser LocalStorage. Your profile session remains active."
        confirmLabel="Reset All Data"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetAllData();
          setConfirmReset(false);
        }}
      />
    </div>
  );
}
