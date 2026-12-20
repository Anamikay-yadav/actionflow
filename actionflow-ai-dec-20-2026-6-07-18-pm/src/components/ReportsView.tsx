import { useMemo, useState } from 'react';
import { Download, FileJson, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import type { ActionTask, ProblemRecord } from '../types/actionflow';
import { exportProblemsToCsv, exportProblemsToJson, formatShortDate } from '../utils/export';

interface ReportsViewProps {
  problems: ProblemRecord[];
  tasks: ActionTask[];
  organizationName: string;
}

type ExportScope = 'all' | 'critical' | 'active' | 'resolved' | string;

export default function ReportsView({ problems, tasks, organizationName }: ReportsViewProps) {
  const [scope, setScope] = useState<ExportScope>('all');
  const [exportNotice, setExportNotice] = useState('');

  const scopedProblems = useMemo(() => {
    if (scope === 'all') return problems;
    if (scope === 'critical') return problems.filter((p) => p.priority === 'Critical');
    if (scope === 'active')
      return problems.filter((p) => p.status === 'Open' || p.status === 'In Progress');
    if (scope === 'resolved') return problems.filter((p) => p.status === 'Resolved');
    return problems.filter((p) => p.id === scope);
  }, [problems, scope]);

  const scopedTasksCount = useMemo(
    () => tasks.filter((t) => scopedProblems.some((p) => p.id === t.problemId)).length,
    [tasks, scopedProblems]
  );

  const showNotice = (msg: string) => {
    setExportNotice(msg);
    setTimeout(() => setExportNotice(''), 3500);
  };

  const handleDownloadCsv = () => {
    if (scopedProblems.length === 0) return;
    exportProblemsToCsv(scopedProblems, tasks);
    showNotice(`Downloaded CSV report (${scopedProblems.length} records).`);
  };

  const handleDownloadJson = () => {
    if (scopedProblems.length === 0) return;
    exportProblemsToJson(scopedProblems, tasks);
    showNotice(`Downloaded JSON archive (${scopedProblems.length} records).`);
  };

  const handlePrintPdf = () => {
    if (scopedProblems.length === 0) return;
    window.print();
  };

  return (
    <div className="animate-fade-in space-y-6">
      {/* Controls (Hidden when printing PDF) */}
      <div className="no-print space-y-6">
        <div>
          <p className="text-xs font-medium text-slate-400">Documentation & exports</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">Reports</h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Generate downloadable CSV spreadsheets, JSON archives, or crisp printable PDF reports
            containing problem details, multi-agent analysis, and action plans.
          </p>
        </div>

        <section className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-5 space-y-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="w-full max-w-md">
              <label htmlFor="report-scope" className="block text-xs font-medium text-slate-300">
                Report Scope
              </label>
              <select
                id="report-scope"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700/90 bg-[#090E1A] px-3.5 py-2.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Problems ({problems.length})</option>
                <option value="active">Open & In Progress</option>
                <option value="critical">Critical Priority Only</option>
                <option value="resolved">Resolved Only</option>
                {problems.length > 0 && (
                  <optgroup label="Single Problem Dossier">
                    {problems.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.id} — {p.title.slice(0, 48)}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={scopedProblems.length === 0}
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Download CSV</span>
              </button>

              <button
                type="button"
                disabled={scopedProblems.length === 0}
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <FileJson className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                <span>Export JSON</span>
              </button>

              <button
                type="button"
                disabled={scopedProblems.length === 0}
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
            <span className="tabular-nums">
              Selected: {scopedProblems.length} {scopedProblems.length === 1 ? 'problem' : 'problems'} ·{' '}
              {scopedTasksCount} linked action {scopedTasksCount === 1 ? 'task' : 'tasks'}
            </span>
            {exportNotice ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                {exportNotice}
              </span>
            ) : (
              <span>Tip: Choose "Save as PDF" in your browser print dialog.</span>
            )}
          </div>
        </section>
      </div>

      {/* Empty State */}
      {scopedProblems.length === 0 ? (
        <div className="no-print rounded-xl border border-slate-800/80 bg-[#0F1629] p-10 text-center">
          <FileText className="mx-auto h-10 w-10 text-slate-500" aria-hidden="true" />
          <h2 className="mt-4 text-base font-semibold text-slate-100">No records in this scope</h2>
          <p className="mt-1.5 text-sm text-slate-400">
            Report a problem or select a broader filter to preview and export reports.
          </p>
        </div>
      ) : (
        /* Printable Executive Report Preview Sheet */
        <article className="print-sheet rounded-xl border border-slate-200 bg-white p-8 text-slate-900 shadow-lg sm:p-10">
          <header className="flex flex-col gap-3 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                ActionFlow AI · Executive Report
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                {organizationName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                From Problem Detection to Intelligent Action
              </p>
            </div>
            <div className="text-left sm:text-right text-xs text-slate-600 tabular-nums">
              <p>Generated: {new Date().toLocaleDateString()}</p>
              <p>
                Records: {scopedProblems.length} · Action Tasks: {scopedTasksCount}
              </p>
            </div>
          </header>

          <div className="mt-8 space-y-8">
            {scopedProblems.map((problem, index) => {
              const relatedTasks = tasks.filter((t) => t.problemId === problem.id);
              const doneTasks = relatedTasks.filter((t) => t.completed).length;
              const wf = problem.workflow;

              return (
                <section
                  key={problem.id}
                  className={`space-y-4 print-break-inside-avoid ${
                    index > 0 ? 'border-t border-slate-200 pt-8' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-slate-500">
                        {problem.id} · {problem.category}
                        {problem.location ? ` · ${problem.location}` : ''}
                      </p>
                      <h3 className="mt-1 text-lg font-semibold text-slate-900">{problem.title}</h3>
                    </div>
                    <p className="text-xs font-semibold text-slate-700">
                      Priority: {problem.priority} · Status: {problem.status}
                    </p>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-700">{problem.description}</p>

                  <p className="text-xs text-slate-500 tabular-nums">
                    Submitted: {formatShortDate(problem.createdAt)}
                    {problem.resolvedAt ? ` · Resolved: ${formatShortDate(problem.resolvedAt)}` : ''}
                    {problem.isExample ? ' · Example template record' : ''}
                  </p>

                  {wf?.analysis && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                      <p className="text-xs font-semibold text-slate-900">01. Analysis Findings</p>
                      <p className="text-xs leading-relaxed text-slate-700">
                        {wf.analysis.refinedSummary}
                      </p>
                      <p className="text-xs text-slate-700">
                        <strong>Root causes:</strong> {wf.analysis.rootCauses.join('; ')}
                      </p>
                      <p className="text-xs text-slate-700">
                        <strong>Immediate containment:</strong> {wf.analysis.immediateContainment}
                      </p>
                    </div>
                  )}

                  {wf?.planning && (
                    <div className="text-xs leading-relaxed text-slate-700">
                      <strong className="text-slate-900">02. Strategic Approach:</strong>{' '}
                      {wf.planning.strategicApproach}
                    </div>
                  )}

                  {wf?.resources && (
                    <div className="text-xs leading-relaxed text-slate-700">
                      <strong className="text-slate-900">03. Effort & Resources:</strong>{' '}
                      {wf.resources.estimatedTotalEffort} — {wf.resources.resourceSummary}
                    </div>
                  )}

                  {wf?.review && (
                    <div className="text-xs leading-relaxed text-slate-700 space-y-1">
                      <p>
                        <strong className="text-slate-900">04. Review Verdict:</strong>{' '}
                        {wf.review.readinessVerdict}
                      </p>
                      <p>
                        <strong className="text-slate-900">Key Risks:</strong>{' '}
                        {wf.review.potentialRisks
                          .map((r) => `${r.risk} [${r.likelihood}]`)
                          .join('; ')}
                      </p>
                    </div>
                  )}

                  {relatedTasks.length > 0 && (
                    <div className="pt-2">
                      <p className="text-xs font-semibold text-slate-900 mb-2 tabular-nums">
                        Action Plan ({doneTasks}/{relatedTasks.length} completed)
                      </p>
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-300 text-slate-600">
                            <th className="py-1.5 pr-3 font-medium">Status</th>
                            <th className="py-1.5 pr-3 font-medium">Task</th>
                            <th className="py-1.5 pr-3 font-medium">Phase</th>
                            <th className="py-1.5 pr-3 font-medium">Resources</th>
                            <th className="py-1.5 font-medium text-right">Est.</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {relatedTasks.map((t) => (
                            <tr key={t.id}>
                              <td className="py-1.5 pr-3 whitespace-nowrap font-medium">
                                {t.completed ? 'Done' : 'Pending'}
                              </td>
                              <td className="py-1.5 pr-3 text-slate-900">{t.title}</td>
                              <td className="py-1.5 pr-3 text-slate-600 whitespace-nowrap">{t.phase}</td>
                              <td className="py-1.5 pr-3 text-slate-600">
                                {t.suggestedResources.join(', ')}
                              </td>
                              <td className="py-1.5 text-right font-mono tabular-nums whitespace-nowrap">
                                {t.estimatedHours}h
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </article>
      )}
    </div>
  );
}
