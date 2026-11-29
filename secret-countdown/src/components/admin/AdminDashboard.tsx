import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  HelpCircle,
  LogOut,
  Plus,
  Power,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createSurprise,
  deleteSurprise,
  getAuthStatus,
  listAllSurprises,
  signOutAdmin,
  toggleSurpriseActive,
  updateSurprise,
  type AuthStatus,
} from '../../services/dataService';
import type { Surprise, SurpriseInput } from '../../types/surprise';
import { PublicSurpriseView } from '../public/PublicSurpriseView';
import { AdminAuthGate } from './AdminAuthGate';
import { DeploymentGuideModal } from './DeploymentGuideModal';
import { SurpriseEditor } from './SurpriseEditor';

export function AdminDashboard() {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [surprises, setSurprises] = useState<Surprise[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<Surprise | null | 'new'>(null);
  const [previewSurprise, setPreviewSurprise] = useState<Surprise | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Surprise | null>(null);
  const [showDeployGuide, setShowDeployGuide] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'disabled'>('all');
  const [actionError, setActionError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const status = await getAuthStatus();
      setAuthStatus(status);
      if (status.authenticated) {
        const list = await listAllSurprises();
        setSurprises(list);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSave = async (input: SurpriseInput, existingId?: string) => {
    if (existingId) {
      const updated = await updateSurprise(existingId, input);
      setSurprises((prev) => prev.map((s) => (s.id === existingId ? updated : s)));
    } else {
      const created = await createSurprise(input);
      setSurprises((prev) => [created, ...prev]);
    }
    setEditingItem(null);
  };

  const handleToggle = async (item: Surprise) => {
    setActionError(null);
    try {
      const updated = await toggleSurpriseActive(item.id, !item.isActive);
      setSurprises((prev) => prev.map((s) => (s.id === item.id ? updated : s)));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to toggle status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setActionError(null);
    try {
      await deleteSurprise(deleteTarget.id);
      setSurprises((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete surprise.');
    }
  };

  const handleCopyUrl = async (item: Surprise) => {
    const shareUrl = `${window.location.origin}/?s=${item.slug}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setSurprises([]);
    await loadAll();
  };

  const stats = useMemo(() => {
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const total = surprises.length;
    const active = surprises.filter((s) => s.isActive).length;
    const disabled = total - active;
    const recent = surprises.filter(
      (s) => now - new Date(s.updatedAt).getTime() <= sevenDaysMs
    ).length;
    return { total, active, disabled, recent };
  }, [surprises]);

  const filteredSurprises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return surprises.filter((s) => {
      if (statusFilter === 'active' && !s.isActive) return false;
      if (statusFilter === 'disabled' && s.isActive) return false;
      if (!q) return true;
      return (
        s.recipientName.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q)
      );
    });
  }, [surprises, searchQuery, statusFilter]);

  if (loading || !authStatus) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        <div className="text-sm text-slate-400">Loading Creator Studio...</div>
      </div>
    );
  }

  if (!authStatus.authenticated) {
    return (
      <AdminAuthGate
        authStatus={authStatus}
        onAuthenticated={() => {
          loadAll();
        }}
      />
    );
  }

  // Full-Screen Preview Mode (no admin UI inside the surprise canvas)
  if (previewSurprise) {
    return (
      <div className="relative min-h-screen w-full">
        <div className="fixed top-4 left-4 z-50 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewSurprise(null)}
            className="px-4 py-2 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-white/20 text-white text-xs font-medium inline-flex items-center gap-2 shadow-xl cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit Preview</span>
          </button>
        </div>
        <PublicSurpriseView surprise={previewSurprise} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* 3-Zone Top Bar */}
      <header className="border-b border-slate-800/90 bg-slate-950/95 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <span className="text-base sm:text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
            Secret Countdown Studio
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-400">
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Surprises
            </button>
            <button
              type="button"
              onClick={() => setShowDeployGuide(true)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Deployment Guide
            </button>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Public Home
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowDeployGuide(true)}
              className="md:hidden p-2 rounded-xl border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Deployment guide"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl border border-slate-800 hover:bg-slate-900 text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {editingItem !== null ? (
          <SurpriseEditor
            initialSurprise={editingItem === 'new' ? null : editingItem}
            onSave={handleSave}
            onCancel={() => setEditingItem(null)}
            onPreview={(draft) => setPreviewSurprise(draft)}
          />
        ) : (
          <div className="space-y-8">
            {/* Overview Heading + Primary CTA */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-white">
                  Surprises Overview
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Signed in as {authStatus.email} ·{' '}
                  {authStatus.backend === 'supabase' ? 'Supabase Cloud' : 'Local Preview Storage'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditingItem('new')}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>New Surprise</span>
              </button>
            </div>

            {actionError && (
              <div
                role="alert"
                className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200"
              >
                {actionError}
              </div>
            )}

            {/* 4-Column KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Surprises', value: stats.total },
                { label: 'Active Links', value: stats.active },
                { label: 'Disabled', value: stats.disabled },
                { label: 'Updated This Week', value: stats.recent },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5"
                >
                  <p className="text-xs text-slate-400">{stat.label}</p>
                  <p className="text-2xl sm:text-3xl font-semibold text-white mt-1.5 tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search
                  className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search recipient, slug, or title..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
                />
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
                {(['all', 'active', 'disabled'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === tab
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Surprises List */}
            {filteredSurprises.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center">
                <p className="text-sm text-slate-400 mb-4">
                  {surprises.length === 0
                    ? 'You have not created any surprises yet.'
                    : 'No surprises match your current search or filter.'}
                </p>
                {surprises.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setEditingItem('new')}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create First Surprise</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredSurprises.map((item) => {
                  const createdLabel = new Date(item.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });
                  const activePages = item.config.pages
                    ? Object.values(item.config.pages).filter(Boolean).length
                    : 6;

                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-base font-semibold text-white truncate">
                              {item.recipientName}
                            </h3>
                            <p className="text-xs text-slate-400 truncate mt-0.5">
                              {item.title}
                            </p>
                          </div>

                          <span
                            className={`text-xs font-medium inline-flex items-center gap-1.5 shrink-0 ${
                              item.isActive ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{item.isActive ? 'Active' : 'Disabled'}</span>
                          </span>
                        </div>

                        {/* Clean zero-pill metadata row */}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                          <span className="font-mono text-slate-300">/?s={item.slug}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">Created {createdLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{activePages}/6 pages</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.photos.length} photos</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(item)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-xs text-slate-300 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            {copiedId === item.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy Link</span>
                              </>
                            )}
                          </button>

                          {item.isActive && (
                            <a
                              href={`/?s=${item.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white"
                              title="Open public surprise"
                              aria-label={`Open public link for ${item.recipientName}`}
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewSurprise(item)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-xs text-slate-200 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingItem(item)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-xs text-slate-200 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggle(item)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-xs text-slate-200 whitespace-nowrap cursor-pointer"
                          >
                            {item.isActive ? 'Disable' : 'Enable'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="p-1.5 rounded-lg border border-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-300 cursor-pointer"
                            aria-label={`Delete ${item.recipientName}`}
                            title="Delete permanently"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Permanent Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirm permanent deletion"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-white">
              Permanently Delete Surprise?
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              This will permanently remove <strong className="text-white">{deleteTarget.recipientName}</strong>{' '}
              (<code className="text-rose-300">/?s={deleteTarget.slug}</code>) and all of its media records. Its public link will immediately stop working.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-sm text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-medium cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeployGuide && (
        <DeploymentGuideModal
          backend={authStatus.backend}
          onClose={() => setShowDeployGuide(false)}
        />
      )}
    </div>
  );
}
