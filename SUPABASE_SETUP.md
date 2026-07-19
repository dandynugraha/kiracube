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

## LANGKAH 2 — Auth Email (kode OTP)

> Login KIRA sekarang memakai **kode 6 digit via email** — tanpa password, tanpa Google Cloud, tanpa redirect URL. Jauh lebih simpel dan aman untuk GitHub Pages.

**Hampir tidak ada yang perlu di-setup** — Email provider aktif secara default di Supabase. Cukup cek dua hal:

1. Dashboard → **Authentication** → **Sign In / Providers** → pastikan **Email** = Enabled
2. Di provider Email, **matikan** opsi "Confirm email" kalau aktif (biar OTP langsung memverifikasi tanpa email konfirmasi kedua)

### Ubah template email jadi kode OTP (penting!)

Secara default Supabase mengirim *magic link*. Supaya user menerima **kode angka**:

1. Dashboard → **Authentication** → **Emails** (atau "Email Templates")
2. Pilih template **Magic Link**
3. Ganti isi body-nya supaya menampilkan kode, contoh:
   ```html
   <h2>Kode masuk KIRA kamu</h2>
   <p>Masukkan kode ini di aplikasi:</p>
   <h1>{{ .Token }}</h1>
   <p>Kode berlaku 1 jam. Abaikan email ini jika kamu tidak meminta kode.</p>
   ```
   Kuncinya: pakai `{{ .Token }}` (kode 6 digit) — bukan `{{ .ConfirmationURL }}`.
4. **Save**

### Catatan rate limit

Email bawaan Supabase dibatasi (±2-4 email/jam) — cukup untuk testing.
Untuk dipakai satu kelas beneran, pasang SMTP sendiri (gratis via [Resend](https://resend.com)/Gmail):
**Project Settings** → **Auth** → **SMTP Settings** → isi kredensial SMTP → rate limit naik sesuai provider-mu.

<details>
<summary>(Opsional) Tetap mau tambah Login Google nanti?</summary>

Aplikasi sudah kompatibel. Langkahnya: buat OAuth Client di Google Cloud Console
(redirect URI: `https://zyqgmqqbknvsmbdjpspx.supabase.co/auth/v1/callback`), enable provider
Google di Supabase, lalu tambah tombolnya kembali di `src/app/login/page.tsx` dengan
`supabase.auth.signInWithOAuth({ provider: "google" })` + set Redirect URLs di
Authentication → URL Configuration.
</details>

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
