# KIRA — Kode Interaktif Rubik's App 🧩🐍

> **Solve the Cube, Learn the Code.** Scan Rubik's Cube fisik bertuliskan kode Python → solve 3D step-by-step → playground → fun fact → quiz → Final Challenge → Sertifikat resmi ber-QR.

Progressive Web App (static export) — Next.js 16 + Tailwind v4 + Three.js + Pyodide + cubejs (Kociemba) + Supabase (Auth Google, Postgres, Realtime).

## 🚀 Cara Run Dev

```bash
cd kira
npm install          # sekali saja
npm run dev          # buka http://localhost:3000 (Chrome, mode HP via DevTools)
```

Build produksi (static export ke `/out`):

```bash
npm run build
```

> **Setup Supabase dulu!** Ikuti tutorial lengkap di [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md) — jalankan SQL schema + aktifkan Google OAuth (±15 menit). Tanpa itu, app tetap jalan sebagai mode tamu (localStorage).

## 🗺️ Alur Lengkap (sesuai KIRA_Flow_Detail.md)

```
Splash → Onboarding → Login (Google / tamu) → Home
  ↓
Scan Rubik (6 sisi) → Verify → per level: SOLVE → PLAYGROUND → FUN FACT → QUIZ → ⭐
  ↓  (6 level: Print → If/Else → For → While → List → Function)
Final Challenge (full solve + Quiz Marathon 18 soal/10 menit) → 🎓 Sertifikat KIRA
  +
Join Kelas (kode/QR) · Mode Guru (dashboard, assign, timer, CSV) · Battle 1v1 realtime
Daily Challenge (rotasi harian + leaderboard) · 10 Badge · Notifikasi in-app
```

## 📄 Route

| Route | Fungsi |
|---|---|
| `/` `/onboarding` `/login` `/auth/callback` | Splash, intro, Google OAuth (PKCE client-side) |
| `/home` | Lanjut Belajar, Daily Challenge, Battle/Badge, Join Kelas, Mode Guru, Peta Belajar, bell notifikasi |
| `/scan` `/verify` | Kamera + grid 3×3, koreksi manual, demo acak, cube net validasi |
| `/solve` | 3D cube + langkah Kociemba + timer (badge Speed Demon) |
| `/learn/[face]` `/playground` `/funfact/[face]` `/quiz/[level]` | 4 tahap belajar per level |
| `/final` | Final Challenge: full solve + marathon 18 soal / 10 menit |
| `/certificate` `/verify-cert` | Sertifikat ber-nomor + QR; verifikasi publik |
| `/join-class` `/teacher` | Kelas: join via kode/QR; dashboard guru (ranking, analytics, assign, timer, CSV) |
| `/battle` | 1v1 realtime (Supabase channel): race putaran + quiz, skor waktu×0.4 + quiz×0.6 |
| `/daily` `/achievements` `/profile` | Tantangan harian + leaderboard, 10 badge, profil & statistik |

## 🏅 Badge

First Solve 🎯 · Speed Demon ⚡ · Perfect Score 💯 · Full Stack 🌟 · Streak Master 🔥 · Code Ninja 🥷 · Social Solver ⚔️ · Explorer 🧭 · Challenger 🏆 · Daily Grinder 📅 — dicek otomatis oleh pengawas badge global (`AppProviders`), unlock memunculkan notifikasi banner.

## 🎨 Design System

Palet dari logo tim: **Ungu `#800080`** (aksi), **Teal `#008080`** (progres), **Navy `#274482`**, Olive `#555548`. Font: Baloo 2 / Nunito / JetBrains Mono. Token di `src/app/globals.css`. Referensi desain: Figma file *perweban* → page **KIRA — UI (Claude)** (18 layar).

## ☁️ Deploy GitHub Pages

```bash
git init && git add . && git commit -m "KIRA"
git branch -M main
git remote add origin https://github.com/dandynugraha/kiracube.git
git push -u origin main
```

GitHub → Settings → Pages → Source: **GitHub Actions**. Workflow `.github/workflows/deploy.yml` otomatis build (basePath = `/kiracube`) tiap push. Live: `https://dandynugraha.github.io/kiracube/`

## 🧠 Catatan Teknis

- **Progress = 1 data**: localStorage (zustand persist) selalu aktif; saat login di-merge dua arah dengan Supabase (ambil nilai tertinggi) — solo ↔ kelas nyambung.
- **Guest mode**: scan/solve/playground/quiz jalan penuh; kelas, battle, leaderboard & sertifikat butuh login.
- **Battle realtime**: Supabase channel broadcast per kode battle (join/start/progress/finish) + baris `battles` untuk skor.
- **QR**: kelas → link `join-class/?code=XXXX` (bisa discan kamera HP biasa); sertifikat → link `verify-cert/?no=KIRA-...` (cek keaslian, anon read).
- **Solver**: cubejs `initSolver()` ±2-4 detik (lazy). **Python**: Pyodide di Web Worker, timeout 8 detik.
- **Static export**: semua dynamic route pakai `generateStaticParams`; tidak ada API route.

## 📦 Yang Perlu Diisi User

- `public/templates/*.png` — 54 foto tile (untuk auto template-matching scan; sekarang koreksi manual)
- Link video YouTube per konsep (placeholder di Learn & Fun Fact)
