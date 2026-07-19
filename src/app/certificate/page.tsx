"use client";

// Sertifikat — nomor unik, QR verifikasi, unduh PNG/PDF, bagikan.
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
import Icon from "@/components/ui/Icon";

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

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);

  // bingkai tipis elegan
  ctx.strokeStyle = "#800080";
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, W - 60, H - 60);
  ctx.strokeStyle = "#E5E5EA";
  ctx.lineWidth = 1;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  if (logo) ctx.drawImage(logo, W / 2 - 45, 70, 90, 90);

  ctx.textAlign = "center";
  ctx.fillStyle = "#800080";
  ctx.font = "600 22px -apple-system, 'Segoe UI', sans-serif";
  ctx.letterSpacing = "10px";
  ctx.fillText("SERTIFIKAT PENYELESAIAN", W / 2, 205);
  ctx.letterSpacing = "0px";

  ctx.fillStyle = "#6E6E73";
  ctx.font = "16px -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText("diberikan kepada", W / 2, 248);

  ctx.fillStyle = "#101014";
  ctx.font = "700 54px -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(d.name || "Pembelajar KIRA", W / 2, 315);

  ctx.fillStyle = "#6E6E73";
  ctx.font = "17px -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText('atas penyelesaian program "Python Fundamental"', W / 2, 358);
  ctx.fillText("melalui KIRA — Kode Interaktif Rubik's App", W / 2, 384);

  // garis pemisah
  ctx.strokeStyle = "#E5E5EA";
  ctx.beginPath();
  ctx.moveTo(W / 2 - 180, 415);
  ctx.lineTo(W / 2 + 180, 415);
  ctx.stroke();

  ctx.fillStyle = "#E8930C";
  ctx.font = "600 22px -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(`Total bintang: ${d.stars} dari 18`, W / 2, 455);

  ctx.fillStyle = "#2FA356";
  ctx.font = "600 17px -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText("Print · If/Else · For Loop · While · List · Function", W / 2, 492);

  ctx.fillStyle = "#6E6E73";
  ctx.font = "15px -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(`${d.mode}  ·  ${d.date}`, W / 2, 530);

  if (qr) ctx.drawImage(qr, W / 2 - 175, 565, 120, 120);
  ctx.textAlign = "left";
  ctx.fillStyle = "#101014";
  ctx.font = "600 22px 'JetBrains Mono', monospace";
  ctx.fillText(d.certNo ?? "SERTIFIKAT LOKAL", W / 2 - 35, 625);
  ctx.fillStyle = "#AEAEB2";
  ctx.font = "13px -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(
    d.certNo ? "Pindai QR untuk verifikasi keaslian" : "Masuk untuk nomor resmi dan QR",
    W / 2 - 35,
    652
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

  useEffect(() => {
    const img = new Image();
    img.onload = () => setLogo(img);
    img.src = asset("/logo.png");
  }, []);

  useEffect(() => {
    if (!user || !unlocked || certNo) return;
    issueCertificate(user.id, displayName, total, mode)
      .then((c) => setCertNo(c.certNo))
      .catch(() => {});
  }, [user, unlocked, certNo, displayName, total, mode, setCertNo]);

  useEffect(() => {
    if (!certNo) return;
    const url = `${window.location.origin}${BASE_PATH}/verify-cert/?no=${certNo}`;
    QRCode.toDataURL(url, { width: 240, margin: 1, color: { dark: "#101014" } }).then((dataUrl) => {
      const img = new Image();
      img.onload = () => setQrImg(img);
      img.src = dataUrl;
    });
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
          text: `Aku lulus Python Fundamental di KIRA. ${certNo ?? ""}`,
        });
      } else downloadPNG();
    });
  };

  if (hydrated && !unlocked) {
    return (
      <main className="flex flex-1 flex-col bg-ground">
        <AppBar title="Sertifikat" onBack={() => router.push("/home")} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-fillgray text-tertiary">
            <Icon name="lock" className="h-8 w-8" />
          </span>
          <h2 className="text-[22px] font-bold text-label">Belum terbuka</h2>
          <p className="text-[14px] leading-relaxed text-secondary">
            Sertifikat terbit setelah kamu menyelesaikan Final Challenge. Progres saat ini:{" "}
            {total} dari 18 bintang.
          </p>
          <Link href="/final" className="btn btn-primary mt-2">
            Ke Final Challenge
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col bg-ground pb-9">
      {hydrated && unlocked && <Confetti />}
      <AppBar title="Sertifikat" onBack={() => router.push("/home")} />
      <div className="flex flex-col items-center px-5">
        <h2 className="text-[22px] font-bold tracking-tight text-label">
          Selamat{displayName ? `, ${displayName.split(" ")[0]}` : ""}
        </h2>
        <p className="mt-0.5 text-center text-[13px] text-secondary">
          {certNo
            ? `Nomor sertifikat ${certNo} — terverifikasi via QR`
            : user
              ? "Menerbitkan nomor sertifikat…"
              : "Masuk untuk nomor resmi dan QR verifikasi"}
        </p>

        {!user && (
          <Link href="/login" className="mt-3 flex w-full items-center gap-2.5 rounded-xl bg-accent-soft px-4 py-3">
            <Icon name="lock" className="h-4.5 w-4.5 flex-none text-accent" />
            <span className="flex-1 text-[13px] font-semibold text-accent">
              Masuk dengan email untuk sertifikat resmi
            </span>
            <Icon name="chevronRight" className="h-4 w-4 text-accent" />
          </Link>
        )}

        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="card mt-4 w-full rounded-2xl"
        />

        <div className="mt-4 flex w-full gap-2">
          <button onClick={share} className="btn btn-secondary flex-1 gap-1.5 text-[14px]">
            <Icon name="share" className="h-4.5 w-4.5" />
            Bagikan
          </button>
          <button onClick={downloadPNG} className="btn btn-secondary flex-1 gap-1.5 text-[14px]">
            <Icon name="download" className="h-4.5 w-4.5" />
            PNG
          </button>
          <button onClick={downloadPDF} className="btn btn-primary flex-1 gap-1.5 text-[14px]">
            <Icon name="doc" className="h-4.5 w-4.5" />
            PDF
          </button>
        </div>
      </div>
    </main>
  );
}
