import { useMemo } from 'react';
import { BarChart3, Database, FilePlus2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  PRIORITY_LEVELS,
  type ActionTask,
  type PageId,
  type ProblemRecord,
} from '../types/actionflow';
import { priorityChartColor } from './PriorityLabel';

interface AnalyticsViewProps {
  problems: ProblemRecord[];
  tasks: ActionTask[];
  onNavigate: (page: PageId) => void;
  onLoadExamples: () => void;
}

export default function AnalyticsView({
  problems,
  tasks,
  onNavigate,
  onLoadExamples,
}: AnalyticsViewProps) {
  const categoryData = useMemo(() => {
    const counts = new Map<string, number>();
    problems.forEach((p) => {
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [problems]);

  const priorityData = useMemo(
    () =>
      PRIORITY_LEVELS.map((level) => ({
        name: level,
        value: problems.filter((p) => p.priority === level).length,
        color: priorityChartColor(level),
      })).filter((d) => d.value > 0),
    [problems]
  );

  const taskStatusData = useMemo(() => {
    const completed = tasks.filter((t) => t.completed).length;
    const pending = tasks.length - completed;
    const completedHrs = Math.round(
      tasks.filter((t) => t.completed).reduce((s, t) => s + t.estimatedHours, 0) * 10
    ) / 10;
    const pendingHrs = Math.round(
      tasks.filter((t) => !t.completed).reduce((s, t) => s + t.estimatedHours, 0) * 10
    ) / 10;

    return [
      { name: 'Pending', count: pending, hours: pendingHrs, color: '#F59E0B' },
      { name: 'Completed', count: completed, hours: completedHrs, color: '#10B981' },
    ];
  }, [tasks]);

  const trendData = useMemo(() => {
    const buckets: { key: string; label: string; submitted: number; resolved: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      buckets.push({
        key: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        submitted: 0,
        resolved: 0,
      });
    }
    problems.forEach((p) => {
      const createdBucket = buckets.find((b) => b.key === p.createdAt.slice(0, 10));
      if (createdBucket) createdBucket.submitted += 1;
      if (p.resolvedAt) {
        const resolvedBucket = buckets.find((b) => b.key === p.resolvedAt?.slice(0, 10));
        if (resolvedBucket) resolvedBucket.resolved += 1;
      }
    });
    return buckets;
  }, [problems]);

  const metrics = useMemo(() => {
    const resolved = problems.filter((p) => p.status === 'Resolved').length;
    const analyzed = problems.filter(
      (p) =>
        p.workflow &&
        Object.values(p.workflow.stages).every((s) => s.status === 'completed')
    ).length;
    const totalHours = Math.round(
      tasks.reduce((sum, t) => sum + (Number(t.estimatedHours) || 0), 0) * 10
    ) / 10;
    const completionPct =
      tasks.length > 0
        ? Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100)
        : 0;
    return {
      resolutionPct: problems.length > 0 ? Math.round((resolved / problems.length) * 100) : 0,
      analyzed,
      totalHours,
      completionPct,
    };
  }, [problems, tasks]);

  if (problems.length === 0) {
    return (
      <div className="animate-fade-in rounded-xl border border-slate-800/80 bg-[#0F1629] p-10 text-center">
        <BarChart3 className="mx-auto h-10 w-10 text-slate-500" aria-hidden="true" />
        <h1 className="mt-4 text-lg font-semibold text-slate-100">Analytics need workspace data</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
          Submit problems and action tasks to visualize category trends, priority breakdown,
          resolution velocity, and task completion.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Report Problem
          </button>
          <button
            type="button"
            onClick={onLoadExamples}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            <Database className="h-4 w-4" aria-hidden="true" />
            Load Example Cases
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-400">Live workspace telemetry</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">Analytics</h1>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5">
          <p className="text-xs text-slate-400">Resolution Rate</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
            {metrics.resolutionPct}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5">
          <p className="text-xs text-slate-400">AI Workflows Completed</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-indigo-300 tabular-nums">
            {metrics.analyzed}/{problems.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5">
          <p className="text-xs text-slate-400">Task Completion</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {metrics.completionPct}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5">
          <p className="text-xs text-slate-400">Estimated Total Effort</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {metrics.totalHours}h
          </p>
        </div>
      </div>

      {/* Row 1: Category & Priority */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5 lg:col-span-7">
          <h2 className="text-sm font-semibold text-slate-100">Category Distribution</h2>
          <p className="mt-0.5 text-xs text-slate-400">Volume of reported problems by category</p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={{ stroke: '#1E293B' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={120}
                  tick={{ fill: '#CBD5E1', fontSize: 12 }}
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
                <Bar dataKey="count" name="Problems" fill="#6366F1" radius={[0, 6, 6, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-100">Priority Mix</h2>
          <p className="mt-0.5 text-xs text-slate-400">Share of problems across urgency tiers</p>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={priorityData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={3}
                  stroke="#0F1629"
                  strokeWidth={2}
                >
                  {priorityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1424',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs">
            {priorityData.map((item) => (
              <span key={item.name} className="inline-flex items-center gap-1.5 text-slate-300 tabular-nums">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                {item.name}: {item.value}
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Row 2: 14-Day Trend & Pending vs Completed Tasks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">Resolution Trend (14 Days)</h2>
              <p className="mt-0.5 text-xs text-slate-400">Daily submissions vs resolved closures</p>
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
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="anaSubGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="anaResGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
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
                  fill="url(#anaSubGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#anaResGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5 lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-100">Pending vs Completed Tasks</h2>
          <p className="mt-0.5 text-xs text-slate-400">Action plan progress by task count and effort hours</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={taskStatusData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#CBD5E1', fontSize: 12 }}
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
                <Bar dataKey="count" name="Tasks" radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {taskStatusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
                <Bar dataKey="hours" name="Est. Hours" fill="#475569" radius={[6, 6, 0, 0]} maxBarSize={52} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
