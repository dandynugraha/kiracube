"use client";

// Semua akses Supabase (profiles, progress, stats, kelas, battle, daily, sertifikat).
// Prinsip: progress = 1 data — localStorage selalu jadi sumber saat offline,
// merge dengan remote (ambil yang lebih tinggi) saat login.
import { getSupabase } from "./supabase";
import { LEVEL_ORDER, type FaceKey } from "./constants";
import { useGameStore } from "@/store/useGameStore";
import { useUserStore, type KiraClass, type KiraUser } from "@/store/useUserStore";

// ---------- AUTH (email OTP — tanpa redirect, cocok untuk GitHub Pages) ----------

/** Kirim kode 6 digit ke email. Akun dibuat otomatis bila belum ada. */
export async function sendEmailOtp(email: string): Promise<void> {
  const sb = getSupabase();
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (error) throw error;
}

/** Verifikasi kode 6 digit → sesi aktif (onAuthStateChange menangani sisanya). */
export async function verifyEmailOtp(email: string, token: string): Promise<void> {
  const sb = getSupabase();
  const { error } = await sb.auth.verifyOtp({ email, token, type: "email" });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  await getSupabase().auth.signOut();
  useUserStore.getState().setUser(null);
  useUserStore.getState().setClasses([]);
}

/** Dipanggil sekali dari AuthProvider: pantau sesi, sync saat login. */
export function initAuth(): () => void {
  const sb = getSupabase();
  const applySession = async (userId: string | null, meta: Record<string, unknown> | null, email: string | null) => {
    const store = useUserStore.getState();
    if (!userId) {
      store.setUser(null);
      store.setAuthReady(true);
      return;
    }
    const name =
      (meta?.full_name as string) ||
      (meta?.name as string) ||
      useGameStore.getState().name || // nama panggilan yang diisi di halaman login
      email?.split("@")[0] ||
      "Pembelajar";
    const avatarUrl = (meta?.avatar_url as string) || (meta?.picture as string) || null;
    const user: KiraUser = { id: userId, email, name, avatarUrl };
    store.setUser(user);
    store.setAuthReady(true);
    if (!useGameStore.getState().name) useGameStore.getState().setName(name);
    try {
      await sb.from("profiles").upsert({ id: userId, name, avatar_url: avatarUrl });
      await syncProgress(userId);
      await loadMyClasses(userId);
    } catch {
      // offline / RLS belum siap — tetap jalan pakai localStorage
    }
  };

  sb.auth.getSession().then(({ data }) => {
    const s = data.session;
    applySession(s?.user?.id ?? null, s?.user?.user_metadata ?? null, s?.user?.email ?? null);
  });
  const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
    applySession(
      session?.user?.id ?? null,
      session?.user?.user_metadata ?? null,
      session?.user?.email ?? null
    );
  });
  return () => sub.subscription.unsubscribe();
}

// ---------- PROGRESS SYNC ----------

/** Merge dua arah: bintang/solved ambil yang lebih tinggi, lalu tulis balik. */
export async function syncProgress(userId: string): Promise<void> {
  const sb = getSupabase();
  const game = useGameStore.getState();

  const { data: remoteRows } = await sb
    .from("progress")
    .select("face, stars, solved, solve_seconds")
    .eq("user_id", userId);

  const remote = new Map(
    (remoteRows ?? []).map((r) => [r.face as FaceKey, r])
  );

  const upserts = [];
  for (const face of LEVEL_ORDER) {
    const localStars = game.stars[face] ?? 0;
    const localSolved = game.solvedFaces.includes(face);
    const localSec = game.solveSeconds[face];
    const r = remote.get(face);
    const mergedStars = Math.max(localStars, r?.stars ?? 0);
    const mergedSolved = localSolved || (r?.solved ?? false);
    const secs = [localSec, r?.solve_seconds].filter(
      (x): x is number => typeof x === "number"
    );
    const mergedSec = secs.length ? Math.min(...secs) : null;

    if (mergedStars > localStars) game.setStars(face, mergedStars);
    if (mergedSolved && !localSolved) game.markSolved(face, mergedSec ?? undefined);

    if (
      mergedStars !== (r?.stars ?? 0) ||
      mergedSolved !== (r?.solved ?? false) ||
      mergedSec !== (r?.solve_seconds ?? null) ||
      !r
    ) {
      upserts.push({
        user_id: userId,
        face,
        stars: mergedStars,
        solved: mergedSolved,
        solve_seconds: mergedSec,
      });
    }
  }
  if (upserts.length) await sb.from("progress").upsert(upserts);
  await pushStats(userId);
}

