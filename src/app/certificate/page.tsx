"use client";

// Sertifikat KIRA v2 — nomor unik, QR verifikasi, checklist konsep, mode kelas/mandiri.
// Terbit otomatis setelah Final Challenge (butuh login). Unduh PNG/PDF + share.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { asset, BASE_PATH } from "@/lib/assets";
import { useGameStore, totalStars } from "@/store/useGameStore";
import { useUserStore } from "@/store/useUserStore";
import { issueCertificate } from "@/lib/db";
import { useHydrated } from "@/lib/useHydrated";
import AppBar from "@/components/ui/AppBar";
import Confetti from "@/components/ui/Confetti";

const W = 1000;
const H = 760;

interface CertData {
  name: string;
  stars: number;
  mode: string;
  certNo: string | null;
  date: string;
}

function drawCertificate(
  canvas: HTMLCanvasElement,
  logo: HTMLImageElement | null,
  qr: HTMLImageElement | null,
  d: CertData
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#FDF8FD");
  bg.addColorStop(1, "#F2ECF8");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#800080";
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = "#C990C9";
  ctx.lineWidth = 3;
  ctx.strokeRect(44, 44, W - 88, H - 88);
  ctx.setLineDash([]);

  // tile dekorasi warna Rubik
  const tiles: [string, number, number, number][] = [
    ["#B90000", 90, 100, -14],
    ["#0045AD", W - 110, 110, 12],
    ["#FFD500", 110, H - 130, 18],
    ["#009B48", W - 120, H - 140, -10],
  ];
  for (const [color, x, y, rot] of tiles) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-14, -14, 28, 28, 8);
    ctx.fill();
    ctx.restore();
  }

  if (logo) ctx.drawImage(logo, W / 2 - 50, 62, 100, 100);

  ctx.textAlign = "center";
  ctx.fillStyle = "#800080";
  ctx.font = "bold 28px 'Baloo 2', sans-serif";
  ctx.letterSpacing = "12px";
  ctx.fillText("SERTIFIKAT PENYELESAIAN", W / 2, 210);
  ctx.letterSpacing = "0px";

  ctx.fillStyle = "#7A7284";
  ctx.font = "17px 'Nunito', sans-serif";
  ctx.fillText("diberikan kepada", W / 2, 250);

  ctx.fillStyle = "#2B2733";
  ctx.font = "bold 56px 'Baloo 2', sans-serif";
  ctx.fillText(d.name || "Pembelajar KIRA", W / 2, 320);

  ctx.fillStyle = "#7A7284";
  ctx.font = "18px 'Nunito', sans-serif";
  ctx.fillText('telah menyelesaikan program "Python Fundamental"', W / 2, 362);
  ctx.fillText("melalui KIRA — Kode Interaktif Rubik's App", W / 2, 388);

  ctx.fillStyle = "#D98E04";
  ctx.font = "bold 26px 'Baloo 2', sans-serif";
  ctx.fillText(`⭐ Total Bintang: ${d.stars} / 18`, W / 2, 434);

  ctx.fillStyle = "#1E9E5A";
  ctx.font = "bold 19px 'Nunito', sans-serif";
  ctx.fillText("✅ Print   ✅ If/Else   ✅ For Loop", W / 2, 478);
  ctx.fillText("✅ While   ✅ List   ✅ Function", W / 2, 506);

  ctx.fillStyle = "#7A7284";
  ctx.font = "17px 'Nunito', sans-serif";
  ctx.fillText(`Mode: ${d.mode}`, W / 2, 548);
  ctx.fillText(`Tanggal: ${d.date}`, W / 2, 576);

  // QR + nomor
  if (qr) {
    ctx.drawImage(qr, W / 2 - 190, 596, 110, 110);
  }
  ctx.textAlign = "left";
  ctx.fillStyle = "#2B2733";
  ctx.font = "bold 22px 'JetBrains Mono', monospace";
  ctx.fillText(d.certNo ?? "SERTIFIKAT LOKAL", W / 2 - 60, 650);
  ctx.fillStyle = "#A79DAB";
  ctx.font = "14px 'Nunito', sans-serif";
  ctx.fillText(
    d.certNo ? "Scan QR untuk verifikasi keaslian" : "Login untuk nomor resmi + QR",
    W / 2 - 60,
    678
  );
}

