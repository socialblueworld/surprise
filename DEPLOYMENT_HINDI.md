# Secret Countdown — हिंदी Deployment Guide (Free Tier)

यह गाइड आपको **Supabase (Free Tier)** और **Cloudflare Pages (Free Tier)** का उपयोग करके अपनी **Secret Countdown** वेबसाइट को पूरी तरह फ्री में लाइव करने का तरीका बताती है।

> ध्यान दें: इसके लिए आपको अपने खुद के Supabase और Cloudflare/GitHub अकाउंट की आवश्यकता होगी।

---

## चरण 1: Supabase Database और Auth सेटअप करें (Free Tier)

1. [supabase.com](https://supabase.com) पर जाएँ और अपने अकाउंट से लॉग-इन करके **New Project** बनाएँ।
2. प्रोजेक्ट तैयार होने के बाद, बाईं ओर **SQL Editor** खोलें।
3. इस प्रोजेक्ट में मौजूद फाइल `supabase/migrations/001_initial_schema.sql` का पूरा SQL कोड कॉपी करके SQL Editor में पेस्ट करें और **Run** दबाएँ।
   - इससे `surprises`, `surprise_media`, और `admin_users` टेबल्स बन जाएँगी।
   - Row Level Security (RLS) अपने आप चालू हो जाएगी ताकि पब्लिक यूज़र सिर्फ़ active सरप्राइज़ देख सकें और कोई भी डेटा बदल न सके।
   - `surprise-media` Storage Bucket भी अपने आप बन जाएगा।
4. **Public Signup बंद करें**:
   - **Authentication -> Providers -> Email** पर जाएँ।
   - **"Allow new users to sign up"** को **OFF** कर दें।
5. **अपना Admin User बनाएँ**:
   - **Authentication -> Users -> Add user -> Create new user** पर क्लिक करें और अपना Admin Email व Password डालें।
6. **Admin Allowlist में Email जोड़ें** (SQL Editor में चलाएँ):
   ```sql
   INSERT INTO public.admin_users (email) VALUES ('apna-email@example.com');
   ```
7. **API Keys कॉपी करें**:
   - **Project Settings -> API** में जाएँ।
   - वहाँ से **Project URL** और **anon public key** कॉपी कर लें।
   - ⚠️ **चेतावनी**: कभी भी `service_role` key को frontend या `VITE_` variable में न डालें।

---

## चरण 2: Cloudflare Pages पर वेबसाइट Deploy करें (Free Tier)

1. इस पूरे प्रोजेक्ट को अपने **GitHub** repository में push करें।
2. [dash.cloudflare.com](https://dash.cloudflare.com) पर लॉग-इन करें और **Workers & Pages -> Create -> Pages -> Connect to Git** चुनें।
3. अपनी GitHub repository चुनें और ये Build Settings डालें:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. **Environment Variables** सेक्शन में यह दो variables जोड़ें:
   - `VITE_SUPABASE_URL` = (आपका Supabase Project URL)
   - `VITE_SUPABASE_ANON_KEY` = (आपका Supabase anon public key)
5. **Save and Deploy** पर क्लिक करें।

---

## चरण 3: इस्तेमाल कैसे करें

- **Admin Panel खोलने के लिए**: `https://your-site.pages.dev/admin` पर जाएँ और अपने Admin Email व Password से लॉग-इन करें।
- **नया Surprise बनाने के बाद**: आपको हर व्यक्ति के लिए अलग लिंक मिलेगा, जैसे:
  - `https://your-site.pages.dev/?s=moonlight-2026`
  - `https://your-site.pages.dev/?s=special-memory`
- पब्लिक लिंक पर कोई भी Admin बटन या एडिट विकल्प नहीं दिखाई देगा।
