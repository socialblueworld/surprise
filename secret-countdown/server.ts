import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Ephemeral fallback signing key in memory if SESSION_SECRET is not provided
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface AdminRecord {
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
}

interface StoredPhoto {
  id: string;
  url: string;
  caption: string;
  displayOrder: number;
}

interface StoredSurprise {
  id: string;
  slug: string;
  recipientName: string;
  title: string;
  isActive: boolean;
  config: Record<string, unknown>;
  photos: StoredPhoto[];
  createdAt: string;
  updatedAt: string;
}

interface DbSchema {
  surprises: StoredSurprise[];
}

function getSeedSurprises(): DbSchema {
  const now = new Date().toISOString();
  return {
    surprises: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        slug: 'moonlight-2026',
        recipientName: 'Ananya',
        title: 'Moonlight Keepsake',
        isActive: true,
        createdAt: now,
        updatedAt: now,
        config: {
          startDate: '2026-11-23',
          startTime: '06:52',
          timezone: 'Asia/Kolkata',
          welcomeHeading: 'Hey, Beautiful! ♡',
          welcomeSubtitle: 'A little surprise, made just for you.',
          enterButtonText: 'Can you enter your surprise?',
          timerHeading: 'Our Story Started Here ✨',
          timerSubtitle: 'Every second holds a memory.',
          messageHeading: 'A Little Message For You 💌',
          specialMessage:
            'From that quiet morning at 6:52 AM when everything softly shifted, every ordinary hour has turned into something worth keeping.\n\nThank you for the warmth in your voice, the calm in your laughter, and every unhurried moment we have shared since.',
          finalButtonText: 'Keep this smile ♡',
          finalNote:
            'No matter how many days pass on this clock, you will always be my favorite chapter. Keep smiling — today and every tomorrow.',
          theme: 'blush-romance',
          font: 'elegant',
          textSize: 'medium',
          sounds: {
            bgMusicVolume: 0.35,
          },
        },
        photos: [
          {
            id: 'seed-p1',
            url: '/src/assets/images/memory_sunset_walk_1795919792810.jpg',
            caption: 'Golden hour by the water — the quiet walk we never wanted to end.',
            displayOrder: 0,
          },
          {
            id: 'seed-p2',
            url: '/src/assets/images/memory_lantern_evening_1795919793764.jpg',
            caption: 'Warm tea, lantern glow, and hours that felt like minutes.',
            displayOrder: 1,
          },
          {
            id: 'seed-p3',
            url: '/src/assets/images/memory_botanical_rain_1795919793518.jpg',
            caption: 'Peonies after the soft morning rain inside the glasshouse.',
            displayOrder: 2,
          },
          {
            id: 'seed-p4',
            url: '/src/assets/images/memory_starlight_picnic_1795919794365.jpg',
            caption: 'Under a sky full of quiet stars, wishing time would slow down.',
            displayOrder: 3,
          },
        ],
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        slug: 'special-memory',
        recipientName: 'Meera',
        title: 'Starlight Chapter',
        isActive: true,
        createdAt: now,
        updatedAt: now,
        config: {
          startDate: '2026-11-23',
          startTime: '06:52',
          timezone: 'Asia/Kolkata',
          welcomeHeading: 'Hey, Beautiful! ♡',
          welcomeSubtitle: 'A little surprise, made just for you.',
          enterButtonText: 'Can you enter your surprise?',
          timerHeading: 'Our Story Started Here ✨',
          timerSubtitle: 'Every second holds a memory.',
          messageHeading: 'A Little Message For You 💌',
          specialMessage:
            'Some moments arrive softly and stay forever. Here is to every quiet laugh, late-night talk, and sunlit morning ahead of us.',
          finalButtonText: 'Keep this smile ♡',
          finalNote:
            'May this little page always remind you how deeply appreciated you are.',
          theme: 'dreamy-lavender',
          font: 'dreamy',
          textSize: 'medium',
          sounds: {
            bgMusicVolume: 0.35,
          },
        },
        photos: [
          {
            id: 'seed-p5',
            url: '/src/assets/images/memory_starlight_picnic_1795919794365.jpg',
            caption: 'Lantern light and an endless sky of stars.',
            displayOrder: 0,
          },
          {
            id: 'seed-p6',
            url: '/src/assets/images/memory_lantern_evening_1795919793764.jpg',
            caption: 'Our favorite evening corner.',
            displayOrder: 1,
          },
        ],
      },
    ],
  };
}