/** Tulis 1 baris progress (dipanggil setelah quiz/solve). No-op kalau guest. */
export async function pushFaceProgress(face: FaceKey): Promise<void> {
  const user = useUserStore.getState().user;
  if (!user) return;
  const g = useGameStore.getState();
  try {
    await getSupabase()
      .from("progress")
      .upsert({
        user_id: user.id,
        face,
        stars: g.stars[face] ?? 0,
        solved: g.solvedFaces.includes(face),
        solve_seconds: g.solveSeconds[face] ?? null,
      });
    await pushStats(user.id);
  } catch {
    /* offline ok */
  }
}

export async function pushStats(userId?: string): Promise<void> {
  const uid = userId ?? useUserStore.getState().user?.id;
  if (!uid) return;
  const g = useGameStore.getState();
  try {
    await getSupabase().from("user_stats").upsert({
      user_id: uid,
      streak: g.streak,
      playground_runs: g.playgroundRuns,
      total_solves: g.totalSolves,
      battles_played: g.battlesPlayed,
      battles_won: g.battlesWon,
      funfacts_read: g.funfactsRead,
      daily_done: g.dailyDates.length,
      badges: g.badges,
      final_done: g.final.done,
      final_stars: g.final.stars,
      final_seconds: g.final.seconds,
      updated_at: new Date().toISOString(),
    });
  } catch {
    /* offline ok */
  }
}

// ---------- KELAS ----------

function classFromRow(r: Record<string, unknown>): KiraClass {
  return {
    id: r.id as string,
    code: r.code as string,
    name: r.name as string,
    teacherName: r.teacher_name as string,
    school: (r.school as string) ?? null,
    assignedLevel: (r.assigned_level as number) ?? null,
    timerMinutes: (r.timer_minutes as number) ?? null,
    timerStartedAt: (r.timer_started_at as string) ?? null,
  };
}

export async function loadMyClasses(userId: string): Promise<KiraClass[]> {
  const sb = getSupabase();
  const { data } = await sb
    .from("class_members")
    .select("classes(id, code, name, teacher_name, school, assigned_level, timer_minutes, timer_started_at, closed)")
    .eq("user_id", userId);
  const classes = (data ?? [])
    .map((row) => row.classes as unknown as Record<string, unknown>)
    .filter((c) => c && !c.closed)
    .map(classFromRow);
  useUserStore.getState().setClasses(classes);
  return classes;
}

export async function findClassByCode(code: string): Promise<KiraClass | null> {
  const { data } = await getSupabase()
    .from("classes")
    .select("id, code, name, teacher_name, school, assigned_level, timer_minutes, timer_started_at")
    .eq("code", code)
    .eq("closed", false)
    .maybeSingle();
  return data ? classFromRow(data) : null;
}

export async function countClassMembers(classId: string): Promise<number> {
  const { count } = await getSupabase()
    .from("class_members")
    .select("user_id", { count: "exact", head: true })
    .eq("class_id", classId);
  return count ?? 0;
}

export async function joinClass(classId: string, userId: string): Promise<void> {
  await getSupabase().from("class_members").upsert({ class_id: classId, user_id: userId });
  await loadMyClasses(userId);
}

