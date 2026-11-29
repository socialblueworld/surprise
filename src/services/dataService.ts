import { DEFAULT_SURPRISE_CONFIG } from '../constants/themes';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Surprise, SurpriseConfig, SurpriseInput, SurprisePhoto } from '../types/surprise';

// In-memory Bearer token for local preview mode (never persisted in localStorage)
let localAuthToken: string | null = null;
let localAdminEmail: string | null = null;

export interface AuthStatus {
  backend: 'supabase' | 'local';
  needsSetup: boolean;
  authenticated: boolean;
  email: string | null;
}

function mergeConfig(raw: Partial<SurpriseConfig> | undefined): SurpriseConfig {
  return {
    ...DEFAULT_SURPRISE_CONFIG,
    ...(raw || {}),
    sounds: {
      ...DEFAULT_SURPRISE_CONFIG.sounds,
      ...(raw?.sounds || {}),
    },
    pages: {
      ...DEFAULT_SURPRISE_CONFIG.pages,
      ...(raw?.pages || {}),
    },
    customColors: raw?.customColors ? { ...raw.customColors } : undefined,
  };
}

function normalizeSurprise(row: Record<string, unknown>, photos: SurprisePhoto[] = []): Surprise {
  return {
    id: String(row.id),
    slug: String(row.slug),
    recipientName: String(row.recipientName ?? row.recipient_name ?? ''),
    title: String(row.title ?? ''),
    isActive: Boolean(row.isActive ?? row.is_active ?? true),
    config: mergeConfig(row.config as Partial<SurpriseConfig> | undefined),
    photos: photos.sort((a, b) => a.displayOrder - b.displayOrder),
    createdAt: String(row.createdAt ?? row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updatedAt ?? row.updated_at ?? new Date().toISOString()),
  };
}

async function localFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (localAuthToken) {
    headers.set('Authorization', `Bearer ${localAuthToken}`);
  }
  return fetch(url, { ...init, headers });
}

export async function getAuthStatus(): Promise<AuthStatus> {
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    return {
      backend: 'supabase',
      needsSetup: false,
      authenticated: Boolean(user),
      email: user?.email ?? null,
    };
  }

  const res = await localFetch('/api/auth/status');
  const statusJson = (await res.json()) as { needsSetup: boolean };
  let authenticated = false;
  let email: string | null = null;
  if (localAuthToken) {
    const sRes = await localFetch('/api/auth/session');
    if (sRes.ok) {
      const sData = (await sRes.json()) as { email: string };
      authenticated = true;
      email = sData.email;
    } else {
      localAuthToken = null;
      localAdminEmail = null;
    }
  }
  return {
    backend: 'local',
    needsSetup: statusJson.needsSetup,
    authenticated,
    email: email ?? localAdminEmail,
  };
}

export async function setupLocalAdmin(email: string, password: string): Promise<string> {
  const res = await localFetch('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json()) as { token?: string; email?: string; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Setup failed.');
  }
  localAuthToken = data.token;
  localAdminEmail = data.email ?? email;
  return localAdminEmail;
}

export async function signInAdmin(email: string, password: string): Promise<string> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      throw new Error(error?.message || 'Sign in failed.');
    }
    return data.user.email || email;
  }

  const res = await localFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json()) as { token?: string; email?: string; error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Invalid credentials.');
  }
  localAuthToken = data.token;
  localAdminEmail = data.email ?? email;
  return localAdminEmail;
}

export async function signOutAdmin(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
    return;
  }
  localAuthToken = null;
  localAdminEmail = null;
}

// Public Fetch by slug (returns null if missing or disabled)
export async function fetchPublicSurprise(slug: string | null): Promise<Surprise | null> {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('surprises')
      .select('*, surprise_media(*)')
      .eq('is_active', true);

    if (slug) {
      query = query.eq('slug', slug.toLowerCase());
    } else {
      query = query.order('created_at', { ascending: true }).limit(1);
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) return null;

    const row = data[0] as Record<string, unknown>;
    const rawMedia = (row.surprise_media as Array<Record<string, unknown>>) || [];
    const photos: SurprisePhoto[] = rawMedia
      .filter((m) => m.media_type === 'photo')
      .map((m) => ({
        id: String(m.id),
        url: String(m.storage_path),
        caption: String(m.caption ?? ''),
        displayOrder: Number(m.display_order ?? 0),
      }));

    return normalizeSurprise(row, photos);
  }

  const qs = slug ? `?s=${encodeURIComponent(slug)}` : '';
  const res = await fetch(`/api/public/surprise${qs}`);
  if (!res.ok) return null;
  const data = (await res.json()) as { surprise?: Record<string, unknown> };
  if (!data.surprise) return null;
  const rawPhotos = (data.surprise.photos as SurprisePhoto[]) || [];
  return normalizeSurprise(data.surprise, rawPhotos);
}

// Admin: list all surprises
export async function listAllSurprises(): Promise<Surprise[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('surprises')
      .select('*, surprise_media(*)')
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((row) => {
      const r = row as Record<string, unknown>;
      const rawMedia = (r.surprise_media as Array<Record<string, unknown>>) || [];
      const photos: SurprisePhoto[] = rawMedia
        .filter((m) => m.media_type === 'photo')
        .map((m) => ({
          id: String(m.id),
          url: String(m.storage_path),
          caption: String(m.caption ?? ''),
          displayOrder: Number(m.display_order ?? 0),
        }));
      return normalizeSurprise(r, photos);
    });
  }

  const res = await localFetch('/api/admin/surprises');
  const data = (await res.json()) as { surprises?: Array<Record<string, unknown>>; error?: string };
  if (!res.ok) throw new Error(data.error || 'Failed to load surprises.');
  return (data.surprises || []).map((s) =>
    normalizeSurprise(s, (s.photos as SurprisePhoto[]) || [])
  );
}

