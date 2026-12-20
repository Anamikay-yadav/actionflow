import type { ActionTask, ProblemRecord } from '../types/actionflow';

function escapeCsvCell(raw: string | number | undefined | null): string {
  let str = raw === undefined || raw === null ? '' : String(raw);
  // Protect spreadsheet users against CSV formula injection (including leading whitespace)
  if (/^\s*[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

function triggerDownload(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportProblemsToCsv(
  problems: ProblemRecord[],
  tasks: ActionTask[],
  fileNamePrefix = 'actionflow-report'
): void {
  const headers = [
    'Problem ID',
    'Title',
    'Category',
    'Location',
    'Priority',
    'Status',
    'Created At',
    'Resolved At',
    'AI Summary',
    'Root Causes',
    'Impact Scope',
    'Immediate Containment',
    'Strategic Approach',
    'Potential Risks',
    'Readiness Verdict',
    'Total Effort Estimate',
    'Action Tasks Completed',
    'Action Tasks Total',
    'Description',
  ];

  const rows = problems.map((p) => {
    const relatedTasks = tasks.filter((t) => t.problemId === p.id);
    const completedCount = relatedTasks.filter((t) => t.completed).length;
    const analysis = p.workflow?.analysis;
    const planning = p.workflow?.planning;
    const resources = p.workflow?.resources;
    const review = p.workflow?.review;

    return [
      p.id,
      p.title,
      p.category,
      p.location || '',
      p.priority,
      p.status,
      p.createdAt,
      p.resolvedAt || '',
      analysis?.refinedSummary || '',
      analysis?.rootCauses.join('; ') || '',
      analysis?.impactAssessment.scope || '',
      analysis?.immediateContainment || '',
      planning?.strategicApproach || '',
      review?.potentialRisks.map((r) => `${r.risk} (${r.likelihood})`).join('; ') || '',
      review?.readinessVerdict || '',
      resources?.estimatedTotalEffort || '',
      completedCount,
      relatedTasks.length,
      p.description,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(csv, `${fileNamePrefix}-${dateStamp}.csv`, 'text/csv;charset=utf-8;');
}

export function exportProblemsToJson(
  problems: ProblemRecord[],
  tasks: ActionTask[],
  fileNamePrefix = 'actionflow-export'
): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    application: 'ActionFlow AI',
    recordCount: problems.length,
    taskCount: tasks.filter((t) => problems.some((p) => p.id === t.problemId)).length,
    problems: problems.map((p) => ({
      ...p,
      // Omit raw image base64 bloat from huge exports only if desired; keep metadata clean
      image: p.image
        ? {
            fileName: p.image.fileName,
            mimeType: p.image.mimeType,
            sizeBytes: p.image.sizeBytes,
          }
        : undefined,
      actionTasks: tasks.filter((t) => t.problemId === p.id),
    })),
  };
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `${fileNamePrefix}-${dateStamp}.json`,
    'application/json;charset=utf-8;'
  );
}

export function formatShortDate(iso: string | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDuration(ms: number | undefined): string {
  if (ms === undefined) return '—';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}