export default function CertificatePage() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { name, stars, final, certNo, setCertNo } = useGameStore();
  const user = useUserStore((s) => s.user);
  const classes = useUserStore((s) => s.classes);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [qrImg, setQrImg] = useState<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const total = totalStars(stars);
  const unlocked = hydrated && final.done;
  const displayName = user?.name || name || "";
  const mode = classes[0]
    ? `Kelas — ${classes[0].teacherName}${classes[0].school ? ` · ${classes[0].school}` : ""}`
    : "Belajar Mandiri";
  const date = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // logo
  useEffect(() => {
    const img = new Image();
    img.onload = () => setLogo(img);
    img.src = asset("/logo.png");
  }, []);

  // terbitkan nomor sertifikat bila login & belum punya
  useEffect(() => {
    if (!user || !unlocked || certNo) return;
    issueCertificate(user.id, displayName, total, mode)
      .then((c) => setCertNo(c.certNo))
      .catch(() => {});
  }, [user, unlocked, certNo, displayName, total, mode, setCertNo]);

  // QR verifikasi
  useEffect(() => {
    if (!certNo) return;
    const url = `${window.location.origin}${BASE_PATH}/verify-cert/?no=${certNo}`;
    QRCode.toDataURL(url, { width: 220, margin: 1, color: { dark: "#2B2733" } }).then(
      (dataUrl) => {
        const img = new Image();
        img.onload = () => setQrImg(img);
        img.src = dataUrl;
      }
    );
  }, [certNo]);

  const redraw = useCallback(() => {
    if (canvasRef.current)
      drawCertificate(canvasRef.current, logo, qrImg, {
        name: displayName,
        stars: total,
        mode,
        certNo,
        date,
      });
  }, [logo, qrImg, displayName, total, mode, certNo, date]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  const downloadPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.download = `sertifikat-${certNo ?? "kira"}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  };

  const downloadPDF = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [W, H] });
    pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, W, H);
    pdf.save(`sertifikat-${certNo ?? "kira"}.pdf`);
  };

  const share = () => {
    canvasRef.current?.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], "sertifikat-kira.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Sertifikat KIRA",
          text: `🎓 Aku lulus Python Fundamental di KIRA! ${certNo ?? ""}`,
        });
      } else downloadPNG();
    });
  };

  if (hydrated && !unlocked) {
    return (
      <main className="flex flex-1 flex-col bg-ground">
        <AppBar title="🎓 Sertifikat" onBack={() => router.push("/home")} />
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-8 text-center">
          <p className="text-5xl">🔒</p>
          <h2 className="text-xl font-extrabold text-ink">Belum terbuka</h2>
          <p className="text-sm text-muted">
            Sertifikat terbit setelah kamu menyelesaikan <b>Final Challenge</b> (semua 6 level +
            quiz marathon). Progres: {total}/18 bintang.
          </p>
          <Link href="/final" className="kira-btn kira-btn-ungu mt-3">
            🏆 Ke Final Challenge →
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col bg-gradient-to-b from-[#FDF8FD] to-[#F2ECF8] pb-8">
      {hydrated && unlocked && <Confetti />}
      <AppBar title="🎓 Sertifikat KIRA" onBack={() => router.push("/home")} />
      <div className="flex flex-col items-center px-5 text-center">
        <h2 className="text-xl font-extrabold text-ink">
          Selamat{displayName ? `, ${displayName.split(" ")[0]}` : ""}! 🎉
        </h2>
        <p className="text-xs text-muted">
          {certNo
            ? `No. sertifikat: ${certNo} · terverifikasi via QR`
            : user
              ? "Menerbitkan nomor sertifikat…"
              : "Login untuk nomor resmi + QR verifikasi"}
        </p>

        {!user && (
          <Link
            href="/login"
            className="mt-2 w-full rounded-xl bg-warn-soft px-4 py-2.5 text-[11px] font-bold text-[#8A5C00]"
          >
            🔐 Login dengan Google untuk sertifikat resmi →
          </Link>
        )}

        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="mt-4 w-full rounded-2xl border-2 border-ungu shadow-2xl"
        />

        <div className="mt-4 flex w-full gap-2">
          <button onClick={share} className="kira-btn kira-btn-ghost flex-1 text-[13px]">
            📤 Bagikan
          </button>
          <button onClick={downloadPNG} className="kira-btn kira-btn-teal flex-1 text-[13px]">
            🖼 PNG
          </button>
          <button onClick={downloadPDF} className="kira-btn kira-btn-ungu flex-1 text-[13px]">
            ⬇ PDF
          </button>
        </div>
      </div>
    </main>
  );
}
