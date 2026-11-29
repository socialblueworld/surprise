import { Check, Copy, Database, Globe, X } from 'lucide-react';
import { useState } from 'react';

interface DeploymentGuideModalProps {
  backend: 'supabase' | 'local';
  onClose: () => void;
}

export function DeploymentGuideModal({ backend, onClose }: DeploymentGuideModalProps) {
  const [copiedEnv, setCopiedEnv] = useState(false);

  const envSnippet = `VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key`;

  const copyEnv = async () => {
    await navigator.clipboard.writeText(envSnippet);
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Free deployment guide"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 text-slate-100 p-6 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Free-Tier Supabase + Cloudflare Pages Setup
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Active backend mode:{' '}
              <span className="text-slate-200 font-medium">
                {backend === 'supabase' ? 'Supabase Cloud' : 'Local Preview Server'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            aria-label="Close guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-5 mt-5 text-sm text-slate-300 leading-relaxed">
          <div className="flex gap-3">
            <Database className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-white mb-1">
                1. Create a Free Supabase Project
              </h3>
              <ol className="list-decimal list-inside space-y-1 text-xs text-slate-300">
                <li>Create a project in your Supabase account.</li>
                <li>
                  Open SQL Editor and run <code className="text-rose-300">supabase/migrations/001_initial_schema.sql</code>.
                </li>
                <li>
                  In Authentication settings, disable public Email Signups, then invite or create your single Admin user.
                </li>
                <li>
                  Optionally insert your admin email into <code className="text-rose-300">public.admin_users</code>.
                </li>
              </ol>
            </div>
          </div>

          <div className="flex gap-3">
            <Globe className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
            <div className="w-full">
              <h3 className="font-medium text-white mb-1">
                2. Deploy on Cloudflare Pages (Free Tier)
              </h3>
              <ol className="list-decimal list-inside space-y-1 text-xs text-slate-300 mb-3">
                <li>Push this repository to GitHub and connect it to Cloudflare Pages.</li>
                <li>
                  Set Build command to <code className="text-rose-300">npm run build</code> and Output directory to <code className="text-rose-300">dist</code>.
                </li>
                <li>Add these two environment variables in Cloudflare Pages Settings:</li>
              </ol>

              <div className="relative rounded-xl bg-slate-950 border border-slate-800 p-3 font-mono text-xs text-slate-200">
                <pre className="overflow-x-auto">{envSnippet}</pre>
                <button
                  type="button"
                  onClick={copyEnv}
                  className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs inline-flex items-center gap-1"
                >
                  {copiedEnv ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Full English and Hindi deployment guides are included in <code className="text-slate-300">README.md</code> and <code className="text-slate-300">DEPLOYMENT_HINDI.md</code>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
