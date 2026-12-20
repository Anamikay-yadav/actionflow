import { useMemo, useState } from 'react';
import {
  FilePlus2,
  FolderKanban,
  Search,
  Trash2,
  Workflow,
  X,
} from 'lucide-react';
import {
  PRIORITY_LEVELS,
  PROBLEM_CATEGORIES,
  PROBLEM_STATUSES,
  type PriorityLevel,
  type ProblemCategory,
  type ProblemRecord,
  type ProblemStatus,
} from '../types/actionflow';
import { formatShortDate } from '../utils/export';
import ConfirmModal from './ConfirmModal';
import { PriorityText } from './PriorityLabel';

interface ProblemManagementViewProps {
  problems: ProblemRecord[];
  compactTables: boolean;
  onUpdateStatus: (problemId: string, status: ProblemStatus) => void;
  onDeleteProblem: (problemId: string) => void;
  onViewAnalysis: (problemId: string) => void;
  onNavigateReport: () => void;
}

type SortKey = 'newest' | 'oldest' | 'priority' | 'title';

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

export default function ProblemManagementView({
  problems,
  compactTables,
  onUpdateStatus,
  onDeleteProblem,
  onViewAnalysis,
  onNavigateReport,
}: ProblemManagementViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<PriorityLevel | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<ProblemCategory | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<ProblemStatus | 'All'>('All');
  const [sortBy, setSortBy] = useState<SortKey>('newest');
  const [pendingDelete, setPendingDelete] = useState<ProblemRecord | null>(null);

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return problems
      .filter((p) => {
        if (priorityFilter !== 'All' && p.priority !== priorityFilter) return false;
        if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
        if (statusFilter !== 'All' && p.status !== statusFilter) return false;
        if (q) {
          const hay = `${p.id} ${p.title} ${p.description} ${p.category} ${p.location || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        if (sortBy === 'priority') return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        return a.title.localeCompare(b.title);
      });
  }, [problems, searchQuery, priorityFilter, categoryFilter, statusFilter, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    priorityFilter !== 'All' ||
    categoryFilter !== 'All' ||
    statusFilter !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setPriorityFilter('All');
    setCategoryFilter('All');
    setStatusFilter('All');
  };

  const rowPad = compactTables ? 'py-2.5' : 'py-3.5';

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">Record registry</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">
            Problem Management
          </h1>
        </div>
        <button
          type="button"
          onClick={onNavigateReport}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          <span>Report Problem</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, description, location, or ID..."
              aria-label="Search problems"
              className="w-full rounded-lg border border-slate-700/90 bg-[#090E1A] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
            />
          </div>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as PriorityLevel | 'All')}
            className="md:col-span-2 rounded-lg border border-slate-700/90 bg-[#090E1A] px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Priorities</option>
            {PRIORITY_LEVELS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as ProblemCategory | 'All')}
            className="md:col-span-2 rounded-lg border border-slate-700/90 bg-[#090E1A] px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Categories</option>
            {PROBLEM_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ProblemStatus | 'All')}
            className="md:col-span-3 rounded-lg border border-slate-700/90 bg-[#090E1A] px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {PROBLEM_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="tabular-nums">
            Showing {filteredProblems.length} of {problems.length}{' '}
            {problems.length === 1 ? 'problem' : 'problems'}
          </span>
          <div className="flex items-center gap-4">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-medium text-indigo-400 hover:text-indigo-300"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear filters
              </button>
            )}
            <label className="inline-flex items-center gap-2">
              <span>Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="rounded border border-slate-700 bg-[#090E1A] px-2 py-1 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="priority">Highest priority</option>
                <option value="title">Title A–Z</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* Empty States */}
      {problems.length === 0 ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-10 text-center">
          <FolderKanban className="mx-auto h-10 w-10 text-slate-500" aria-hidden="true" />
          <h2 className="mt-4 text-base font-semibold text-slate-100">No problem records yet</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-400">
            Report a real-world problem to begin tracking priorities, multi-agent AI analysis, and
            action plans.
          </p>
          <button
            type="button"
            onClick={onNavigateReport}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Report First Problem
          </button>
        </div>
      ) : filteredProblems.length === 0 ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-10 text-center">
          <h2 className="text-base font-semibold text-slate-100">No matching records</h2>
          <p className="mt-1.5 text-sm text-slate-400">
            Try adjusting your search query or clearing active filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl border border-slate-800/80 bg-[#0F1629] overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-800 bg-[#0D1424] text-xs font-medium text-slate-400">
                <tr>
                  <th className="px-5 py-3">Problem</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">AI Stages</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredProblems.map((problem) => {
                  const completedStages = problem.workflow
                    ? Object.values(problem.workflow.stages).filter((s) => s.status === 'completed').length
                    : 0;
                  return (
                    <tr key={problem.id} className="transition-colors hover:bg-slate-800/25">
                      <td className={`px-5 ${rowPad} max-w-[340px]`}>
                        <button
                          type="button"
                          onClick={() => onViewAnalysis(problem.id)}
                          className="block truncate text-left font-medium text-slate-100 hover:text-indigo-300 transition-colors max-w-full"
                        >
                          {problem.title}
                        </button>
                        <p className="mt-0.5 text-xs text-slate-500 truncate">
                          <span className="font-mono">{problem.id}</span>
                          {problem.location ? ` · ${problem.location}` : ''}
                        </p>
                      </td>
                      <td className={`px-4 ${rowPad} text-xs text-slate-300 whitespace-nowrap`}>
                        {problem.category}
                      </td>
                      <td className={`px-4 ${rowPad}`}>
                        <PriorityText priority={problem.priority} />
                      </td>
                      <td className={`px-4 ${rowPad}`}>
                        <select
                          aria-label={`Update status for ${problem.title}`}
                          value={problem.status}
                          onChange={(e) =>
                            onUpdateStatus(problem.id, e.target.value as ProblemStatus)
                          }
                          className="rounded-md border border-slate-700/80 bg-[#090E1A] px-2.5 py-1 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                        >
                          {PROBLEM_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className={`px-4 ${rowPad} font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap`}>
                        {completedStages}/4
                      </td>
                      <td className={`px-4 ${rowPad} font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap`}>
                        {formatShortDate(problem.createdAt)}
                      </td>
                      <td className={`px-5 ${rowPad} text-right`}>
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onViewAnalysis(problem.id)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-indigo-500/60 hover:text-indigo-300 whitespace-nowrap"
                          >
                            <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
                            Analysis
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(problem)}
                            aria-label={`Delete ${problem.title}`}
                            className="rounded-md border border-slate-700/80 p-1.5 text-slate-400 transition-colors hover:border-rose-500/50 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {filteredProblems.map((problem) => {
              const completedStages = problem.workflow
                ? Object.values(problem.workflow.stages).filter((s) => s.status === 'completed').length
                : 0;
              return (
                <article
                  key={problem.id}
                  className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onViewAnalysis(problem.id)}
                      className="text-left text-sm font-medium text-slate-100 hover:text-indigo-300"
                    >
                      {problem.title}
                    </button>
                    <PriorityText priority={problem.priority} />
                  </div>
                  <p className="text-xs text-slate-400">
                    {problem.category} · {formatShortDate(problem.createdAt)} ·{' '}
                    <span className="tabular-nums">{completedStages}/4 AI stages</span>
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
                    <select
                      aria-label={`Update status for ${problem.title}`}
                      value={problem.status}
                      onChange={(e) =>
                        onUpdateStatus(problem.id, e.target.value as ProblemStatus)
                      }
                      className="rounded-md border border-slate-700 bg-[#090E1A] px-2.5 py-1.5 text-xs text-slate-200"
                    >
                      {PROBLEM_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewAnalysis(problem.id)}
                        className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-indigo-300"
                      >
                        Analysis
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(problem)}
                        aria-label={`Delete ${problem.title}`}
                        className="rounded-md border border-slate-700 p-1.5 text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete problem record?"
        description={
          pendingDelete
            ? `This permanently deletes "${pendingDelete.title}", its multi-agent AI analysis, and all linked action plan tasks from local storage.`
            : ''
        }
        confirmLabel="Delete Record"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            onDeleteProblem(pendingDelete.id);
            setPendingDelete(null);
          }
        }}
      />
    </div>
  );
}
