import { useEffect, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Eye,
  Heart,
  ImagePlus,
  Link2,
  Music,
  Palette,
  Pause,
  Play,
  Power,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  Type,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  DEFAULT_DEMO_PHOTOS,
  DEFAULT_SURPRISE_CONFIG,
  FONTS,
  TEXT_SIZES,
  THEMES,
  resolveThemePalette,
} from '../../constants/themes';
import { uploadMediaFile } from '../../services/dataService';
import type {
  FontId,
  SoundSlot,
  Surprise,
  SurpriseInput,
  SurprisePageToggles,
  SurprisePhoto,
  TextSizeId,
  ThemeId,
} from '../../types/surprise';
import { soundEngine } from '../../utils/soundEngine';
import { formatISTDisplay } from '../../utils/timeCalc';

interface SurpriseEditorProps {
  initialSurprise: Surprise | null;
  onSave: (input: SurpriseInput, existingId?: string) => Promise<void>;
  onCancel: () => void;
  onPreview: (draft: Surprise) => void;
}

type EditorTab = 'story' | 'pages' | 'design' | 'photos' | 'sounds';

const PAGE_ITEMS: Array<{
  key: keyof SurprisePageToggles;
  title: string;
  description: string;
}> = [
  {
    key: 'welcome',
    title: '1. Welcome Screen (3D Heart)',
    description: 'Full-screen romantic intro with floating 3D heart and entry button.',
  },
  {
    key: 'envelope',
    title: '2. 3D Love Envelope & Teddy',
    description: 'Interactive wax seal, opening envelope flap, emerging teddy bear & rising heart.',
  },
  {
    key: 'counter',
    title: '3. Elapsed Time Counter',
    description: 'Live Days, Hours, Minutes, and Seconds counter calculated in IST.',
  },
  {
    key: 'message',
    title: '4. Personal Message Card',
    description: 'Heartfelt letter section with animated heart emblem.',
  },
  {
    key: 'photos',
    title: '5. Photo Memories Gallery',
    description: 'Interactive carousel with captions, swipe gestures, and fullscreen viewer.',
  },
  {
    key: 'finalSurprise',
    title: '6. Final Surprise & Exit Note',
    description: 'Heart confetti button, final keepsake popup, and exit flow.',
  },
];

const SOUND_SLOTS: Array<{ key: SoundSlot; label: string; hint: string }> = [
  { key: 'enterSurprise', label: '1. Enter Surprise Button', hint: 'Played when clicking the welcome button' },
  { key: 'envelopeOpen', label: '2. Envelope Opening', hint: 'Played when tapping the wax seal' },
  { key: 'teddyReveal', label: '3. Teddy & Heart Reveal', hint: 'Played as the teddy emerges' },
  { key: 'photoMemory', label: '4. Photo Memory Interaction', hint: 'Played when browsing or zooming photos' },
  { key: 'finalSurprise', label: '5. Final Surprise Button', hint: 'Played when opening the final note' },
  { key: 'keepSmile', label: '6. Keep This Smile Button', hint: 'Played when closing the final note' },
];

