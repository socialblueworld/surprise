import { useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import type { AuthStatus } from '../../services/dataService';
import { setupLocalAdmin, signInAdmin } from '../../services/dataService';

interface AdminAuthGateProps {
  authStatus: AuthStatus;
  onAuthenticated: (email: string) => void;
}

export function AdminAuthGate({ authStatus, onAuthenticated }: AdminAuthGateProps) {
  const isFirstRunSetup = authStatus.backend === 'local' && authStatus.needsSetup;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isFirstRunSetup && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const loggedEmail = isFirstRunSetup
        ? await setupLocalAdmin(email, password)
        : await signInAdmin(email, password);
      onAuthenticated(loggedEmail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/90 p-7 sm:p-9 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-400/25 flex items-center justify-center shrink-0">
            {isFirstRunSetup ? (
              <ShieldCheck className="w-5 h-5 text-rose-300" aria-hidden="true" />
            ) : (
              <Lock className="w-5 h-5 text-rose-300" aria-hidden="true" />
            )}
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-white">
              {isFirstRunSetup ? 'Create Creator Account' : 'Creator Studio Sign In'}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {authStatus.backend === 'supabase'
                ? 'Protected by Supabase Auth'
                : isFirstRunSetup
                  ? 'First-time setup · Locks after creation'
                  : 'Private Admin Dashboard'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="creator@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-slate-300 mb-1.5">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              minLength={isFirstRunSetup ? 8 : 1}
              autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isFirstRunSetup ? 'Minimum 8 characters' : 'Enter password'}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
            />
          </div>

          {isFirstRunSetup && (
            <div>
              <label htmlFor="admin-confirm" className="block text-xs font-medium text-slate-300 mb-1.5">
                Confirm Password
              </label>
              <input
                id="admin-confirm"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-200"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <KeyRound className="w-4 h-4" aria-hidden="true" />
            <span>
              {loading
                ? 'Verifying...'
                : isFirstRunSetup
                  ? 'Initialize Admin Account'
                  : 'Sign In to Studio'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