export async function leaveClass(classId: string, userId: string): Promise<void> {
  await getSupabase()
    .from("class_members")
    .delete()
    .eq("class_id", classId)
    .eq("user_id", userId);
  await loadMyClasses(userId);
}

export async function createClass(
  ownerId: string,
  name: string,
  teacherName: string,
  school: string
): Promise<KiraClass> {
  const code = String(Math.floor(1000 + Math.random() * 9000));
  const { data, error } = await getSupabase()
    .from("classes")
    .insert({ code, name, teacher_name: teacherName, school: school || null, owner_id: ownerId })
    .select()
    .single();
  if (error) throw error;
  return classFromRow(data);
}

export async function myOwnedClasses(ownerId: string): Promise<KiraClass[]> {
  const { data } = await getSupabase()
    .from("classes")
    .select("id, code, name, teacher_name, school, assigned_level, timer_minutes, timer_started_at")
    .eq("owner_id", ownerId)
    .eq("closed", false)
    .order("created_at", { ascending: false });
  return (data ?? []).map(classFromRow);
}

export interface MemberProgress {
  userId: string;
  name: string;
  avatarUrl: string | null;
  stars: number;
  starsPerFace: Partial<Record<FaceKey, number>>;
  level: number;
  allDone: boolean;
  started: boolean;
}

export async function classMemberProgress(classId: string): Promise<MemberProgress[]> {
  const sb = getSupabase();
  const { data: members } = await sb
    .from("class_members")
    .select("user_id, profiles(name, avatar_url)")
    .eq("class_id", classId);
  if (!members?.length) return [];
  const ids = members.map((m) => m.user_id);
  const { data: prog } = await sb
    .from("progress")
    .select("user_id, face, stars")
    .in("user_id", ids);
  const byUser = new Map<string, Partial<Record<FaceKey, number>>>();
  for (const p of prog ?? []) {
    const m = byUser.get(p.user_id) ?? {};
    m[p.face as FaceKey] = p.stars;
    byUser.set(p.user_id, m);
  }
  return members
    .map((m) => {
      const profile = m.profiles as unknown as { name: string; avatar_url: string | null } | null;
      const spf = byUser.get(m.user_id) ?? {};
      const total = LEVEL_ORDER.reduce((s, f) => s + (spf[f] ?? 0), 0);
      let level = 1;
      for (let i = 0; i < LEVEL_ORDER.length; i++) {
        if ((spf[LEVEL_ORDER[i]] ?? 0) >= 1) level = i + 2;
        else break;
      }
      return {
        userId: m.user_id,
        name: profile?.name ?? "Siswa",
        avatarUrl: profile?.avatar_url ?? null,
        stars: total,
        starsPerFace: spf,
        level: Math.min(level, 6),
        allDone: LEVEL_ORDER.every((f) => (spf[f] ?? 0) >= 1),
        started: total > 0,
      };
    })
    .sort((a, b) => b.stars - a.stars);
}

export async function assignLevel(classId: string, level: number | null): Promise<void> {
  await getSupabase().from("classes").update({ assigned_level: level }).eq("id", classId);
}

export async function setClassTimer(classId: string, minutes: number | null): Promise<void> {
  await getSupabase()
    .from("classes")
    .update({
      timer_minutes: minutes,
      timer_started_at: minutes ? new Date().toISOString() : null,
    })
    .eq("id", classId);
}

export async function closeClass(classId: string): Promise<void> {
  await getSupabase().from("classes").update({ closed: true }).eq("id", classId);
}

// ---------- BATTLE ----------

export interface BattleRow {
  id: string;
  code: string;
  level: number;
  creatorId: string;
  creatorName: string;
  opponentId: string | null;
  opponentName: string | null;
  status: string;
}

function battleFromRow(r: Record<string, unknown>): BattleRow {
  return {
    id: r.id as string,
    code: r.code as string,
    level: r.level as number,
    creatorId: r.creator_id as string,
    creatorName: (r.creator_name as string) ?? "Pemain",
    opponentId: (r.opponent_id as string) ?? null,
    opponentName: (r.opponent_name as string) ?? null,
    status: r.status as string,
  };
}