function readDb(): DbSchema {
  if (!fs.existsSync(DB_FILE)) {
    const seed = getSeedSurprises();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DbSchema;
    if (!Array.isArray(parsed.surprises)) {
      return getSeedSurprises();
    }
    return parsed;
  } catch {
    return getSeedSurprises();
  }
}

function writeDb(db: DbSchema) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function readAdmin(): AdminRecord | null {
  if (!fs.existsSync(ADMIN_FILE)) return null;
  try {
    return JSON.parse(fs.readFileSync(ADMIN_FILE, 'utf8')) as AdminRecord;
  } catch {
    return null;
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function signToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + 1000 * 60 * 60 * 24 })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      email: string;
      exp: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return { email: parsed.email };
  } catch {
    return null;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = auth.slice(7).trim();
  const verified = verifyToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired session.' });
    return;
  }
  (req as Request & { adminEmail?: string }).adminEmail = verified.email;
  next();
}

function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Serve uploaded files safely with path confinement
  app.get('/uploads/:filename', (req, res) => {
    const rawName = path.basename(req.params.filename || '');
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  // Auth status (safe public check)
  app.get('/api/auth/status', (_req, res) => {
    const envPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const admin = readAdmin();
    res.json({
      needsSetup: !envPasscode && !admin,
      hasEnvPasscode: envPasscode,
    });
  });

  // One-time bootstrap claim when ADMIN_PASSCODE is unset and no admin exists
  app.post('/api/auth/setup', (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({ error: 'Admin passcode is managed via environment configuration.' });
      return;
    }
    if (readAdmin()) {
      res.status(409).json({ error: 'Admin account already exists.' });
      return;
    }
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !email.includes('@') || password.length < 8) {
      res.status(400).json({ error: 'Valid email and password (8+ chars) required.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const record: AdminRecord = {
      email,
      salt,
      hash: hashPassword(password, salt),
      createdAt: new Date().toISOString(),
    };
    fs.writeFileSync(ADMIN_FILE, JSON.stringify(record, null, 2), { flag: 'wx' });
    const token = signToken(email);
    res.json({ token, email });
  });

  // Admin login
  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email || 'admin@secretcountdown.app').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    if (envPasscode) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPasscode);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        res.json({ token: signToken(email), email });
        return;
      }
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const admin = readAdmin();
    if (!admin) {
      res.status(400).json({ error: 'Admin account not yet initialized.' });
      return;
    }

    if (email !== admin.email || !verifyPassword(password, admin.salt, admin.hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    res.json({ token: signToken(admin.email), email: admin.email });
  });

  app.get('/api/auth/session', requireAdmin, (req, res) => {
    res.json({ email: (req as Request & { adminEmail?: string }).adminEmail });
  });

  // Public Surprise Read (Active ONLY)
  app.get('/api/public/surprise', (req, res) => {
    const db = readDb();
    const slug = typeof req.query.s === 'string' ? sanitizeSlug(req.query.s) : '';

    let found: StoredSurprise | undefined;
    if (slug) {
      found = db.surprises.find((item) => item.slug === slug);
    } else {
      found = db.surprises.find((item) => item.isActive);
    }

    if (!found || !found.isActive) {
      res.status(404).json({ error: 'Surprise unavailable' });
      return;
    }

    res.json({ surprise: found });
  });

  // Protected Admin CRUD
  app.get('/api/admin/surprises', requireAdmin, (_req, res) => {
    const db = readDb();
    res.json({ surprises: db.surprises });
  });

  app.post('/api/admin/surprises', requireAdmin, (req, res) => {
    const db = readDb();
    const body = req.body || {};
    const slug = sanitizeSlug(String(body.slug || ''));
    const recipientName = String(body.recipientName || '').trim();
    const title = String(body.title || '').trim() || `Surprise for ${recipientName}`;

    if (!slug || !recipientName) {
      res.status(400).json({ error: 'Recipient name and valid URL slug are required.' });
      return;
    }
    if (db.surprises.some((s) => s.slug === slug)) {
      res.status(409).json({ error: 'That URL slug is already taken.' });
      return;
    }

    const now = new Date().toISOString();
    const created: StoredSurprise = {
      id: crypto.randomUUID(),
      slug,
      recipientName,
      title,
      isActive: body.isActive !== false,
      config: body.config || {},
      photos: Array.isArray(body.photos) ? body.photos : [],
      createdAt: now,
      updatedAt: now,
    };

    db.surprises.unshift(created);
    writeDb(db);
    res.status(201).json({ surprise: created });
  });

  app.put('/api/admin/surprises/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const idx = db.surprises.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Surprise not found.' });
      return;
    }

    const body = req.body || {};
    const slug = sanitizeSlug(String(body.slug || db.surprises[idx].slug));
    const recipientName = String(body.recipientName ?? db.surprises[idx].recipientName).trim();

    if (!slug || !recipientName) {
      res.status(400).json({ error: 'Recipient name and valid URL slug are required.' });
      return;
    }
    if (db.surprises.some((s) => s.slug === slug && s.id !== req.params.id)) {
      res.status(409).json({ error: 'Another surprise already uses that URL slug.' });
      return;
    }

    const updated: StoredSurprise = {
      ...db.surprises[idx],
      slug,
      recipientName,
      title: String(body.title ?? db.surprises[idx].title).trim() || `Surprise for ${recipientName}`,
      isActive: typeof body.isActive === 'boolean' ? body.isActive : db.surprises[idx].isActive,
      config: body.config ?? db.surprises[idx].config,
      photos: Array.isArray(body.photos) ? body.photos : db.surprises[idx].photos,
      updatedAt: new Date().toISOString(),
    };

    db.surprises[idx] = updated;
    writeDb(db);
    res.json({ surprise: updated });
  });

  app.patch('/api/admin/surprises/:id/toggle', requireAdmin, (req, res) => {
    const db = readDb();
    const idx = db.surprises.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Surprise not found.' });
      return;
    }
    const nextActive =
      typeof req.body?.isActive === 'boolean' ? req.body.isActive : !db.surprises[idx].isActive;
    db.surprises[idx] = {
      ...db.surprises[idx],
      isActive: nextActive,
      updatedAt: new Date().toISOString(),
    };
    writeDb(db);
    res.json({ surprise: db.surprises[idx] });
  });

  app.delete('/api/admin/surprises/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const exists = db.surprises.some((s) => s.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Surprise not found.' });
      return;
    }
    db.surprises = db.surprises.filter((s) => s.id !== req.params.id);
    writeDb(db);
    res.json({ deleted: true });
  });

  // Safe local media upload (images & audio)
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const { filename, mimeType, dataBase64 } = req.body || {};
    if (typeof dataBase64 !== 'string' || typeof mimeType !== 'string') {
      res.status(400).json({ error: 'Invalid upload payload.' });
      return;
    }

    const allowedExts: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
      'audio/mpeg': '.mp3',
      'audio/mp3': '.mp3',
      'audio/wav': '.wav',
      'audio/x-wav': '.wav',
      'audio/ogg': '.ogg',
      'audio/mp4': '.m4a',
      'audio/aac': '.aac',
      'audio/webm': '.webm',
    };

    const ext = allowedExts[mimeType.toLowerCase()];
    if (!ext) {
      res.status(400).json({ error: 'Unsupported media file type.' });
      return;
    }

    const base64Clean = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    const buffer = Buffer.from(base64Clean, 'base64');
    if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) {
      res.status(400).json({ error: 'File must be between 1 byte and 10 MB.' });
      return;
    }

    const safePrefix = String(filename || 'media')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 24) || 'media';
    const finalName = `${safePrefix}-${crypto.randomUUID()}${ext}`;
    const destPath = path.resolve(UPLOADS_DIR, finalName);
    if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid destination path.' });
      return;
    }

    fs.writeFileSync(destPath, buffer);
    res.json({ url: `/uploads/${finalName}` });
  });

  // Mount Vite middleware in development, or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Secret Countdown running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
