"use client";

// Mode guru — buat kelas, dashboard, detail (ranking, analitik, assign,
// timer, export CSV, QR join, tutup kelas).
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
import Icon from "@/components/ui/Icon";

const fmtAvg = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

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
    void Promise.resolve().then(reload);
  }, [reload]);

  useEffect(() => {
    if (!detail) return;
    classMemberProgress(detail.id).then(setMembers).catch(() => setMembers([]));
    const joinUrl = `${window.location.origin}${BASE_PATH}/join-class/?code=${detail.code}`;
    QRCode.toDataURL(joinUrl, { width: 260, margin: 1, color: { dark: "#101014" } }).then(setQrUrl);
  }, [detail]);

  const submitCreate = async () => {
    if (!user || !form.name || !form.teacher) return;
    setCreating(true);
    const cls = await createClass(user.id, form.name, form.teacher, form.school);
    setCreating(false);
    setShowCreate(false);
    setForm({ name: "", teacher: "", school: "" });
    notify(`Kelas ${cls.name} dibuat. Kode: ${cls.code}`);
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
        <AppBar title="Mode guru" onBack={() => router.push("/home")} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-fillgray text-tertiary">
            <Icon name="lock" className="h-8 w-8" />
          </span>
          <p className="text-[14px] leading-relaxed text-secondary">
            Masuk dulu untuk membuat kelas dan memantau progres siswa.
          </p>
          <Link href="/login" className="btn btn-primary">
            Masuk dengan email
          </Link>
        </div>
      </main>
    );
  }

  // ---------- DETAIL ----------
  if (detail) {
    const doneCount = members.filter((m) => m.allDone).length;
    const startedCount = members.filter((m) => m.started && !m.allDone).length;
    const notStarted = members.length - doneCount - startedCount;
    return (
      <main className="flex flex-1 flex-col bg-ground pb-8">
        <AppBar
          title={detail.name}
          right={<span className="tag bg-accent-soft font-[family-name:var(--font-mono)] text-accent">{detail.code}</span>}
          onBack={() => setDetail(null)}
        />
        <div className="flex flex-col gap-3 px-4">
          <div className="flex gap-2">
            <span className="tag bg-green-soft text-green">{doneCount} selesai</span>
            <span className="tag bg-teal-soft text-teal">{startedCount} proses</span>
            <span className="tag bg-amber-soft text-amber">{notStarted} belum</span>
          </div>

          {/* QR join */}
          <div className="card flex items-center gap-4 p-4">
            {qrUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrUrl} alt={`QR kelas ${detail.code}`} className="h-24 w-24 rounded-lg" />
            )}
            <div className="flex flex-1 flex-col gap-2">
              <p className="text-[13px] leading-snug text-secondary">
                Siswa scan QR ini atau ketik kode{" "}
                <span className="font-[family-name:var(--font-mono)] font-semibold text-accent">
                  {detail.code}
                </span>
              </p>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(
                    `Gabung kelas ${detail.name} di KIRA. Kode: ${detail.code} — ${window.location.origin}${BASE_PATH}/join-class/?code=${detail.code}`
                  );
                  notify("Link join tersalin.");
                }}
                className="btn btn-secondary w-fit px-4 py-2 text-[13px]"
              >
                Salin link join
              </button>
            </div>
          </div>

          {/* Ranking */}
          <div className="card">
            <p className="px-4 pb-1 pt-3.5 text-[11px] font-semibold uppercase tracking-wide text-teal">
              Ranking kelas · {members.length} siswa
            </p>
            {members.length === 0 && (
              <p className="px-4 pb-4 pt-1 text-[13px] text-secondary">
                Belum ada siswa — bagikan kode kelasnya.
              </p>
            )}
            {members.map((m, i) => (
              <div key={m.userId} className="list-row">
                <span className={`w-6 text-[14px] font-bold ${i === 0 ? "text-amber" : "text-secondary"}`}>
                  {i + 1}
                </span>
                <span className="flex-1 truncate text-[14px] font-medium text-label">{m.name}</span>
                <span className="flex items-center gap-1 text-[13px] font-semibold text-amber">
                  <Icon name="star" filled className="h-3.5 w-3.5" />
                  {m.stars}/18
                </span>
                <span className="w-16 text-right text-[12px] text-secondary">
                  {m.allDone ? "selesai" : m.started ? `level ${m.level}` : "belum"}
                </span>
              </div>
            ))}
          </div>

          {/* Analitik */}
          {analytics && (
            <div className="card p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-teal">Analitik</p>
              <div className="mt-2 flex flex-col gap-1.5 text-[13.5px] text-label">
                <p>
                  Paling sulit: <b>{FACES[analytics.hardest.face].label}</b> (rata-rata{" "}
                  {fmtAvg(analytics.hardest.avg)} bintang)
                </p>
                <p>
                  Paling mudah: <b>{FACES[analytics.easiest.face].label}</b> (rata-rata{" "}
                  {fmtAvg(analytics.easiest.avg)} bintang)
                </p>
                <p>Rata-rata kelas: {fmtAvg(analytics.overall)} dari 3 per konsep</p>
              </div>
            </div>
          )}

          {/* Assign level */}
          <div className="card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-teal">
              Assign level
            </p>
            <div className="mt-2.5 flex gap-1.5">
              {LEVEL_ORDER.map((f, i) => (
                <button
                  key={f}
                  onClick={async () => {
                    const lv = detail.assignedLevel === i + 1 ? null : i + 1;
                    await assignLevel(detail.id, lv);
                    setDetail({ ...detail, assignedLevel: lv });
                    notify(lv ? `Level ${lv} di-assign ke semua siswa.` : "Assignment dihapus.");
                  }}
                  className={`grid h-10 flex-1 place-items-center rounded-xl text-[15px] font-bold ${
                    detail.assignedLevel === i + 1
                      ? "bg-accent text-white"
                      : "bg-fillgray text-secondary"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            {detail.assignedLevel && (
              <p className="mt-2 text-[12px] text-secondary">
                Aktif: Level {detail.assignedLevel} —{" "}
                {FACES[LEVEL_ORDER[detail.assignedLevel - 1]].label}. Ketuk lagi untuk batal.
              </p>
            )}
          </div>

          {/* Timer */}
          <div className="card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-teal">
              Timer pengerjaan
            </p>
            <div className="mt-2.5 flex gap-2">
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
                    notify(val ? `Timer ${val} menit dimulai.` : "Timer dihentikan.");
                  }}
                  className={`btn flex-1 py-2.5 text-[14px] ${
                    detail.timerMinutes === m ? "btn-teal" : "btn-secondary"
                  }`}
                >
                  {m} menit
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={exportCSV} className="btn btn-secondary flex-1 gap-1.5 text-[14px]">
              <Icon name="download" className="h-4 w-4" />
              Export CSV
            </button>
            <button
              onClick={async () => {
                if (confirm(`Tutup kelas ${detail.name}? Siswa tidak bisa join lagi.`)) {
                  await closeClass(detail.id);
                  setDetail(null);
                  reload();
                }
              }}
              className="btn flex-1 bg-red-soft text-[14px] text-red"
            >
              Tutup kelas
            </button>
          </div>
        </div>
      </main>
    );
  }

  // ---------- DASHBOARD ----------
  return (
    <main className="flex flex-1 flex-col bg-ground pb-8">
      <AppBar title="Mode guru" onBack={() => router.push("/home")} />
      <div className="flex flex-col gap-3 px-4">
        {loading && <p className="text-center text-[13px] text-secondary">Memuat kelas…</p>}
        {!loading && classes.length === 0 && !showCreate && (
          <div className="card flex flex-col items-center gap-2.5 p-6 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-fillgray text-tertiary">
              <Icon name="book" className="h-7 w-7" />
            </span>
            <p className="text-[14px] leading-relaxed text-secondary">
              Belum ada kelas. Buat kelas pertamamu dan bagikan kodenya ke siswa.
            </p>
          </div>
        )}
        {classes.map((c) => (
          <button key={c.id} onClick={() => setDetail(c)} className="card flex items-center gap-3 p-4 text-left">
            <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-accent-soft text-accent">
              <Icon name="book" className="h-6 w-6" />
            </span>
            <span className="flex-1">
              <span className="block text-[16px] font-semibold text-label">{c.name}</span>
              <span className="text-[12.5px] text-secondary">
                {c.teacherName}
                {c.school && ` · ${c.school}`}
              </span>
            </span>
            <span className="tag bg-fillgray font-[family-name:var(--font-mono)] text-secondary">
              {c.code}
            </span>
            <Icon name="chevronRight" className="h-4 w-4 flex-none text-tertiary" />
          </button>
        ))}

        {showCreate ? (
          <div className="card flex flex-col gap-2.5 p-4">
            <p className="text-[16px] font-semibold text-label">Buat kelas baru</p>
            {(
              [
                ["name", "Nama kelas — mis. Python Kelas 7A"],
                ["teacher", "Nama guru — mis. Pak Wisnu"],
                ["school", "Sekolah (opsional)"],
              ] as const
            ).map(([key, ph]) => (
              <input
                key={key}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                placeholder={ph}
                className="rounded-xl border border-black/8 bg-ground px-3.5 py-3 text-[15px] outline-none placeholder:text-tertiary focus:border-accent"
              />
            ))}
            <div className="flex gap-2">
              <button onClick={() => setShowCreate(false)} className="btn btn-secondary flex-1 py-2.5 text-[14px]">
                Batal
              </button>
              <button
                onClick={submitCreate}
                disabled={creating || !form.name || !form.teacher}
                className="btn btn-teal flex-[2] py-2.5 text-[14px]"
              >
                {creating ? "Membuat…" : "Buat kelas"}
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setShowCreate(true)} className="btn btn-primary w-full">
            Buat kelas baru
          </button>
        )}
      </div>
    </main>
  );
}
