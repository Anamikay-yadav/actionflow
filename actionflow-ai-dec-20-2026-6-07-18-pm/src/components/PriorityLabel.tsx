import { AlertCircle, ArrowUpCircle, CheckCircle2, Clock, MinusCircle, Archive } from 'lucide-react';
import type { PriorityLevel, ProblemStatus } from '../types/actionflow';

export function PriorityText({ priority }: { priority: PriorityLevel }) {
  const styles: Record<PriorityLevel, { color: string; Icon: typeof AlertCircle }> = {
    Critical: { color: 'text-rose-400', Icon: AlertCircle },
    High: { color: 'text-amber-400', Icon: ArrowUpCircle },
    Medium: { color: 'text-indigo-300', Icon: MinusCircle },
    Low: { color: 'text-slate-400', Icon: MinusCircle },
  };
  const { color, Icon } = styles[priority];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${color}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{priority}</span>
    </span>
  );
}

export function StatusText({ status }: { status: ProblemStatus }) {
  const styles: Record<ProblemStatus, { color: string; Icon: typeof Clock }> = {
    Open: { color: 'text-sky-400', Icon: Clock },
    'In Progress': { color: 'text-amber-300', Icon: Clock },
    Resolved: { color: 'text-emerald-400', Icon: CheckCircle2 },
    Archived: { color: 'text-slate-500', Icon: Archive },
  };
  const { color, Icon } = styles[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${color}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function priorityChartColor(priority: PriorityLevel): string {
  switch (priority) {
    case 'Critical':
      return '#F43F5E';
    case 'High':
      return '#F59E0B';
    case 'Medium':
      return '#6366F1';
    case 'Low':
      return '#64748B';
  }
}
