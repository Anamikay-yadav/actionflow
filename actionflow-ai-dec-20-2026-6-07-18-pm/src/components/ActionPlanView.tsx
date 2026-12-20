import { useMemo, useState } from 'react';
import {
  CheckSquare,
  ListChecks,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import type { ActionTask, ProblemRecord } from '../types/actionflow';
import { generateId } from '../utils/storage';
import ConfirmModal from './ConfirmModal';
import { PriorityText } from './PriorityLabel';

interface ActionPlanViewProps {
  problems: ProblemRecord[];
  tasks: ActionTask[];
  onToggleTask: (taskId: string) => void;
  onAddTask: (task: ActionTask) => void;
  onDeleteTask: (taskId: string) => void;
  onViewProblemWorkflow: (problemId: string) => void;
}

export default function ActionPlanView({
  problems,
  tasks,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onViewProblemWorkflow,
}: ActionPlanViewProps) {
  const [problemFilter, setProblemFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProblemId, setNewProblemId] = useState<string>(problems[0]?.id || '');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPhase, setNewPhase] = useState('Short-Term');
  const [newResources, setNewResources] = useState('');
  const [newHours, setNewHours] = useState('2');
  const [formError, setFormError] = useState('');
  const [taskToDelete, setTaskToDelete] = useState<ActionTask | null>(null);

  const problemMap = useMemo(() => {
    const map = new Map<string, ProblemRecord>();
    problems.forEach((p) => map.set(p.id, p));
    return map;
  }, [problems]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (problemFilter !== 'all' && t.problemId !== problemFilter) return false;
      if (statusFilter === 'pending' && t.completed) return false;
      if (statusFilter === 'completed' && !t.completed) return false;
      return true;
    });
  }, [tasks, problemFilter, statusFilter]);

  const summary = useMemo(() => {
    const scoped =
      problemFilter === 'all' ? tasks : tasks.filter((t) => t.problemId === problemFilter);
    const completed = scoped.filter((t) => t.completed).length;
    const totalHours = scoped.reduce((sum, t) => sum + (Number(t.estimatedHours) || 0), 0);
    const remainingHours = scoped
      .filter((t) => !t.completed)
      .reduce((sum, t) => sum + (Number(t.estimatedHours) || 0), 0);
    return {
      total: scoped.length,
      completed,
      pending: scoped.length - completed,
      pct: scoped.length > 0 ? Math.round((completed / scoped.length) * 100) : 0,
      totalHours: Math.round(totalHours * 10) / 10,
      remainingHours: Math.round(remainingHours * 10) / 10,
    };
  }, [tasks, problemFilter]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetProblem = newProblemId || problems[0]?.id;
    if (!targetProblem) {
      setFormError('Report a problem first before adding an action task.');
      return;
    }
    if (newTitle.trim().length < 4) {
      setFormError('Enter a task title (at least 4 characters).');
      return;
    }
    const hours = Number(newHours);
    if (Number.isNaN(hours) || hours <= 0 || hours > 500) {
      setFormError('Estimated hours must be between 0.5 and 500.');
      return;
    }
    const resourcesList = newResources
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onAddTask({
      id: generateId('task'),
      problemId: targetProblem,
      title: newTitle.trim(),
      description: newDescription.trim() || 'Follow-up execution task.',
      phase: newPhase,
      suggestedResources: resourcesList.length > 0 ? resourcesList : ['Assigned owner'],
      estimatedEffort: `${hours <= 2 ? 'Low' : hours <= 6 ? 'Medium' : 'High'} (${hours} hrs)`,
      estimatedHours: hours,
      completed: false,
      createdAt: new Date().toISOString(),
      source: 'manual',
    });

    setNewTitle('');
    setNewDescription('');
    setNewResources('');
    setNewHours('2');
    setFormError('');
    setShowAddForm(false);
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">Execution tracker</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">
            Action Plan
          </h1>
        </div>
        <button
          type="button"
          disabled={problems.length === 0}
          onClick={() => {
            if (!newProblemId && problems[0]) setNewProblemId(problems[0].id);
            setShowAddForm((v) => !v);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Task</span>
        </button>
      </div>

      {/* Add Custom Task Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="rounded-xl border border-indigo-500/40 bg-[#0F1629] p-5 space-y-4 animate-fade-in"
          noValidate
        >
          <h2 className="text-sm font-semibold text-slate-100">Add custom action task</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="task-problem" className="block text-xs font-medium text-slate-300">
                Linked Problem
              </label>
              <select
                id="task-problem"
                value={newProblemId || problems[0]?.id || ''}
                onChange={(e) => setNewProblemId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090E1A] px-3 py-2 text-sm text-slate-100"
              >
                {problems.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="task-phase" className="block text-xs font-medium text-slate-300">
                Phase
              </label>
              <select
                id="task-phase"
                value={newPhase}
                onChange={(e) => setNewPhase(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090E1A] px-3 py-2 text-sm text-slate-100"
              >
                <option value="Immediate">Immediate</option>
                <option value="Short-Term">Short-Term</option>
                <option value="Stabilization">Stabilization</option>
                <option value="Prevention">Prevention</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-slate-300">
              Task Title
            </label>
            <input
              id="task-title"
              type="text"
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="e.g. Confirm temperature log after sensor replacement"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090E1A] px-3 py-2 text-sm text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="task-desc" className="block text-xs font-medium text-slate-300">
              Description
            </label>
            <textarea
              id="task-desc"
              rows={2}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Brief execution note or acceptance check..."
              className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090E1A] px-3 py-2 text-sm text-slate-100"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="task-res" className="block text-xs font-medium text-slate-300">
                Suggested Resources (comma-separated)
              </label>
              <input
                id="task-res"
                type="text"
                value={newResources}
                onChange={(e) => setNewResources(e.target.value)}
                placeholder="e.g. QA Lead, Calibration checklist"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090E1A] px-3 py-2 text-sm text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="task-hours" className="block text-xs font-medium text-slate-300">
                Est. Hours
              </label>
              <input
                id="task-hours"
                type="number"
                min="0.5"
                max="500"
                step="0.5"
                value={newHours}
                onChange={(e) => setNewHours(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#090E1A] px-3 py-2 text-sm font-mono text-slate-100 tabular-nums"
              />
            </div>
          </div>
          {formError && (
            <p className="text-xs text-rose-400" role="alert">
              {formError}
            </p>
          )}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
            >
              Save Task
            </button>
          </div>
        </form>
      )}

      {/* Summary & Filters */}
      <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5 space-y-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-400">Completion</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
              {summary.pct}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Completed</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
              {summary.completed}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Pending</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-amber-300 tabular-nums">
              {summary.pending}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Remaining Effort</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
              {summary.remainingHours}h
            </p>
          </div>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-500 transition-all duration-300"
            style={{ width: `${summary.pct}%` }}
          />
        </div>

        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#090E1A] p-1 w-fit">
            {(['all', 'pending', 'completed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter action tasks by problem"
            value={problemFilter}
            onChange={(e) => setProblemFilter(e.target.value)}
            className="rounded-lg border border-slate-700/90 bg-[#090E1A] px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none max-w-full sm:max-w-xs"
          >
            <option value="all">All Problems ({problems.length})</option>
            {problems.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title.length > 44 ? `${p.title.slice(0, 44)}…` : p.title}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Task List */}
      {tasks.length === 0 ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-10 text-center">
          <ListChecks className="mx-auto h-10 w-10 text-slate-500" aria-hidden="true" />
          <h2 className="mt-4 text-base font-semibold text-slate-100">No action tasks generated yet</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-400">
            Run the 4-stage AI Workflow on any problem to populate prioritized action plan tasks
            with suggested resources and hour estimates.
          </p>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-8 text-center text-sm text-slate-400">
          No tasks match the current filter.
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800/80 bg-[#0F1629] divide-y divide-slate-800/70">
          {filteredTasks.map((task) => {
            const parent = problemMap.get(task.problemId);
            return (
              <div
                key={task.id}
                className="flex flex-col gap-3 p-5 transition-colors hover:bg-slate-800/20 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={task.completed ? `Mark "${task.title}" pending` : `Mark "${task.title}" completed`}
                    className={`mt-0.5 shrink-0 transition-colors ${
                      task.completed ? 'text-emerald-400' : 'text-slate-500 hover:text-indigo-400'
                    }`}
                  >
                    {task.completed ? (
                      <CheckSquare className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Square className="h-5 w-5" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        task.completed ? 'text-slate-500 line-through' : 'text-slate-100'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {task.description}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span className="text-indigo-300 font-medium">{task.phase}</span>
                      <span aria-hidden="true">·</span>
                      <span>Resources: {task.suggestedResources.join(', ')}</span>
                      {parent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => onViewProblemWorkflow(parent.id)}
                            className="text-slate-300 hover:text-indigo-300 underline-offset-2 hover:underline truncate max-w-[260px]"
                          >
                            {parent.title}
                          </button>
                        </>
                      )}
                      {parent && <PriorityText priority={parent.priority} />}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0 pl-8 sm:pl-0">
                  <div className="text-left sm:text-right">
                    <p className="font-mono text-xs font-medium text-slate-200 tabular-nums whitespace-nowrap">
                      {task.estimatedHours} hrs
                    </p>
                    <p className="text-[11px] text-slate-500 whitespace-nowrap">
                      {task.source === 'ai' ? 'AI generated' : 'Custom task'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTaskToDelete(task)}
                    aria-label={`Delete task ${task.title}`}
                    className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-800 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(taskToDelete)}
        title="Delete action task?"
        description={
          taskToDelete
            ? `Remove "${taskToDelete.title}" from your action plan?`
            : ''
        }
        confirmLabel="Delete Task"
        destructive
        onCancel={() => setTaskToDelete(null)}
        onConfirm={() => {
          if (taskToDelete) {
            onDeleteTask(taskToDelete.id);
            setTaskToDelete(null);
          }
        }}
      />
    </div>
  );
}