export async function createBattle(userId: string, userName: string, level: number): Promise<BattleRow> {
  const code = String(Math.floor(1000 + Math.random() * 9000));
  const { data, error } = await getSupabase()
    .from("battles")
    .insert({ code, level, creator_id: userId, creator_name: userName, status: "waiting" })
    .select()
    .single();
  if (error) throw error;
  return battleFromRow(data);
}

export async function joinBattle(code: string, userId: string, userName: string): Promise<BattleRow | null> {
  const sb = getSupabase();
  const { data } = await sb
    .from("battles")
    .select()
    .eq("code", code)
    .eq("status", "waiting")
    .maybeSingle();
  if (!data) return null;
  if (data.creator_id === userId) return battleFromRow(data); // creator re-open
  const { data: updated, error } = await sb
    .from("battles")
    .update({ opponent_id: userId, opponent_name: userName, status: "active" })
    .eq("id", data.id)
    .select()
    .single();
  if (error) throw error;
  return battleFromRow(updated);
}

export async function finishBattle(
  battleId: string,
  isCreator: boolean,
  score: number
): Promise<void> {
  const field = isCreator ? "creator_score" : "opponent_score";
  await getSupabase().from("battles").update({ [field]: score }).eq("id", battleId);
}

// ---------- DAILY ----------

export async function submitDaily(date: string, seconds: number, code: string): Promise<void> {
  const user = useUserStore.getState().user;
  if (!user) return;
  try {
    await getSupabase()
      .from("daily_submissions")
      .upsert(
        { user_id: user.id, user_name: user.name, challenge_date: date, seconds, code },
        { onConflict: "user_id,challenge_date" }
      );
  } catch {
    /* offline ok */
  }
}

export interface DailyEntry {
  name: string;
  seconds: number;
  userId: string;
}

export async function dailyLeaderboard(date: string): Promise<DailyEntry[]> {
  const { data } = await getSupabase()
    .from("daily_submissions")
    .select("user_id, user_name, seconds")
    .eq("challenge_date", date)
    .order("seconds", { ascending: true })
    .limit(10);
  return (data ?? []).map((r) => ({
    userId: r.user_id,
    name: r.user_name ?? "Pemain",
    seconds: r.seconds,
  }));
}

// ---------- SERTIFIKAT ----------

export interface CertRow {
  certNo: string;
  name: string;
  stars: number;
  mode: string;
  issuedAt: string;
}

export async function issueCertificate(
  userId: string,
  name: string,
  stars: number,
  mode: string
): Promise<CertRow> {
  const sb = getSupabase();
  // pakai yang sudah ada bila pernah terbit
  const { data: existing } = await sb
    .from("certificates")
    .select()
    .eq("user_id", userId)
    .maybeSingle();
  if (existing) {
    return {
      certNo: existing.cert_no,
      name: existing.name,
      stars: existing.stars,
      mode: existing.mode,
      issuedAt: existing.issued_at,
    };
  }
  const certNo = `KIRA-${new Date().getFullYear()}-${String(
    Math.floor(1000 + Math.random() * 9000)
  )}`;
  const { data, error } = await sb
    .from("certificates")
    .insert({ user_id: userId, cert_no: certNo, name, stars, mode })
    .select()
    .single();
  if (error) throw error;
  return {
    certNo: data.cert_no,
    name: data.name,
    stars: data.stars,
    mode: data.mode,
    issuedAt: data.issued_at,
  };
}

export async function verifyCertificate(certNo: string): Promise<CertRow | null> {
  const { data } = await getSupabase()
    .from("certificates")
    .select()
    .eq("cert_no", certNo)
    .maybeSingle();
  return data
    ? {
        certNo: data.cert_no,
        name: data.name,
        stars: data.stars,
        mode: data.mode,
        issuedAt: data.issued_at,
      }
    : null;
}
