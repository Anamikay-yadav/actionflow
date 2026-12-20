import { useState } from 'react';
import { ArrowRight, Layers, ShieldCheck, Workflow } from 'lucide-react';
import type { UserSession } from '../types/actionflow';

interface WelcomeScreenProps {
  onSignIn: (session: UserSession) => void;
  existingProblemsCount: number;
}

const HERO_IMAGE_PATH = '/src/assets/images/actionflow_hero_visual_1797703340227.jpg';

export default function WelcomeScreen({ onSignIn, existingProblemsCount }: WelcomeScreenProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Operations Lead');
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address or leave it blank.');
      return;
    }
    setError('');
    onSignIn({
      name: trimmedName,
      email: trimmedEmail || `${trimmedName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@local.workspace`,
      role: role.trim() || 'Team Member',
      signedInAt: new Date().toISOString(),
    });
  };

  const handleQuickEnter = () => {
    onSignIn({
      name: 'Workspace Lead',
      email: 'lead@local.workspace',
      role: 'Operations Lead',
      signedInAt: new Date().toISOString(),
    });
  };

  return (
    <div className="min-h-screen bg-[#090E1A] text-slate-100 flex flex-col">
      {/* Minimal ambient backdrop */}
      <div
        className="pointer-events-none fixed inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 18% 20%, rgba(79, 70, 229, 0.16), transparent 45%), radial-gradient(circle at 82% 75%, rgba(30, 58, 138, 0.18), transparent 48%)',
        }}
        aria-hidden="true"
      />

      <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-12 lg:px-12">
        <div className="grid w-full max-w-6xl grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          {/* Left: Brand & Sign-In Form */}
          <section className="flex flex-col justify-center lg:col-span-5">
            <div className="flex items-center gap-2.5 text-slate-100">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Workflow className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="font-display text-xl font-bold tracking-tight">ActionFlow AI</span>
            </div>

            <h1 className="mt-8 text-balance text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl leading-tight">
              From Problem Detection to Intelligent Action.
            </h1>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Submit operational, engineering, or service issues and coordinate a four-stage Gemini
              specialist workflow covering diagnostics, planning, resources, and risk review.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-8 rounded-xl border border-slate-800/90 bg-[#0F1629]/90 p-6"
              noValidate
            >
              <h2 className="text-base font-semibold text-slate-100">Enter your workspace</h2>
              <p className="mt-1 text-xs text-slate-400">
                Records are saved locally in your browser with zero external account required.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="welcome-name" className="block text-xs font-medium text-slate-300">
                    Your Name
                  </label>
                  <input
                    id="welcome-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="e.g. Jordan Patel"
                    className="mt-1.5 w-full rounded-lg border border-slate-700/90 bg-[#090E1A] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                    autoComplete="name"
                  />
                </div>

                <div>
                  <label htmlFor="welcome-email" className="block text-xs font-medium text-slate-300">
                    Work Email <span className="text-slate-500">(optional)</span>
                  </label>
                  <input
                    id="welcome-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="name@company.com"
                    className="mt-1.5 w-full rounded-lg border border-slate-700/90 bg-[#090E1A] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                    autoComplete="email"
                  />
                </div>

                <div>
                  <label htmlFor="welcome-role" className="block text-xs font-medium text-slate-300">
                    Role
                  </label>
                  <select
                    id="welcome-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700/90 bg-[#090E1A] px-3.5 py-2.5 text-sm text-slate-100 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                  >
                    <option value="Operations Lead">Operations Lead</option>
                    <option value="Engineering Manager">Engineering Manager</option>
                    <option value="Incident Coordinator">Incident Coordinator</option>
                    <option value="Product Manager">Product Manager</option>
                    <option value="Facilities Supervisor">Facilities Supervisor</option>
                    <option value="Team Member">Team Member</option>
                  </select>
                </div>
              </div>

              {error && (
                <p className="mt-3 text-xs font-medium text-rose-400" role="alert">
                  {error}
                </p>
              )}

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="submit"
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 whitespace-nowrap"
                >
                  <span>Open Dashboard</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleQuickEnter}
                  className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100 whitespace-nowrap"
                >
                  Quick Enter
                </button>
              </div>

              {existingProblemsCount > 0 && (
                <p className="mt-4 border-t border-slate-800 pt-3 text-xs text-slate-400 tabular-nums">
                  {existingProblemsCount} saved {existingProblemsCount === 1 ? 'problem' : 'problems'} ready in local storage.
                </p>
              )}
            </form>
          </section>

          {/* Right: Visual Showcase & 4-Stage Summary */}
          <section className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0D1424] lg:col-span-7">
            <div className="relative flex-1 min-h-[260px] lg:min-h-[380px] overflow-hidden">
              {!imgFailed ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Abstract architectural visualization of multi-stage intelligent workflow streams"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0D1424] via-indigo-950/50 to-[#090E1A]">
                  <Workflow className="h-16 w-16 text-indigo-400/60" aria-hidden="true" />
                </div>
              )}
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1424] via-[#0D1424]/25 to-transparent"
                aria-hidden="true"
              />
            </div>

            <div className="grid grid-cols-1 gap-6 border-t border-slate-800/80 p-6 sm:grid-cols-3">
              <div>
                <div className="flex items-center gap-2 text-indigo-300">
                  <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold">Four Specialist Agents</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  Sequential Gemini reasoning across Analysis, Planning, Resource Allocation, and Review.
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 text-indigo-300">
                  <Workflow className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold">Executable Action Plans</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  Convert AI recommendations into trackable tasks with resources, hours, and completion state.
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 text-indigo-300">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-xs font-semibold">Reports & Analytics</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  Live Recharts breakdowns plus downloadable CSV exports and printable PDF summaries.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