export async function createSurprise(input: SurpriseInput): Promise<Surprise> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('surprises')
      .insert({
        slug: input.slug.toLowerCase(),
        recipient_name: input.recipientName,
        title: input.title,
        is_active: input.isActive,
        config: input.config,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to create surprise.');

    if (input.photos.length > 0) {
      const mediaRows = input.photos.map((p, idx) => ({
        surprise_id: data.id,
        media_type: 'photo',
        storage_path: p.url,
        caption: p.caption,
        display_order: idx,
      }));
      const { error: mErr } = await supabase.from('surprise_media').insert(mediaRows);
      if (mErr) throw new Error(mErr.message);
    }

    return normalizeSurprise(data as Record<string, unknown>, input.photos);
  }

  const res = await localFetch('/api/admin/surprises', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as { surprise?: Record<string, unknown>; error?: string };
  if (!res.ok || !data.surprise) throw new Error(data.error || 'Failed to create surprise.');
  return normalizeSurprise(data.surprise, (data.surprise.photos as SurprisePhoto[]) || []);
}

export async function updateSurprise(id: string, input: SurpriseInput): Promise<Surprise> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('surprises')
      .update({
        slug: input.slug.toLowerCase(),
        recipient_name: input.recipientName,
        title: input.title,
        is_active: input.isActive,
        config: input.config,
      })
      .eq('id', id)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to update surprise.');

    // Sync photos cleanly
    await supabase.from('surprise_media').delete().eq('surprise_id', id).eq('media_type', 'photo');
    if (input.photos.length > 0) {
      const mediaRows = input.photos.map((p, idx) => ({
        surprise_id: id,
        media_type: 'photo',
        storage_path: p.url,
        caption: p.caption,
        display_order: idx,
      }));
      const { error: mErr } = await supabase.from('surprise_media').insert(mediaRows);
      if (mErr) throw new Error(mErr.message);
    }

    return normalizeSurprise(data as Record<string, unknown>, input.photos);
  }

  const res = await localFetch(`/api/admin/surprises/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  const data = (await res.json()) as { surprise?: Record<string, unknown>; error?: string };
  if (!res.ok || !data.surprise) throw new Error(data.error || 'Failed to update surprise.');
  return normalizeSurprise(data.surprise, (data.surprise.photos as SurprisePhoto[]) || []);
}

export async function toggleSurpriseActive(id: string, isActive: boolean): Promise<Surprise> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('surprises')
      .update({ is_active: isActive })
      .eq('id', id)
      .select('*, surprise_media(*)')
      .single();
    if (error || !data) throw new Error(error?.message || 'Failed to update status.');
    const r = data as Record<string, unknown>;
    const rawMedia = (r.surprise_media as Array<Record<string, unknown>>) || [];
    const photos: SurprisePhoto[] = rawMedia
      .filter((m) => m.media_type === 'photo')
      .map((m) => ({
        id: String(m.id),
        url: String(m.storage_path),
        caption: String(m.caption ?? ''),
        displayOrder: Number(m.display_order ?? 0),
      }));
    return normalizeSurprise(r, photos);
  }

  const res = await localFetch(`/api/admin/surprises/${encodeURIComponent(id)}/toggle`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
  const data = (await res.json()) as { surprise?: Record<string, unknown>; error?: string };
  if (!res.ok || !data.surprise) throw new Error(data.error || 'Failed to update status.');
  return normalizeSurprise(data.surprise, (data.surprise.photos as SurprisePhoto[]) || []);
}

export async function deleteSurprise(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('surprises').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

  const res = await localFetch(`/api/admin/surprises/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const data = (await res.json()) as { error?: string };
    throw new Error(data.error || 'Failed to delete surprise.');
  }
}

export async function compressImageFile(file: File, maxDim = 1600, quality = 0.85): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width <= maxDim && height <= maxDim && file.size < 900_000) {
        resolve(file);
        return;
      }
      const scale = Math.min(1, maxDim / Math.max(width, height));
      width = Math.round(width * scale);
      height = Math.round(height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }));
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadMediaFile(
  file: File,
  folder: 'photos' | 'audio'
): Promise<string> {
  const prepared = folder === 'photos' ? await compressImageFile(file) : file;

  if (isSupabaseConfigured && supabase) {
    const ext = prepared.name.split('.').pop() || (folder === 'photos' ? 'jpg' : 'mp3');
    const storagePath = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage
      .from('surprise-media')
      .upload(storagePath, prepared, {
        cacheControl: '3600',
        upsert: false,
        contentType: prepared.type,
      });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from('surprise-media').getPublicUrl(storagePath);
    return data.publicUrl;
  }

  const dataBase64 = await fileToBase64(prepared);
  const res = await localFetch('/api/admin/upload', {
    method: 'POST',
    body: JSON.stringify({
      filename: prepared.name,
      mimeType: prepared.type || (folder === 'photos' ? 'image/jpeg' : 'audio/mpeg'),
      dataBase64,
    }),
  });
  const data = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed.');
  return data.url;
}
