-- ============================================================
-- KIRA — Schema Supabase
-- AMAN DIJALANKAN ULANG (idempotent): jalankan seluruh file ini
-- di SQL Editor meskipun run sebelumnya error di tengah jalan.
--
-- Urutan: 1) semua tabel  2) RLS + policies  3) realtime
-- ============================================================

-- ============ 1. TABEL ============

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'Pembelajar',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  face text not null check (face in ('front','back','right','left','top','bottom')),
  stars int not null default 0 check (stars between 0 and 3),
  solved boolean not null default false,
  solve_seconds int,
  updated_at timestamptz not null default now(),
  primary key (user_id, face)
);

create table if not exists public.user_stats (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  streak int not null default 0,
  playground_runs int not null default 0,
  total_solves int not null default 0,
  battles_played int not null default 0,
  battles_won int not null default 0,
  funfacts_read text[] not null default '{}',
  daily_done int not null default 0,
  badges text[] not null default '{}',
  final_done boolean not null default false,
  final_stars int,
  final_seconds int,
  updated_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  teacher_name text not null,
  school text,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  assigned_level int check (assigned_level between 1 and 6),
  timer_minutes int,
  timer_started_at timestamptz,
  closed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.class_members (
  class_id uuid not null references public.classes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);

create table if not exists public.battles (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  level int not null check (level between 1 and 6),
  creator_id uuid not null references public.profiles (id) on delete cascade,
  creator_name text,
  opponent_id uuid references public.profiles (id) on delete set null,
  opponent_name text,
  status text not null default 'waiting' check (status in ('waiting','active','done')),
  creator_score numeric,
  opponent_score numeric,
  created_at timestamptz not null default now()
);

create index if not exists battles_code_idx on public.battles (code) where status = 'waiting';

create table if not exists public.daily_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  user_name text,
  challenge_date date not null,
  seconds int not null,
  code text,
  created_at timestamptz not null default now(),
  unique (user_id, challenge_date)
);

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  cert_no text not null unique,
  name text not null,
  stars int not null,
  mode text not null,
  issued_at timestamptz not null default now(),
  unique (user_id)
);

-- ============ 2. RLS + POLICIES ============
-- (drop dulu supaya aman dijalankan ulang)

-- ---------- profiles ----------
alter table public.profiles enable row level security;

drop policy if exists "profiles: baca semua (untuk leaderboard/kelas)" on public.profiles;
drop policy if exists "profiles: insert milik sendiri" on public.profiles;
drop policy if exists "profiles: update milik sendiri" on public.profiles;

create policy "profiles: baca semua (untuk leaderboard/kelas)"
  on public.profiles for select to authenticated using (true);
create policy "profiles: insert milik sendiri"
  on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "profiles: update milik sendiri"
  on public.profiles for update to authenticated using (auth.uid() = id);

-- ---------- progress ----------
alter table public.progress enable row level security;

drop policy if exists "progress: kelola milik sendiri" on public.progress;
drop policy if exists "progress: guru lihat siswa kelasnya" on public.progress;

create policy "progress: kelola milik sendiri"
  on public.progress for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "progress: guru lihat siswa kelasnya"
  on public.progress for select to authenticated
  using (
    exists (
      select 1 from public.class_members cm
      join public.classes c on c.id = cm.class_id
      where cm.user_id = progress.user_id and c.owner_id = auth.uid()
    )
  );

-- ---------- user_stats ----------
alter table public.user_stats enable row level security;

drop policy if exists "user_stats: kelola milik sendiri" on public.user_stats;

create policy "user_stats: kelola milik sendiri"
  on public.user_stats for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- classes ----------
alter table public.classes enable row level security;

drop policy if exists "classes: baca semua" on public.classes;
drop policy if exists "classes: buat kelas sendiri" on public.classes;
drop policy if exists "classes: owner update" on public.classes;
drop policy if exists "classes: owner hapus" on public.classes;

create policy "classes: baca semua"
  on public.classes for select to authenticated using (true);
create policy "classes: buat kelas sendiri"
  on public.classes for insert to authenticated with check (auth.uid() = owner_id);
create policy "classes: owner update"
  on public.classes for update to authenticated using (auth.uid() = owner_id);
create policy "classes: owner hapus"
  on public.classes for delete to authenticated using (auth.uid() = owner_id);

-- ---------- class_members ----------
alter table public.class_members enable row level security;

drop policy if exists "class_members: siswa kelola keanggotaan sendiri" on public.class_members;
drop policy if exists "class_members: owner kelas lihat anggota" on public.class_members;

create policy "class_members: siswa kelola keanggotaan sendiri"
  on public.class_members for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "class_members: owner kelas lihat anggota"
  on public.class_members for select to authenticated
  using (
    exists (select 1 from public.classes c where c.id = class_id and c.owner_id = auth.uid())
  );

-- ---------- battles ----------
alter table public.battles enable row level security;

drop policy if exists "battles: baca semua (cari kode)" on public.battles;
drop policy if exists "battles: buat sendiri" on public.battles;
drop policy if exists "battles: peserta update" on public.battles;

create policy "battles: baca semua (cari kode)"
  on public.battles for select to authenticated using (true);
create policy "battles: buat sendiri"
  on public.battles for insert to authenticated with check (auth.uid() = creator_id);
create policy "battles: peserta update"
  on public.battles for update to authenticated
  using (auth.uid() = creator_id or auth.uid() = opponent_id or (opponent_id is null and status = 'waiting'));

-- ---------- daily_submissions ----------
alter table public.daily_submissions enable row level security;

drop policy if exists "daily: baca semua (leaderboard)" on public.daily_submissions;
drop policy if exists "daily: submit milik sendiri" on public.daily_submissions;
drop policy if exists "daily: update milik sendiri" on public.daily_submissions;

create policy "daily: baca semua (leaderboard)"
  on public.daily_submissions for select to authenticated using (true);
create policy "daily: submit milik sendiri"
  on public.daily_submissions for insert to authenticated with check (auth.uid() = user_id);
create policy "daily: update milik sendiri"
  on public.daily_submissions for update to authenticated using (auth.uid() = user_id);

-- ---------- certificates ----------
alter table public.certificates enable row level security;

drop policy if exists "certificates: verifikasi publik" on public.certificates;
drop policy if exists "certificates: terbit milik sendiri" on public.certificates;

-- anon boleh baca — halaman verifikasi QR publik
create policy "certificates: verifikasi publik"
  on public.certificates for select to anon, authenticated using (true);
create policy "certificates: terbit milik sendiri"
  on public.certificates for insert to authenticated with check (auth.uid() = user_id);

-- ============ 3. REALTIME ============
-- Battle memakai channel broadcast (tidak butuh publication).
-- Publication untuk classroom live monitor — dibungkus supaya
-- tidak error kalau tabel sudah pernah ditambahkan.
do $$
begin
  begin
    alter publication supabase_realtime add table public.progress;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.class_members;
  exception when duplicate_object then null;
  end;
end $$;
