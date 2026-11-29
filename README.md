# Secret Countdown

A cinematic, interactive romantic surprise platform featuring real-time Three.js 3D scenes, an emerging teddy bear & glowing heart envelope reveal, an elapsed story counter (`Asia/Kolkata` IST), photo memories carousel, customizable sound effects, and a private Creator Admin Studio.

## Architecture & Routes

- **Public Surprise Experience**: `/` or `/?s=<slug>` (zero admin controls or dashboard links exposed)
- **Private Creator Admin Studio**: `/admin` (authentication required)

### Dual-Mode Backend
1. **Production Mode (Supabase + Cloudflare Pages Free Tier)**: When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured, all authentication, PostgreSQL CRUD, and media storage run directly against Supabase with Row Level Security (RLS).
2. **Local Preview Server Mode**: When Supabase environment variables are not yet configured, `server.ts` provides a local Express backend with `scrypt` hashed admin credentials, JSON database persistence (`.data/db.json`), and safe local file uploads (`.data/uploads/`).

---

## Free-Tier Setup Guide (Your Own Accounts Required)

### Step 1: Set Up Supabase (Free Tier)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard and execute the full contents of:
   `supabase/migrations/001_initial_schema.sql`
   This creates:
   - `public.surprises`
   - `public.surprise_media` (with `ON DELETE CASCADE`)
   - `public.admin_users`
   - Strict Row Level Security policies (public reads active surprises only; admins manage all records)
   - `surprise-media` storage bucket and access policies
3. Go to **Authentication -> Providers -> Email** and turn **OFF** "Allow new users to sign up" so public registration is disabled.
4. Go to **Authentication -> Users -> Add User** and create your admin email & password.
5. (Recommended) Insert your admin email into `public.admin_users`:
   ```sql
   INSERT INTO public.admin_users (email) VALUES ('your-admin@email.com');
   ```
6. Copy your **Project URL** and **anon public key** from **Project Settings -> API**.
   > Never expose your `service_role` key in frontend code or `VITE_` environment variables.

### Step 2: Deploy to Cloudflare Pages (Free Tier)
1. Push this project to a GitHub repository.
2. Log into [Cloudflare Pages](https://pages.cloudflare.com) and create a new project connected to your repository.
3. Configure build settings:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Add Environment Variables in Cloudflare Pages (**Settings -> Environment variables**):
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase `anon` public key
5. Deploy! `public/_redirects` ensures `/admin` routes cleanly to the SPA.

---

## Local Development

```bash
npm install
npm run dev
```

Visit `http://localhost:3000/?s=moonlight-2026` for the public experience or `http://localhost:3000/admin` for the private Creator Studio.
