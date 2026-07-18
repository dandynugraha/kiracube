# 🛠️ Tutorial Setup Supabase untuk KIRA

> Ikuti urut dari atas ke bawah. Total waktu ±15 menit.
> Project kamu: `https://zyqgmqqbknvsmbdjpspx.supabase.co`

---

## LANGKAH 1 — Jalankan SQL Schema

1. Buka [supabase.com/dashboard](https://supabase.com/dashboard) → pilih project **zyqgmqqbknvsmbdjpspx**
2. Klik menu kiri **SQL Editor** → **New query**
3. Buka file `supabase/migrations/001_kira_schema.sql` di repo ini, **copy SEMUA isinya**, paste ke SQL Editor
4. Klik **Run** (atau Ctrl+Enter)
5. ✅ Harus muncul "Success. No rows returned"

> Script ini **aman dijalankan ulang** kapan pun — termasuk kalau run sebelumnya error di tengah jalan (tabel dibuat dengan `if not exists`, policy di-`drop` dulu sebelum dibuat ulang).

**Cek hasil:** menu **Table Editor** → harus ada 8 tabel: `profiles`, `progress`, `user_stats`, `classes`, `class_members`, `battles`, `daily_submissions`, `certificates`.

---

## LANGKAH 2 — Setup Google OAuth

### 2a. Buat OAuth Client di Google Cloud

1. Buka [console.cloud.google.com](https://console.cloud.google.com)
2. Buat project baru (nama bebas, mis. "KIRA") — atau pakai project yang ada
3. Menu ☰ → **APIs & Services** → **OAuth consent screen**
   - User Type: **External** → Create
   - App name: `KIRA`, isi email support & developer → Save
   - Scopes & Test users: langsung **Save and Continue** saja
   - Terakhir, di halaman consent screen klik **Publish App** (supaya semua akun Google bisa login, bukan cuma test user)
4. Menu **APIs & Services** → **Credentials** → **+ Create Credentials** → **OAuth client ID**
   - Application type: **Web application**
   - Name: `KIRA Web`
   - **Authorized JavaScript origins** — tambahkan DUA:
     ```
     http://localhost:3000
     https://dandynugraha.github.io
     ```
   - **Authorized redirect URIs** — tambahkan SATU (ini punya Supabase, bukan punya app):
     ```
     https://zyqgmqqbknvsmbdjpspx.supabase.co/auth/v1/callback
     ```
   - Klik **Create** → catat **Client ID** dan **Client Secret**

### 2b. Aktifkan Google Provider di Supabase

1. Dashboard Supabase → **Authentication** → **Sign In / Providers** (atau "Providers")
2. Cari **Google** → toggle **Enable**
3. Paste **Client ID** dan **Client Secret** dari langkah 2a
4. **Save**

### 2c. Set Redirect URLs di Supabase

1. Masih di **Authentication** → **URL Configuration**
2. **Site URL**: `https://dandynugraha.github.io/kiracube`
3. **Redirect URLs** — tambahkan SEMUA ini (satu per baris):
   ```
   http://localhost:3000/auth/callback/
   http://localhost:3000/**
   https://dandynugraha.github.io/kiracube/auth/callback/
   https://dandynugraha.github.io/kiracube/**
   ```
4. **Save**

---

## LANGKAH 3 — Environment Variables (lokal)

Buat file `kira/.env.local` (sudah dibuatkan, cek saja isinya):

```env
NEXT_PUBLIC_SUPABASE_URL=https://zyqgmqqbknvsmbdjpspx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp5cWdtcXFia252c21iZGpwc3B4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM3NDkwMzgsImV4cCI6MjA5OTMyNTAzOH0.B_UPS9midY4OBfTDDPmb9WNptHC9zbKf0rY68JQVtvk
```

> Catatan: anon key memang aman ditaruh di client (public by design) — datanya dilindungi RLS policies yang sudah di-set di LANGKAH 1. Nilai yang sama juga sudah jadi fallback di `src/lib/supabase.ts` supaya build GitHub Actions jalan tanpa secrets.

---

## LANGKAH 4 — Run Dev (lokal)

```bash
cd kira
npm install        # sekali saja
npm run dev        # buka http://localhost:3000
```

Test checklist lokal:
- [ ] Splash → Onboarding → Login muncul
- [ ] "Login dengan Google" → pilih akun → balik ke app dengan nama+avatar Google
- [ ] Home menampilkan nama kamu
- [ ] Mode Guru → Buat Kelas → dapat kode 4 digit + QR
- [ ] Buka browser lain/incognito → login akun lain → Join Kelas pakai kode → muncul di dashboard guru
- [ ] Battle: buat battle di satu browser, join dari browser lain → race jalan realtime

---

## LANGKAH 5 — Deploy ke GitHub Pages

1. Push repo:
   ```bash
   cd kira
   git init
   git add .
   git commit -m "KIRA v2 full flow"
   git branch -M main
   git remote add origin https://github.com/dandynugraha/kiracube.git
   git push -u origin main
   ```
2. GitHub → repo `kiracube` → **Settings** → **Pages** → Source: **GitHub Actions**
3. Workflow `.github/workflows/deploy.yml` otomatis build & deploy tiap push ke `main`
4. App live di: **https://dandynugraha.github.io/kiracube/**

> basePath `/kiracube` otomatis diisi dari nama repo oleh workflow — tidak perlu setting apa pun.

---

## LANGKAH 6 — Test Produksi

- [ ] Buka https://dandynugraha.github.io/kiracube/ di HP
- [ ] Login Google jalan (kalau redirect error → cek lagi LANGKAH 2c, URL harus persis)
- [ ] Scan sertifikat QR → membuka halaman verifikasi & menampilkan "Sertifikat ASLI"

---

## Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| Klik login → error `redirect_uri_mismatch` | Redirect URI di Google Cloud kurang/salah — harus persis `https://zyqgmqqbknvsmbdjpspx.supabase.co/auth/v1/callback` |
| Login sukses tapi balik ke halaman kosong / localhost | Redirect URLs di Supabase (LANGKAH 2c) belum lengkap |
| Error `relation "public.profiles" does not exist` | SQL LANGKAH 1 belum dijalankan |
| Join kelas: "tidak ditemukan" padahal kode benar | Kelas dibuat oleh akun yang belum login? Atau `closed = true`. Cek Table Editor → `classes` |
| Battle tidak realtime | Cek **Project Settings → API → Realtime** enabled (default on). Battle pakai channel broadcast, tidak butuh publication |
| Progress tidak tersimpan di cloud | User belum login (mode tamu = localStorage saja — memang begitu desainnya) |

## Struktur Data (ringkas)

| Tabel | Isi | Siapa boleh apa |
|---|---|---|
| `profiles` | nama + avatar Google | semua login baca; tulis milik sendiri |
| `progress` | ⭐ & waktu solve per sisi | milik sendiri; guru baca siswa kelasnya |
| `user_stats` | streak, counters, badges, final | milik sendiri |
| `classes` | kelas guru (kode 4 digit, assignment, timer) | semua login baca; owner kelola |
| `class_members` | keanggotaan siswa | siswa kelola sendiri; owner lihat |
| `battles` | undangan & skor battle | login baca; peserta update |
| `daily_submissions` | jawaban daily challenge | login baca (leaderboard); tulis sendiri |
| `certificates` | sertifikat + nomor unik | **anon boleh baca** (verifikasi QR publik) |
