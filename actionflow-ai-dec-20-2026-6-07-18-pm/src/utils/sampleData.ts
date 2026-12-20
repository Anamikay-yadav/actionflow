import type { ActionTask, ActivityEvent, ProblemRecord } from '../types/actionflow';

function daysAgoIso(daysAgo: number, hourOffset = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hourOffset, 15, 0, 0);
  return d.toISOString();
}

export function createExampleWorkspaceData(): {
  problems: ProblemRecord[];
  tasks: ActionTask[];
  activity: ActivityEvent[];
} {
  const p1Id = 'AF-EX-101';
  const p2Id = 'AF-EX-102';
  const p3Id = 'AF-EX-103';
  const p4Id = 'AF-EX-104';

  const problems: ProblemRecord[] = [
    {
      id: p1Id,
      title: 'Cold-chain warehouse docking bay door sensor intermittent failure',
      description:
        'Dock Bay 4 automatic roll-up door fails to confirm closure every 2–3 pallet cycles, leaving the refrigerated staging zone exposed to ambient temperatures for 4–6 minutes per incident. Maintenance reset clears the fault temporarily.',
      category: 'Facilities',
      location: 'Distribution Hub East — Dock Bay 4',
      priority: 'Critical',
      status: 'In Progress',
      createdAt: daysAgoIso(1, 9),
      updatedAt: daysAgoIso(0, 14),
      isExample: true,
      workflow: {
        modelUsed: 'Sample template (run AI to refresh)',
        completedAt: daysAgoIso(1, 9),
        stages: {
          analysis: { status: 'completed', durationMs: 0, completedAt: daysAgoIso(1, 9) },
          planning: { status: 'completed', durationMs: 0, completedAt: daysAgoIso(1, 9) },
          resources: { status: 'completed', durationMs: 0, completedAt: daysAgoIso(1, 9) },
          review: { status: 'completed', durationMs: 0, completedAt: daysAgoIso(1, 9) },
        },
        analysis: {
          refinedSummary:
            'Intermittent closure sensor faults at Dock Bay 4 are causing repeated thermal leaks in the refrigerated staging zone, risking perishable inventory spoilage and increased refrigeration compressor load.',
          detectedCategory: 'Facilities',
          priority: 'Critical',
          urgencyReasoning:
            'Direct risk of cold-chain excursion on perishable goods and elevated energy strain whenever the bay door stays open during high-volume loading.',
          rootCauses: [
            'Condensation buildup or frost on optical limit switches',
            'Misaligned magnetic reed sensor after forklift frame vibration',
            'Oxidized low-voltage control cable connector inside the jamb box',
          ],
          impactAssessment: {
            scope: 'Dock Bay 4 staging corridor and adjacent cold storage zone',
            estimatedSeverity: 'High operational & inventory spoilage risk',
            affectedStakeholders: ['Warehouse Operations', 'Quality Assurance', 'Maintenance Team'],
            timeframe: 'Immediate — recurring every 2–3 cycles',
          },
          immediateContainment:
            'Route perishable pallets through Dock Bay 3 and deploy a manual door-closure verification check after every transfer until the sensor assembly is serviced.',
          confidenceNote:
            'Example workspace case. Click "Re-run AI Agents" to execute a live Gemini multi-agent evaluation.',
        },
        planning: {
          strategicApproach:
            'Contain thermal exposure immediately, replace and seal the suspect sensor hardware, and add a temperature-linked alert before the door stays open beyond 90 seconds.',
          practicalSolutions: [
            {
              title: 'Replace optical switch with IP67 heated proximity sensor',
              description: 'Swap the current sensor for a sealed industrial unit rated for condensation-heavy cold zones.',
              pros: ['Eliminates frost/fog false trips', 'Fast swap within a single shift window'],
              cons: ['Requires electrical technician sign-off'],
              recommended: true,
            },
            {
              title: 'Re-clean and recalibrate existing sensor only',
              description: 'Inspect wiring, wipe lens, and re-shim bracket alignment.',
              pros: ['Lowest immediate material effort'],
              cons: ['High likelihood of recurring condensation failure'],
              recommended: false,
            },
          ],
          actionSteps: [
            {
              title: 'Isolate Bay 4 and redirect perishables',
              description: 'Switch loading schedule to Bay 3 and tag Bay 4 for controlled inspection.',
              phase: 'Immediate',
              suggestedOwner: 'Shift Supervisor',
              estimatedEffort: 'Low (1 hr)',
              dependencies: [],
            },
            {
              title: 'Inspect wiring harness and seal junction box',
              description: 'Test continuity on limit switch leads and check for moisture ingress.',
              phase: 'Short-Term',
              suggestedOwner: 'Facilities Electrician',
              estimatedEffort: 'Medium (3 hrs)',
              dependencies: ['Isolate Bay 4 and redirect perishables'],
            },
            {
              title: 'Install heated IP67 closure sensor',
              description: 'Mount, align, and weatherproof the replacement proximity sensor.',
              phase: 'Stabilization',
              suggestedOwner: 'Maintenance Lead',
              estimatedEffort: 'Medium (4 hrs)',
              dependencies: ['Inspect wiring harness and seal junction box'],
            },
          ],
        },
        resources: {
          resourceSummary:
            'Requires one licensed facilities electrician, one maintenance technician, and a shift supervisor for safe lockout/tagout and operational routing.',
          estimatedTotalEffort: '10–12 team hours over 2 days',
          budgetGuidance:
            'Directional estimate: standard industrial IP67 sensor hardware plus routine technician labor.',
          roleAssignments: [
            { role: 'Shift Supervisor', responsibility: 'Bay routing & thermal checks', allocation: '2 hrs · Coord' },
            { role: 'Facilities Electrician', responsibility: 'Circuit check & sensor install', allocation: '5 hrs · Lead' },
            { role: 'QA Inspector', responsibility: 'Post-repair cycle validation', allocation: '2 hrs · Verify' },
          ],
          toolsAndMaterials: [
            'IP67 sealed proximity sensor kit',
            'Multimeter & insulated hand tools',
            'Dielectric grease & weatherproof cable glands',
            'Lockout/tagout kit',
          ],
          taskResources: [
            { stepTitle: 'Isolate Bay 4 and redirect perishables', suggestedResources: ['Shift Supervisor', 'Signage'], estimatedHours: 1, priorityOrder: 1 },
            { stepTitle: 'Inspect wiring harness and seal junction box', suggestedResources: ['Facilities Electrician', 'Multimeter'], estimatedHours: 3, priorityOrder: 2 },
            { stepTitle: 'Install heated IP67 closure sensor', suggestedResources: ['Maintenance Lead', 'IP67 sensor kit'], estimatedHours: 4, priorityOrder: 3 },
          ],
          schedulingNotes: 'Perform door servicing during the mid-afternoon lull to avoid peak outbound dispatch.',
        },
        review: {
          qualitySummary:
            'Action plan covers immediate thermal containment, durable hardware remediation, and validation before restoring full bay traffic.',
          potentialRisks: [
            { risk: 'Congestion at Bay 3 during peak dispatch', likelihood: 'Medium', mitigation: 'Stagger carrier arrival slots by 15 minutes.' },
            { risk: 'Hidden wear in door motor relay board', likelihood: 'Low', mitigation: 'Benchmark 25 consecutive open/close cycles under supervision.' },
          ],
          blindSpots: ['Confirm calibration logs for adjacent dock bays sharing the same electrical circuit.'],
          successMetrics: ['Zero false-open faults across 50 consecutive cycles', 'Staging zone temperature stays within target band'],
          readinessVerdict: 'Ready with Precautions',
          finalRecommendations: ['Log sensor part serial and inspection date inside the preventive maintenance schedule.'],
          approvedActionPlan: [
            {
              title: 'Redirect perishable loads from Bay 4 to Bay 3',
              description: 'Apply temporary signage and lockout procedure while Bay 4 awaits servicing.',
              phase: 'Immediate',
              suggestedResources: ['Shift Supervisor', 'Lockout kit'],
              estimatedEffort: 'Low (1 hr)',
              estimatedHours: 1,
            },
            {
              title: 'Run electrical continuity & moisture inspection',
              description: 'Test limit switch wiring, seal junction box, and clean oxidized pins.',
              phase: 'Short-Term',
              suggestedResources: ['Facilities Electrician', 'Multimeter', 'Dielectric grease'],
              estimatedEffort: 'Medium (3 hrs)',
              estimatedHours: 3,
            },
            {
              title: 'Install and calibrate sealed IP67 sensor',
              description: 'Replace failing optical unit and verify 25 clean open/close cycles.',
              phase: 'Stabilization',
              suggestedResources: ['Maintenance Lead', 'IP67 sensor kit'],
              estimatedEffort: 'Medium (4 hrs)',
              estimatedHours: 4,
            },
          ],
        },
      },
    },
    {
      id: p2Id,
      title: 'Checkout API latency spikes during promotional traffic bursts',
      description:
        'During peak hourly campaigns, checkout response times jump from 280 ms to over 4.2 seconds for roughly 18% of requests, resulting in duplicate retry submissions and abandoned carts.',
      category: 'Engineering',
      location: 'Primary Web Storefront — EU/US Regions',
      priority: 'High',
      status: 'Open',
      createdAt: daysAgoIso(3, 11),
      updatedAt: daysAgoIso(2, 16),
      isExample: true,
      workflow: {
        modelUsed: 'Sample template (run AI to refresh)',
        completedAt: daysAgoIso(3, 11),
        stages: {
          analysis: { status: 'completed', durationMs: 0, completedAt: daysAgoIso(3, 11) },
          planning: { status: 'completed', durationMs: 0, completedAt: daysAgoIso(3, 11) },
          resources: { status: 'completed', durationMs: 0, completedAt: daysAgoIso(3, 11) },
          review: { status: 'completed', durationMs: 0, completedAt: daysAgoIso(3, 11) },
        },
        analysis: {
          refinedSummary:
            'High-concurrency checkout requests are saturating database locks or downstream pricing checks, driving multi-second tail latency and user retries that amplify load.',
          detectedCategory: 'Engineering',
          priority: 'High',
          urgencyReasoning:
            'Directly affects revenue conversion and creates retry storms during scheduled marketing events.',
          rootCauses: [
            'Unindexed promo-code redemption query executing under row locks',
            'Missing idempotency guard on client retry timeouts',
            'Connection pool exhaustion during simultaneous spikes',
          ],
          impactAssessment: {
            scope: 'Checkout service and promo validation pipeline',
            estimatedSeverity: 'Revenue conversion degradation under bursts',
            affectedStakeholders: ['Customers', 'Backend Engineering', 'Growth Team'],
            timeframe: 'Recurring during peak promotional windows',
          },
          immediateContainment:
            'Enable request-level idempotency keys and apply temporary cache TTL on active promo rules.',
          confidenceNote:
            'Example workspace case. Re-run AI Agents for deeper tailored diagnostics.',
        },
        planning: {
          strategicApproach:
            'Remove synchronous lock contention from the hot checkout path and add resilience controls against duplicate retries.',
          practicalSolutions: [
            {
              title: 'Cache promo rules + add composite DB index',
              description: 'Move read-heavy promo lookups into short-TTL cache and index lookup columns.',
              pros: ['Cuts read pressure immediately', 'Low architectural risk'],
              cons: ['Requires invalidation hook on promo edits'],
              recommended: true,
            },
            {
              title: 'Queue checkout asynchronously',
              description: 'Decouple order persistence behind a worker queue.',
              pros: ['Smooths extreme traffic bursts'],
              cons: ['Higher UX and refactor effort'],
              recommended: false,
            },
          ],
          actionSteps: [
            {
              title: 'Profile slow checkout queries during staging replay',
              description: 'Identify top lock-wait and full-table-scan SQL calls.',
              phase: 'Immediate',
              suggestedOwner: 'Backend Lead',
              estimatedEffort: 'Medium (4 hrs)',
              dependencies: [],
            },
            {
              title: 'Add promo lookup index and short-TTL caching',
              description: 'Eliminate redundant DB round-trips per checkout attempt.',
              phase: 'Short-Term',
              suggestedOwner: 'Platform Engineer',
              estimatedEffort: 'Medium (6 hrs)',
              dependencies: ['Profile slow checkout queries during staging replay'],
            },
          ],
        },
        resources: {
          resourceSummary: 'Two backend engineers and one SRE/DevOps engineer across one sprint window.',
          estimatedTotalEffort: '16–20 engineering hours',
          budgetGuidance: 'Internal engineering time; minimal incremental infra overhead.',
          roleAssignments: [
            { role: 'Backend Lead', responsibility: 'Query profiling & index design', allocation: '8 hrs · Lead' },
            { role: 'Platform Engineer', responsibility: 'Cache rollout & idempotency guard', allocation: '8 hrs · Build' },
          ],
          toolsAndMaterials: ['APM tracing dashboard', 'Staging load-test script', 'DB migration checklist'],
          taskResources: [
            { stepTitle: 'Profile slow checkout queries during staging replay', suggestedResources: ['Backend Lead', 'Load-test script'], estimatedHours: 4, priorityOrder: 1 },
            { stepTitle: 'Add promo lookup index and short-TTL caching', suggestedResources: ['Platform Engineer', 'Cache cluster'], estimatedHours: 6, priorityOrder: 2 },
          ],
          schedulingNotes: 'Complete load-test verification at least 48 hours prior to next promotional launch.',
        },
        review: {
          qualitySummary: 'Strong focus on root query contention and duplicate retry prevention before scaling hardware.',
          potentialRisks: [
            { risk: 'Stale cached promo code after deactivation', likelihood: 'Medium', mitigation: 'Use explicit cache busting on promo status update.' },
            { risk: 'Lock contention while creating index on live table', likelihood: 'Low', mitigation: 'Use concurrent non-blocking index creation.' },
          ],
          blindSpots: ['Verify retry backoff jitter on mobile clients.'],
          successMetrics: ['p95 checkout latency under 450 ms at 2x peak load', 'Zero duplicate charges from retries'],
          readinessVerdict: 'Ready to Execute',
          finalRecommendations: ['Document surge runbook for marketing campaign calendar coordination.'],
          approvedActionPlan: [
            {
              title: 'Profile slow checkout SQL and lock waits',
              description: 'Replay promotional burst traffic in staging and capture slow-query plans.',
              phase: 'Immediate',
              suggestedResources: ['Backend Lead', 'APM tools'],
              estimatedEffort: 'Medium (4 hrs)',
              estimatedHours: 4,
            },
            {
              title: 'Add composite index and cache active promo rules',
              description: 'Deploy non-blocking index and short-TTL promo rule cache.',
              phase: 'Short-Term',
              suggestedResources: ['Platform Engineer', 'Redis/Cache'],
              estimatedEffort: 'Medium (6 hrs)',
              estimatedHours: 6,
            },
            {
              title: 'Enforce checkout idempotency keys',
              description: 'Ensure repeated clicks or network retries safely return the original order state.',
              phase: 'Stabilization',
              suggestedResources: ['Frontend & Backend Eng'],
              estimatedEffort: 'Medium (4 hrs)',
              estimatedHours: 4,
            },
          ],
        },
      },
    },
    {
      id: p3Id,
      title: 'Onboarding checklist bottleneck delaying new hire tool access',
      description:
        'Over the past month, new team members have waited 4–5 business days after their start date to receive repository, analytics, and ticketing permissions because requests arrive across scattered chat messages.',
      category: 'Operations',
      location: 'Remote & HQ',
      priority: 'Medium',
      status: 'Resolved',
      createdAt: daysAgoIso(6, 10),
      updatedAt: daysAgoIso(2, 11),
      resolvedAt: daysAgoIso(2, 11),
      isExample: true,
    },
    {
      id: p4Id,
      title: 'Customer support FAQ search returns outdated return-window policy',
      description:
        'Customers searching help docs for returns see an archived 14-day policy excerpt instead of the current 30-day policy, generating avoidable Tier-1 support tickets every week.',
      category: 'Customer Experience',
      location: 'Help Center Portal',
      priority: 'Low',
      status: 'Resolved',
      createdAt: daysAgoIso(9, 13),
      updatedAt: daysAgoIso(5, 15),
      resolvedAt: daysAgoIso(5, 15),
      isExample: true,
    },
  ];

  const tasks: ActionTask[] = [
    {
      id: 'task-ex-1',
      problemId: p1Id,
      title: 'Redirect perishable loads from Bay 4 to Bay 3',
      description: 'Apply temporary signage and lockout procedure while Bay 4 awaits servicing.',
      phase: 'Immediate',
      suggestedResources: ['Shift Supervisor', 'Lockout kit'],
      estimatedEffort: 'Low (1 hr)',
      estimatedHours: 1,
      completed: true,
      completedAt: daysAgoIso(1, 10),
      createdAt: daysAgoIso(1, 9),
      source: 'ai',
    },
    {
      id: 'task-ex-2',
      problemId: p1Id,
      title: 'Run electrical continuity & moisture inspection',
      description: 'Test limit switch wiring, seal junction box, and clean oxidized pins.',
      phase: 'Short-Term',
      suggestedResources: ['Facilities Electrician', 'Multimeter', 'Dielectric grease'],
      estimatedEffort: 'Medium (3 hrs)',
      estimatedHours: 3,
      completed: false,
      createdAt: daysAgoIso(1, 9),
      source: 'ai',
    },
    {
      id: 'task-ex-3',
      problemId: p1Id,
      title: 'Install and calibrate sealed IP67 sensor',
      description: 'Replace failing optical unit and verify 25 clean open/close cycles.',
      phase: 'Stabilization',
      suggestedResources: ['Maintenance Lead', 'IP67 sensor kit'],
      estimatedEffort: 'Medium (4 hrs)',
      estimatedHours: 4,
      completed: false,
      createdAt: daysAgoIso(1, 9),
      source: 'ai',
    },
    {
      id: 'task-ex-4',
      problemId: p2Id,
      title: 'Profile slow checkout SQL and lock waits',
      description: 'Replay promotional burst traffic in staging and capture slow-query plans.',
      phase: 'Immediate',
      suggestedResources: ['Backend Lead', 'APM tools'],
      estimatedEffort: 'Medium (4 hrs)',
      estimatedHours: 4,
      completed: false,
      createdAt: daysAgoIso(3, 11),
      source: 'ai',
    },
    {
      id: 'task-ex-5',
      problemId: p2Id,
      title: 'Add composite index and cache active promo rules',
      description: 'Deploy non-blocking index and short-TTL promo rule cache.',
      phase: 'Short-Term',
      suggestedResources: ['Platform Engineer', 'Redis/Cache'],
      estimatedEffort: 'Medium (6 hrs)',
      estimatedHours: 6,
      completed: false,
      createdAt: daysAgoIso(3, 11),
      source: 'ai',
    },
    {
      id: 'task-ex-6',
      problemId: p2Id,
      title: 'Enforce checkout idempotency keys',
      description: 'Ensure repeated clicks or network retries safely return the original order state.',
      phase: 'Stabilization',
      suggestedResources: ['Frontend & Backend Eng'],
      estimatedEffort: 'Medium (4 hrs)',
      estimatedHours: 4,
      completed: false,
      createdAt: daysAgoIso(3, 11),
      source: 'ai',
    },
    {
      id: 'task-ex-7',
      problemId: p3Id,
      title: 'Consolidate access requests into single IT intake form',
      description: 'Replace ad-hoc chat pings with one role-based checklist submitted 5 days pre-start.',
      phase: 'Short-Term',
      suggestedResources: ['IT Operations', 'People Ops'],
      estimatedEffort: 'Medium (4 hrs)',
      estimatedHours: 4,
      completed: true,
      completedAt: daysAgoIso(2, 11),
      createdAt: daysAgoIso(6, 10),
      source: 'manual',
    },
    {
      id: 'task-ex-8',
      problemId: p4Id,
      title: 'Archive outdated 14-day policy article and rebuild search index',
      description: 'Unpublish legacy policy page so 30-day return window ranks first.',
      phase: 'Immediate',
      suggestedResources: ['Support Ops'],
      estimatedEffort: 'Low (1 hr)',
      estimatedHours: 1,
      completed: true,
      completedAt: daysAgoIso(5, 15),
      createdAt: daysAgoIso(9, 13),
      source: 'manual',
    },
  ];

  const activity: ActivityEvent[] = [
    {
      id: 'act-ex-1',
      type: 'task_completed',
      message: 'Completed task "Redirect perishable loads from Bay 4 to Bay 3"',
      problemId: p1Id,
      timestamp: daysAgoIso(1, 10),
    },
    {
      id: 'act-ex-2',
      type: 'status_updated',
      message: 'Marked "Onboarding checklist bottleneck delaying new hire tool access" as Resolved',
      problemId: p3Id,
      timestamp: daysAgoIso(2, 11),
    },
    {
      id: 'act-ex-3',
      type: 'examples_loaded',
      message: 'Loaded 4 optional example workspace records',
      timestamp: daysAgoIso(0, 8),
    },
  ];

  return { problems, tasks, activity };
}