export function SurpriseEditor({
  initialSurprise,
  onSave,
  onCancel,
  onPreview,
}: SurpriseEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('story');
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingSoundKey, setUploadingSoundKey] = useState<string | null>(null);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [isBgPreviewPlaying, setIsBgPreviewPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [recipientName, setRecipientName] = useState(
    initialSurprise?.recipientName ?? ''
  );
  const [title, setTitle] = useState(initialSurprise?.title ?? '');
  const [slug, setSlug] = useState(initialSurprise?.slug ?? '');
  const [isActive, setIsActive] = useState(initialSurprise?.isActive ?? true);
  const [config, setConfig] = useState(() => ({
    ...DEFAULT_SURPRISE_CONFIG,
    ...(initialSurprise?.config ?? {}),
    sounds: {
      ...DEFAULT_SURPRISE_CONFIG.sounds,
      ...(initialSurprise?.config?.sounds ?? {}),
    },
    pages: {
      ...DEFAULT_SURPRISE_CONFIG.pages,
      ...(initialSurprise?.config?.pages ?? {}),
    },
  }));
  const [photos, setPhotos] = useState<SurprisePhoto[]>(
    initialSurprise?.photos ?? []
  );

  useEffect(() => {
    const unsub = soundEngine.subscribe(() => {
      setIsBgPreviewPlaying(soundEngine.getState().isBgPlaying);
    });
    return () => {
      unsub();
      soundEngine.stopBgMusic();
      soundEngine.stopPreviousSfx();
    };
  }, []);

  const togglePageVisibility = (key: keyof SurprisePageToggles) => {
    const current = config.pages;
    const nextVal = !current[key];
    const enabledCount = Object.values(current).filter(Boolean).length;
    if (!nextVal && enabledCount <= 1) {
      setError('At least one page or section must remain enabled for visitors.');
      return;
    }
    setError(null);
    setConfig((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        [key]: nextVal,
      },
    }));
  };

  const handleAddPhotoUrl = () => {
    const trimmed = photoUrlInput.trim();
    if (!trimmed) return;
    setError(null);
    setPhotos((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        url: trimmed,
        caption: '',
        displayOrder: prev.length,
      },
    ]);
    setPhotoUrlInput('');
  };

  const handleToggleBgPreview = () => {
    soundEngine.configureBgMusic(
      config.sounds.backgroundMusic,
      config.sounds.bgMusicVolume ?? 0.35
    );
    soundEngine.setMuted(false);
    soundEngine.toggleBgMusic();
  };

  const slugify = (val: string) =>
    val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

  const buildDraftSurprise = (): Surprise => ({
    id: initialSurprise?.id ?? 'preview-draft',
    slug: slugify(slug || recipientName || 'preview'),
    recipientName: recipientName.trim() || 'Someone Special',
    title: title.trim() || 'Keepsake Surprise',
    isActive,
    config,
    photos,
    createdAt: initialSurprise?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const handleSave = async () => {
    setError(null);
    const cleanSlug = slugify(slug);
    if (!recipientName.trim()) {
      setError('Please enter the recipient name or nickname.');
      setActiveTab('story');
      return;
    }
    if (!cleanSlug) {
      setError('Please enter a valid URL slug (letters, numbers, hyphens).');
      setActiveTab('story');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          slug: cleanSlug,
          recipientName: recipientName.trim(),
          title: title.trim() || `Surprise for ${recipientName.trim()}`,
          isActive,
          config,
          photos: photos.map((p, idx) => ({ ...p, displayOrder: idx })),
        },
        initialSurprise?.id
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save surprise.');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    setUploadingPhoto(true);
    try {
      const uploaded: SurprisePhoto[] = [];
      for (let i = 0; i < files.length; i++) {
        const url = await uploadMediaFile(files[i], 'photos');
        uploaded.push({
          id: crypto.randomUUID(),
          url,
          caption: '',
          displayOrder: photos.length + i,
        });
      }
      setPhotos((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const movePhoto = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= photos.length) return;
    setPhotos((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next.map((p, i) => ({ ...p, displayOrder: i }));
    });
  };

  const handleSoundUpload = async (
    slot: SoundSlot | 'backgroundMusic',
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingSoundKey(slot);
    try {
      const url = await uploadMediaFile(file, 'audio');
      setConfig((prev) => ({
        ...prev,
        sounds: {
          ...prev.sounds,
          [slot]: url,
        },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setUploadingSoundKey(null);
      e.target.value = '';
    }
  };

  const previewTheme = resolveThemePalette(config);
  const previewFont = FONTS[config.font];
  const previewTextSize = TEXT_SIZES[config.textSize];
  const enabledPagesCount = Object.values(config.pages).filter(Boolean).length;
  const startingSceneLabel = config.pages.welcome
    ? 'Welcome Screen (3D Heart)'
    : config.pages.envelope
      ? '3D Love Envelope & Teddy'
      : 'Story Page (Counter / Message / Photos)';

  return (
    <div className="space-y-6">
      {/* Editor Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Back to surprises list"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-white">
              {initialSurprise ? `Editing: ${initialSurprise.recipientName}` : 'Create New Surprise'}
            </h2>
            <p className="text-xs text-slate-400">
              {slug ? `Public URL: /?s=${slugify(slug)}` : 'Configure story, design, photos, and sounds'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onPreview(buildDraftSurprise())}
            className="px-4 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : initialSurprise ? 'Save Changes' : 'Create Surprise'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {/* Segmented Studio Navigation */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
        {(
          [
            { id: 'story', label: 'Story & Copy', icon: Heart },
            { id: 'pages', label: `Pages (${enabledPagesCount}/6)`, icon: SlidersHorizontal },
            { id: 'design', label: 'Colors & Design', icon: Palette },
            { id: 'photos', label: `Photos (${photos.length})`, icon: ImagePlus },
            { id: 'sounds', label: 'Music & Sounds', icon: Volume2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: STORY & COPY */}
      {activeTab === 'story' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white">Identity & Link</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Recipient Name / Nickname
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => {
                    setRecipientName(e.target.value);
                    if (!initialSurprise && !slug) {
                      setSlug(slugify(e.target.value));
                    }
                  }}
                  placeholder="e.g. Ananya"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Unique URL Slug
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                  placeholder="e.g. moonlight-2026"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-mono text-white focus:outline-none focus:border-rose-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Internal Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Anniversary Keepsake"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>

              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 accent-rose-500 rounded"
                  />
                  <span>Active (public link enabled)</span>
                </label>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800">
              <h4 className="text-xs font-semibold text-slate-200 mb-3">
                Elapsed Counter Start (Asia/Kolkata IST)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Start Date</label>
                  <input
                    type="date"
                    value={config.startDate}
                    onChange={(e) => setConfig({ ...config, startDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white tabular-nums focus:outline-none focus:border-rose-400"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Start Time (IST)</label>
                  <input
                    type="time"
                    value={config.startTime}
                    onChange={(e) => setConfig({ ...config, startTime: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white tabular-nums focus:outline-none focus:border-rose-400"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Computed anchor: {formatISTDisplay(config.startDate, config.startTime)}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white">Welcome & Personal Notes</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Welcome Heading
                </label>
                <input
                  type="text"
                  value={config.welcomeHeading}
                  onChange={(e) => setConfig({ ...config, welcomeHeading: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Enter Button Label
                </label>
                <input
                  type="text"
                  value={config.enterButtonText}
                  onChange={(e) => setConfig({ ...config, enterButtonText: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Welcome Subtitle
              </label>
              <input
                type="text"
                value={config.welcomeSubtitle}
                onChange={(e) => setConfig({ ...config, welcomeSubtitle: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Counter Heading
                </label>
                <input
                  type="text"
                  value={config.timerHeading}
                  onChange={(e) => setConfig({ ...config, timerHeading: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Counter Supporting Text
                </label>
                <input
                  type="text"
                  value={config.timerSubtitle}
                  onChange={(e) => setConfig({ ...config, timerSubtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Personal Message Heading
              </label>
              <input
                type="text"
                value={config.messageHeading}
                onChange={(e) => setConfig({ ...config, messageHeading: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Special Message
              </label>
              <textarea
                rows={4}
                value={config.specialMessage}
                onChange={(e) => setConfig({ ...config, specialMessage: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Final Button Text
                </label>
                <input
                  type="text"
                  value={config.finalButtonText}
                  onChange={(e) => setConfig({ ...config, finalButtonText: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Final Popup Note
                </label>
                <textarea
                  rows={2}
                  value={config.finalNote}
                  onChange={(e) => setConfig({ ...config, finalNote: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-rose-400"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PAGES & VISIBILITY CONTROL */}
      {activeTab === 'pages' && (
        <div className="space-y-6">
          {/* Master Link Enable/Disable */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Power
                  className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-amber-400'}`}
                  aria-hidden="true"
                />
                <h3 className="text-sm font-semibold text-white">
                  Master Surprise Link ({isActive ? 'Enabled' : 'Disabled'})
                </h3>
              </div>
              <p className="text-xs text-slate-400">
                {isActive
                  ? 'Visitors opening this link can view all enabled pages below.'
                  : 'This entire surprise link is turned off. Visitors will see an Unavailable notice.'}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive(!isActive)}
              className={`px-4 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
              }`}
            >
              {isActive ? 'Link Active — Click to Disable' : 'Link Disabled — Click to Enable'}
            </button>
          </div>

          {/* Individual Scene / Page Switches */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Enable or Disable Individual Pages
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Visitor flow starts at: <span className="text-rose-300 font-medium">{startingSceneLabel}</span>
                </p>
              </div>

              {enabledPagesCount < 6 && (
                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      pages: { ...DEFAULT_SURPRISE_CONFIG.pages },
                    }))
                  }
                  className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Enable All Pages</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {PAGE_ITEMS.map((item) => {
                const enabled = config.pages[item.key];
                return (
                  <div
                    key={item.key}
                    className={`rounded-xl border p-4 flex items-center justify-between gap-4 transition-colors ${
                      enabled
                        ? 'border-slate-700/90 bg-slate-950/60'
                        : 'border-slate-800/70 bg-slate-950/30 opacity-75'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white">{item.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`Toggle ${item.title}`}
                      onClick={() => togglePageVisibility(item.key)}
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                        enabled
                          ? 'bg-rose-600 border-rose-400'
                          : 'bg-slate-800 border-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                          enabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DESIGN STUDIO */}
      {activeTab === 'design' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            {/* Colour Themes */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
              <h3 className="text-sm font-semibold text-white mb-4">Colour Theme</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {(Object.keys(THEMES) as ThemeId[]).map((tid) => {
                  const t = THEMES[tid];
                  const selected = config.theme === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setConfig({ ...config, theme: tid })}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'border-rose-400 bg-slate-800/80'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-white">{t.name}</span>
                        <div className="flex items-center gap-1">
                          {t.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="w-3.5 h-3.5 rounded-full border border-white/20"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-400">{t.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Typography */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-4">
                <Type className="w-4 h-4 text-slate-400" />
                <h3 className="text-sm font-semibold text-white">Typography Pairing</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(Object.keys(FONTS) as FontId[]).map((fid) => {
                  const f = FONTS[fid];
                  const selected = config.font === fid;
                  return (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => setConfig({ ...config, font: fid })}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'border-rose-400 bg-slate-800/80'
                          : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                      }`}
                    >
                      <p
                        className="text-lg font-semibold text-white mb-1"
                        style={{ fontFamily: f.displayFont }}
                      >
                        {f.name}
                      </p>
                      <p className="text-xs text-slate-400">{f.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Color Fine-Tuning */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Custom Color Override</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Fine-tune the heart, button glow, and background colors beyond the preset themes.
                  </p>
                </div>
                {(config.customColors?.accentHex || config.customColors?.bgHex) && (
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, customColors: undefined })}
                    className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Colors</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
                  <div>
                    <span className="block text-xs font-medium text-white">
                      Heart, Button & Accent Color
                    </span>
                    <span className="block text-xs font-mono text-slate-400 mt-0.5">
                      {previewTheme.heartHex}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={config.customColors?.accentHex || THEMES[config.theme].heartHex}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        customColors: {
                          ...config.customColors,
                          accentHex: e.target.value,
                        },
                      })
                    }
                    className="w-10 h-10 rounded-lg border border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 cursor-pointer">
                  <div>
                    <span className="block text-xs font-medium text-white">
                      Background Mood Color
                    </span>
                    <span className="block text-xs font-mono text-slate-400 mt-0.5">
                      {previewTheme.bgHex}
                    </span>
                  </div>
                  <input
                    type="color"
                    value={config.customColors?.bgHex || THEMES[config.theme].bgHex}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        customColors: {
                          ...config.customColors,
                          bgHex: e.target.value,
                        },
                      })
                    }
                    className="w-10 h-10 rounded-lg border border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* Text Size */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
              <h3 className="text-sm font-semibold text-white mb-4">Text Size</h3>
              <div className="grid grid-cols-3 gap-3">
                {(Object.keys(TEXT_SIZES) as TextSizeId[]).map((sid) => {
                  const s = TEXT_SIZES[sid];
                  const selected = config.textSize === sid;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setConfig({ ...config, textSize: sid })}
                      className={`py-2.5 px-4 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
                        selected
                          ? 'border-rose-400 bg-slate-800/80 text-white'
                          : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Design Studio Preview */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
            <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>Live Style Preview</span>
              <span>{previewTheme.name} · {previewFont.name}</span>
            </div>
            <div
              className="p-7 text-center space-y-5 transition-all duration-300"
              style={{
                background: previewTheme.bgGradient,
                color: previewTheme.textPrimary,
                fontFamily: previewFont.bodyFont,
              }}
            >
              <p className="text-xs tracking-wide" style={{ color: previewTheme.textAccent }}>
                For {recipientName || 'Someone Special'}
              </p>
              <h4
                className="font-semibold text-balance leading-tight"
                style={{
                  fontFamily: previewFont.displayFont,
                  fontSize: `calc(${previewTextSize.heroHeading} * 0.65)`,
                }}
              >
                {config.welcomeHeading}
              </h4>
              <p
                className="opacity-90"
                style={{
                  color: previewTheme.textSecondary,
                  fontSize: previewTextSize.bodyText,
                }}
              >
                {config.welcomeSubtitle}
              </p>

              <div
                className="rounded-2xl p-4 border text-left"
                style={{
                  backgroundColor: previewTheme.cardBg,
                  borderColor: previewTheme.cardBorder,
                  boxShadow: previewTheme.cardGlow,
                }}
              >
                <p
                  className="font-semibold text-sm mb-1"
                  style={{ fontFamily: previewFont.displayFont }}
                >
                  {config.messageHeading}
                </p>
                <p
                  className="text-xs leading-relaxed line-clamp-3"
                  style={{ color: previewTheme.textSecondary }}
                >
                  {config.specialMessage}
                </p>
              </div>

              <span
                className="inline-block px-5 py-2.5 rounded-xl text-xs font-medium"
                style={{
                  background: previewTheme.buttonBg,
                  color: previewTheme.buttonText,
                  boxShadow: previewTheme.buttonGlow,
                }}
              >
                {config.enterButtonText}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PHOTO MEMORIES */}
      {activeTab === 'photos' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Photo Memories Gallery</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Upload multiple photos, paste an image URL, customize captions, and arrange order.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {photos.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setPhotos(DEFAULT_DEMO_PHOTOS)}
                    className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 cursor-pointer"
                  >
                    Load Starter Photos
                  </button>
                )}
                <label className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photos'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingPhoto}
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-3 border-t border-slate-800/80">
              <div className="relative flex-1 min-w-[200px]">
                <Link2 className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="url"
                  value={photoUrlInput}
                  onChange={(e) => setPhotoUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPhotoUrl();
                    }
                  }}
                  placeholder="Or paste direct image URL (https://...)"
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
                />
              </div>
              <button
                type="button"
                onClick={handleAddPhotoUrl}
                className="px-4 py-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs sm:text-sm font-medium text-white shrink-0 cursor-pointer"
              >
                Add Image URL
              </button>
            </div>
          </div>

          {photos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 p-12 text-center text-slate-400 text-sm">
              No photos added yet. Upload photos above or load starter photos to preview the gallery.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 flex gap-4 items-start"
                >
                  <img
                    src={photo.url}
                    alt={photo.caption || `Memory ${idx + 1}`}
                    className="w-24 h-20 rounded-xl object-cover shrink-0 border border-slate-800"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-400 tabular-nums">
                        Photo {idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => movePhoto(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          aria-label="Move photo up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePhoto(idx, 1)}
                          disabled={idx === photos.length - 1}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                          aria-label="Move photo down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPhotos((prev) =>
                              prev
                                .filter((p) => p.id !== photo.id)
                                .map((p, i) => ({ ...p, displayOrder: i }))
                            )
                          }
                          className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-300 cursor-pointer"
                          aria-label="Remove photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={photo.caption}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPhotos((prev) =>
                          prev.map((p) => (p.id === photo.id ? { ...p, caption: val } : p))
                        );
                      }}
                      placeholder="Optional caption for this memory..."
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-rose-400"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SOUND SYSTEM */}
      {activeTab === 'sounds' && (
        <div className="space-y-5">
          {/* Background Music */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">
                  <Music className="w-5 h-5 text-rose-300" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Background Music</h3>
                  <p className="text-xs text-slate-400">
                    {config.sounds.backgroundMusic
                      ? 'Custom track uploaded · Starts gently after visitor enters'
                      : 'Using built-in soft ambient musicbox pad (optional custom upload)'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleBgPreview}
                  className="px-3 py-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-medium text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isBgPreviewPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 text-rose-300" />
                      <span>Stop Music</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 text-rose-300" />
                      <span>Test Music</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <span>Volume</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={config.sounds.bgMusicVolume}
                    onChange={(e) => {
                      const nextVol = parseFloat(e.target.value);
                      soundEngine.setBgVolume(nextVol);
                      setConfig({
                        ...config,
                        sounds: {
                          ...config.sounds,
                          bgMusicVolume: nextVol,
                        },
                      });
                    }}
                    className="w-24 accent-rose-400"
                  />
                </div>

                <label className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingSoundKey === 'backgroundMusic' ? 'Uploading...' : 'Upload Audio'}</span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => handleSoundUpload('backgroundMusic', e)}
                    className="sr-only"
                  />
                </label>

                {config.sounds.backgroundMusic && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        sounds: { ...config.sounds, backgroundMusic: undefined },
                      })
                    }
                    className="p-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
                    title="Reset to built-in ambient pad"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 6 Interaction Sound Slots */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SOUND_SLOTS.map((slot) => {
              const hasCustom = Boolean(config.sounds[slot.key]);
              return (
                <div
                  key={slot.key}
                  className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <h4 className="text-sm font-medium text-white">{slot.label}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{slot.hint}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    <span className="text-xs text-slate-400">
                      {hasCustom ? 'Custom audio ready' : 'Default soft chime'}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => soundEngine.playSlot(slot.key, config.sounds)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Test</span>
                      </button>

                      <label className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white inline-flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingSoundKey === slot.key ? '...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={(e) => handleSoundUpload(slot.key, e)}
                          className="sr-only"
                        />
                      </label>

                      {hasCustom && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfig({
                              ...config,
                              sounds: { ...config.sounds, [slot.key]: undefined },
                            })
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                          title="Reset to default chime"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
