"use client";

// Mode Guru — buat kelas, dashboard, detail (ranking, analytics, assign, timer,
// export CSV, QR join, tutup kelas). Siapa pun bisa jadi guru.
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { FACES, LEVEL_ORDER, type FaceKey } from "@/lib/constants";
import {
  createClass,
  myOwnedClasses,
  classMemberProgress,
  assignLevel,
  setClassTimer,
  closeClass,
  type MemberProgress,
} from "@/lib/db";
import { useUserStore, type KiraClass } from "@/store/useUserStore";
import { BASE_PATH } from "@/lib/assets";
import AppBar from "@/components/ui/AppBar";

function fmtAvg(n: number): string {
  return (Math.round(n * 10) / 10).toFixed(1);
}

export default function TeacherPage() {
  const router = useRouter();
  const user = useUserStore((s) => s.user);
  const notify = useUserStore((s) => s.notify);
  const [classes, setClasses] = useState<KiraClass[]>([]);
  const [detail, setDetail] = useState<KiraClass | null>(null);
  const [members, setMembers] = useState<MemberProgress[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", teacher: "", school: "" });
  const [creating, setCreating] = useState(false);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!user) return;
    const cls = await myOwnedClasses(user.id);
    setClasses(cls);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void Promise.resolve().then(reload); // async boundary — hindari setState sinkron di effect
  }, [reload]);

  // muat detail + QR saat kelas dipilih
  useEffect(() => {
    if (!detail) return;
    classMemberProgress(detail.id).then(setMembers).catch(() => setMembers([]));
    const joinUrl = `${window.location.origin}${BASE_PATH}/join-class/?code=${detail.code}`;
    QRCode.toDataURL(joinUrl, { width: 260, margin: 1, color: { dark: "#2B2733" } }).then(
      setQrUrl
    );
  }, [detail]);

  const submitCreate = async () => {
    if (!user || !form.name || !form.teacher) return;
    setCreating(true);
    const cls = await createClass(user.id, form.name, form.teacher, form.school);
    setCreating(false);
    setShowCreate(false);
    setForm({ name: "", teacher: "", school: "" });
    notify(`🎉 Kelas ${cls.name} dibuat! Kode: ${cls.code}`);
    await reload();
    setDetail(cls);
  };

  const exportCSV = () => {
    if (!detail) return;
    const header = ["Nama", "Total Bintang", "Level", ...LEVEL_ORDER.map((f) => FACES[f].label)];
    const rows = members.map((m) => [
      m.name,
      m.stars,
      m.allDone ? "Selesai" : `Level ${m.level}`,
      ...LEVEL_ORDER.map((f) => m.starsPerFace[f] ?? 0),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `kira-${detail.name.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
  };

  // analytics per konsep
  const analytics = (() => {
    if (!members.length) return null;
    const avg: { face: FaceKey; avg: number }[] = LEVEL_ORDER.map((face) => ({
      face,
      avg: members.reduce((s, m) => s + (m.starsPerFace[face] ?? 0), 0) / members.length,
    }));
    const attempted = avg.filter((a) => a.avg > 0);
    const hardest = [...(attempted.length ? attempted : avg)].sort((a, b) => a.avg - b.avg)[0];
    const easiest = [...avg].sort((a, b) => b.avg - a.avg)[0];
    const overall = avg.reduce((s, a) => s + a.avg, 0) / 6;
    return { hardest, easiest, overall };
  })();

  if (!user) {
    return (
      <main className="flex flex-1 flex-col bg-ground">
        <AppBar title="👨‍🏫 Mode Guru" onBack={() => router.push("/home")} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <p className="text-5xl">🔐</p>
          <p className="text-sm font-semibold text-muted">
            Login dulu untuk membuat kelas dan memonitor siswa.
          </p>
          <Link href="/login" className="kira-btn kira-btn-ungu">
            Login dengan Google →
          </Link>
        </div>
      </main>
    );
  }

  // ---------- DETAIL KELAS ----------
  if (detail) {
    const doneCount = members.filter((m) => m.allDone).length;
    const startedCount = members.filter((m) => m.started && !m.allDone).length;
    const notStarted = members.length - doneCount - startedCount;
    return (
      <main className="flex flex-1 flex-col bg-ground pb-6">
        <AppBar
          title={`📚 ${detail.name}`}
          pill={`kode ${detail.code}`}
          onBack={() => setDetail(null)}
        />
        <div className="flex flex-col gap-2.5 px-4">
          <div className="flex gap-2">
            <span className="kira-pill bg-success-soft text-[#135F38]">✅ {doneCount} selesai</span>
            <span className="kira-pill bg-teal-soft text-teal-deep">🔄 {startedCount} proses</span>
            <span className="kira-pill bg-warn-soft text-[#8A5C00]">❌ {notStarted} belum</span>
          </div>

          {/* QR join */}
          <div className="kira-card flex items-center gap-3 p-3.5">
            {qrUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrUrl} alt={`QR join kelas kode ${detail.code}`} className="h-24 w-24 rounded-lg" />
            )}
            <div className="flex flex-col gap-1.5">
              <p className="text-[11px] font-semibold text-muted">
                Siswa scan QR ini (atau ketik kode <b className="text-ungu">{detail.code}</b>) untuk join.
              </p>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(
                    `Join kelas ${detail.name} di KIRA! Kode: ${detail.code} — ${window.location.origin}${BASE_PATH}/join-class/?code=${detail.code}`
                  );
                  notify("📋 Link join tersalin!");
                }}
                className="kira-pill w-fit bg-ungu-soft text-ungu"
              >
                📋 Copy link join
              </button>
            </div>
          </div>

          {/* Ranking */}
          <div className="kira-card flex flex-col gap-2 p-4">
            <span className="font-[family-name:var(--font-display)] text-xs font-extrabold tracking-wide text-teal-deep">
              🏆 RANKING KELAS ({members.length} siswa)
            </span>
            {members.length === 0 && (
              <p className="text-xs text-muted">Belum ada siswa — bagikan kode kelasnya!</p>
            )}
            {members.map((m, i) => (
              <div key={m.userId} className="flex items-center gap-2">
                <span
                  className="grid h-6 w-6 flex-none place-items-center rounded-lg font-[family-name:var(--font-display)] text-xs font-extrabold"
                  style={{
                    background: i === 0 ? "#FDEED2" : "#F3EDF4",
                    color: i === 0 ? "#A86E00" : "#7A7284",
                  }}
                >
                  {i + 1}
                </span>
                <span className="flex-1 truncate text-xs font-bold text-ink">{m.name}</span>
                <span className="font-[family-name:var(--font-display)] text-[11px] font-bold text-warn">
                  ⭐ {m.stars}/18
                </span>
                <span className="text-[10px] font-semibold text-muted">
                  {m.allDone ? "✅ selesai" : m.started ? `L${m.level}` : "belum mulai"}
                </span>
              </div>
            ))}
          </div>

          {/* Analytics */}
          {analytics && (
            <div className="kira-card flex flex-col gap-1.5 p-4">
              <span className="font-[family-name:var(--font-display)] text-xs font-extrabold tracking-wide text-teal-deep">
                📊 ANALYTICS
              </span>
              <p className="text-xs font-semibold text-ink">
                • Paling susah: <b>{FACES[analytics.hardest.face].label}</b> (rata-rata ⭐
                {fmtAvg(analytics.hardest.avg)})
              </p>
              <p className="text-xs font-semibold text-ink">
                • Paling gampang: <b>{FACES[analytics.easiest.face].label}</b> (rata-rata ⭐
                {fmtAvg(analytics.easiest.avg)})
              </p>
              <p className="text-xs font-semibold text-ink">
                • Rata-rata kelas: ⭐{fmtAvg(analytics.overall)}/3 per konsep
              </p>
            </div>
          )}

          {/* Assign level */}
          <div className="kira-card flex flex-col gap-2 p-4">
            <span className="font-[family-name:var(--font-display)] text-xs font-extrabold tracking-wide text-teal-deep">
              📋 ASSIGN LEVEL
            </span>
            <div className="flex gap-1.5">
              {LEVEL_ORDER.map((f, i) => (
                <button
                  key={f}
                  onClick={async () => {
                    const lv = detail.assignedLevel === i + 1 ? null : i + 1;
                    await assignLevel(detail.id, lv);
                    setDetail({ ...detail, assignedLevel: lv });
                    notify(lv ? `📢 Level ${lv} di-assign ke semua siswa` : "Assignment dihapus");
                  }}
                  className={`grid h-10 flex-1 place-items-center rounded-xl font-[family-name:var(--font-display)] text-sm font-extrabold ${
                    detail.assignedLevel === i + 1
                      ? "bg-ungu text-white shadow-lg"
                      : "bg-[#F3EDF4] text-muted"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            {detail.assignedLevel && (
              <p className="text-[10.5px] font-semibold text-muted">
                Aktif: Level {detail.assignedLevel} —{" "}
                {FACES[LEVEL_ORDER[detail.assignedLevel - 1]].label} (tap lagi untuk batal)
              </p>
            )}
          </div>

          {/* Timer */}
          <div className="kira-card flex flex-col gap-2 p-4">
            <span className="font-[family-name:var(--font-display)] text-xs font-extrabold tracking-wide text-teal-deep">
              ⏱ SET TIMER PENGERJAAN
            </span>
            <div className="flex gap-2">
              {[15, 30, 60].map((m) => (
                <button
                  key={m}
                  onClick={async () => {
                    const val = detail.timerMinutes === m ? null : m;
                    await setClassTimer(detail.id, val);
                    setDetail({
                      ...detail,
                      timerMinutes: val,
                      timerStartedAt: val ? new Date().toISOString() : null,
                    });
                    notify(val ? `⏱ Timer ${val} menit dimulai!` : "Timer dihentikan");
                  }}
                  className={`kira-btn flex-1 py-2 text-xs ${
                    detail.timerMinutes === m ? "kira-btn-teal" : "kira-btn-ghost"
                  }`}
                >
                  {m} menit
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={exportCSV} className="kira-btn kira-btn-ghost flex-1 text-[13px]">
              📥 Export CSV
            </button>
            <button
              onClick={async () => {
                if (confirm(`Tutup kelas ${detail.name}? Siswa tidak bisa join lagi.`)) {
                  await closeClass(detail.id);
                  setDetail(null);
                  reload();
                }
              }}
              className="kira-btn flex-1 bg-[#FCE9EA] text-[13px] text-[#B03540]"
            >
              🗑 Tutup Kelas
            </button>
          </div>
        </div>
      </main>
    );
  }

  // ---------- DASHBOARD ----------
  return (
    <main className="flex flex-1 flex-col bg-ground pb-6">
      <AppBar title="👨‍🏫 Dashboard Guru" onBack={() => router.push("/home")} />
      <div className="flex flex-col gap-2.5 px-4">
        {loading && <p className="text-center text-xs text-muted">Memuat kelas…</p>}
        {!loading && classes.length === 0 && !showCreate && (
          <div className="kira-card flex flex-col items-center gap-2 p-6 text-center">
            <p className="text-3xl">📚</p>
            <p className="text-sm font-semibold text-muted">
              Belum ada kelas. Buat kelas pertamamu dan bagikan kodenya ke siswa!
            </p>
          </div>
        )}
        {classes.map((c) => (
          <button key={c.id} onClick={() => setDetail(c)} className="kira-card flex flex-col gap-1 p-4 text-left">
            <div className="flex items-center gap-2">
              <span className="flex-1 font-[family-name:var(--font-display)] text-[15px] font-bold text-ink">
                📚 {c.name}
              </span>
              <span className="kira-pill bg-ungu-soft text-ungu">kode {c.code}</span>
            </div>
            <span className="text-xs text-muted">
              👨‍🏫 {c.teacherName}
              {c.school && ` · 🏫 ${c.school}`}
            </span>
            <span className="text-[11px] font-bold text-teal-deep">📊 Tap untuk lihat detail →</span>
          </button>
        ))}

        {showCreate ? (
          <div className="kira-card flex flex-col gap-2.5 p-4">
            <span className="font-[family-name:var(--font-display)] text-sm font-bold text-ink">
              ＋ Buat Kelas Baru
            </span>
            {(
              [
                ["name", "Nama kelas (mis. Python Kelas 7A)"],
                ["teacher", "Nama guru (mis. Pak Wisnu)"],
                ["school", "Sekolah (opsional)"],
              ] as const
            ).map(([key, ph]) => (
              <input
                key={key}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                placeholder={ph}
                className="rounded-xl border-[1.5px] border-line bg-surface px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-ungu"
              />
            ))}
            <div className="flex gap-2">
              <button onClick={() => setShowCreate(false)} className="kira-btn kira-btn-ghost flex-1 py-2.5 text-xs">
                Batal
              </button>
              <button
                onClick={submitCreate}
                disabled={creating || !form.name || !form.teacher}
                className="kira-btn kira-btn-teal flex-[2] py-2.5 text-xs"
              >
                {creating ? "Membuat…" : "Buat Kelas ✓"}
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setShowCreate(true)} className="kira-btn kira-btn-ungu w-full">
            ＋ Buat Kelas Baru
          </button>
        )}
      </div>
    </main>
  );
}
