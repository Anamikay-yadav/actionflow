import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  FilePlus2,
  FolderKanban,
  Workflow,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ActionTask, ActivityEvent, PageId, ProblemRecord } from '../types/actionflow';
import { PRIORITY_LEVELS } from '../types/actionflow';
import { formatDateTime, formatShortDate } from '../utils/export';
import { priorityChartColor, PriorityText, StatusText } from './PriorityLabel';

interface DashboardViewProps {
  problems: ProblemRecord[];
  tasks: ActionTask[];
  activity: ActivityEvent[];
  userName: string;
  onNavigate: (page: PageId) => void;
  onSelectProblem: (problemId: string, targetPage: 'workflow' | 'problems') => void;
  onLoadExamples: () => void;
}

export default function DashboardView({
  problems,
  tasks,
  activity,
  userName,
  onNavigate,
  onSelectProblem,
  onLoadExamples,
}: DashboardViewProps) {
  const stats = useMemo(() => {
    const active = problems.filter((p) => p.status !== 'Archived');
    const pending = active.filter((p) => p.status === 'Open' || p.status === 'In Progress');
    const critical = active.filter((p) => p.priority === 'Critical' && p.status !== 'Resolved');
    const resolved = active.filter((p) => p.status === 'Resolved');
    const completedTasks = tasks.filter((t) => t.completed).length;
    return {
      total: problems.length,
      pending: pending.length,
      critical: critical.length,
      resolved: resolved.length,
      resolutionRate:
        active.length > 0 ? Math.round((resolved.length / active.length) * 100) : 0,
      completedTasks,
      totalTasks: tasks.length,
    };
  }, [problems, tasks]);

  const priorityData = useMemo(
    () =>
      PRIORITY_LEVELS.map((level) => ({
        name: level,
        count: problems.filter((p) => p.priority === level && p.status !== 'Archived').length,
        color: priorityChartColor(level),
      })),
    [problems]
  );

  const trendData = useMemo(() => {
    const days: { key: string; label: string; submitted: number; resolved: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      days.push({ key, label, submitted: 0, resolved: 0 });
    }
    problems.forEach((p) => {
      const cKey = p.createdAt.slice(0, 10);
      const cBucket = days.find((d) => d.key === cKey);
      if (cBucket) cBucket.submitted += 1;

      if (p.resolvedAt) {
        const rKey = p.resolvedAt.slice(0, 10);
        const rBucket = days.find((d) => d.key === rKey);
        if (rBucket) rBucket.resolved += 1;
      }
    });
    return days;
  }, [problems]);

  const recentProblems = useMemo(
    () =>
      [...problems]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 5),
    [problems]
  );

  const recentActivity = useMemo(() => activity.slice(0, 6), [activity]);

  if (problems.length === 0) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="rounded-xl border border-slate-800/90 bg-gradient-to-br from-[#10192E] via-[#0D1424] to-[#090E1A] p-8 sm:p-10">
          <p className="text-xs font-medium text-indigo-300">Welcome back, {userName}</p>
          <h1 className="mt-2 max-w-2xl text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl text-balance">
            Ready to turn operational problems into structured action plans.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
            Your workspace currently has no submitted problems. Report a real-world issue to run
            the four-stage Gemini workflow (Analysis, Planning, Resource Allocation, and Review),
            or load optional example cases to explore charts and exports right away.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 whitespace-nowrap"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              <span>Report First Problem</span>
            </button>
            <button
              type="button"
              onClick={onLoadExamples}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <Database className="h-4 w-4" aria-hidden="true" />
              <span>Load Example Cases</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { num: '01', name: 'Analysis Agent', desc: 'Root causes, category validation, priority, and impact scope.' },
            { num: '02', name: 'Planning Agent', desc: 'Evaluates solution options and drafts sequential action steps.' },
            { num: '03', name: 'Resource Allocation', desc: 'Maps roles, tools, effort estimates, and scheduling notes.' },
            { num: '04', name: 'Review Agent', desc: 'Audits blind spots, risks, mitigations, and final readiness.' },
          ].map((stage) => (
            <div
              key={stage.num}
              className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5"
            >
              <span className="font-mono text-xs text-indigo-400 tabular-nums">{stage.num}.</span>
              <h2 className="mt-1.5 text-sm font-semibold text-slate-100">{stage.name}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{stage.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">Workspace overview</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">
            Welcome back, {userName}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('actions')}
            className="rounded-lg border border-slate-700/90 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            View Action Plan
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            <span>Report Problem</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Problems</span>
            <FolderKanban className="h-4 w-4 text-slate-500" aria-hidden="true" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-50 tabular-nums">
            {stats.total}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {stats.completedTasks}/{stats.totalTasks} action tasks completed
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Pending Resolution</span>
            <Clock className="h-4 w-4 text-amber-400" aria-hidden="true" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-50 tabular-nums">
            {stats.pending}
          </p>
          <p className="mt-1 text-xs text-slate-400">Open or actively in progress</p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Active Critical</span>
            <AlertTriangle className="h-4 w-4 text-rose-400" aria-hidden="true" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-rose-400 tabular-nums">
            {stats.critical}
          </p>
          <p className="mt-1 text-xs text-slate-400">Unresolved urgent cases</p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Resolved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-emerald-400 tabular-nums">
            {stats.resolved}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {stats.resolutionRate}% resolution rate
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Priority Distribution</h2>
              <p className="mt-0.5 text-xs text-slate-400">Active problems by severity</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
            >
              Details
            </button>
          </div>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={{ stroke: '#1E293B' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0D1424',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Bar dataKey="count" name="Problems" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {priorityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Resolution Activity (7 Days)</h2>
              <p className="mt-0.5 text-xs text-slate-400">Submitted vs resolved cases over the past week</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-indigo-500" aria-hidden="true" />
                Submitted
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-emerald-500" aria-hidden="true" />
                Resolved
              </span>
            </div>
          </div>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashSubGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="dashResGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={{ stroke: '#1E293B' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1424',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="submitted"
                  name="Submitted"
                  stroke="#6366F1"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#dashSubGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#10B981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#dashResGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Bottom Row: Recent Problems & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] lg:col-span-8 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-100">Recent Problems</h2>
            <button
              type="button"
              onClick={() => onNavigate('problems')}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
            >
              <span>Manage All</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="divide-y divide-slate-800/70">
            {recentProblems.map((problem) => (
              <div
                key={problem.id}
                className="flex flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-slate-800/30 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onSelectProblem(problem.id, 'workflow')}
                    className="truncate text-left text-sm font-medium text-slate-100 hover:text-indigo-300 transition-colors block max-w-full"
                  >
                    {problem.title}
                  </button>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span>{problem.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatShortDate(problem.createdAt)}</span>
                    {problem.isExample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-500">Example template</span>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <PriorityText priority={problem.priority} />
                  <StatusText status={problem.status} />
                  <button
                    type="button"
                    onClick={() => onSelectProblem(problem.id, 'workflow')}
                    title="Open AI Workflow"
                    className="rounded-md border border-slate-700/80 p-1.5 text-slate-300 transition-colors hover:border-indigo-500/60 hover:text-indigo-300"
                  >
                    <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] lg:col-span-4">
          <div className="border-b border-slate-800/80 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-100">Recent Activity</h2>
          </div>
          {recentActivity.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-slate-500">
              No workspace activity logged yet.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800/70">
              {recentActivity.map((event) => (
                <li key={event.id} className="px-5 py-3">
                  <p className="text-xs leading-relaxed text-slate-200">{event.message}</p>
                  <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                    {formatDateTime(event.timestamp)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
