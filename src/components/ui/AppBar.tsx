"use client";

// Nav bar ala iOS: tombol back chevron + judul tengah + aksi kanan opsional.
import { useRouter } from "next/navigation";
import Icon from "./Icon";

export default function AppBar({
  title,
  right,
  onBack,
  dark = false,
}: {
  title: React.ReactNode;
  right?: React.ReactNode;
  onBack?: () => void;
  dark?: boolean;
}) {
  const router = useRouter();
  return (
    <div className="flex h-12 items-center px-2 pt-3">
      <button
        onClick={onBack ?? (() => router.back())}
        aria-label="Kembali"
        className={`flex h-10 w-10 items-center justify-center ${
          dark ? "text-white" : "text-accent"
        }`}
      >
        <Icon name="chevronLeft" className="h-6 w-6" strokeWidth={2.2} />
      </button>
      <h1
        className={`flex-1 truncate text-center text-[17px] font-semibold ${
          dark ? "text-white" : "text-label"
        }`}
      >
        {title}
      </h1>
      <div className="flex h-10 min-w-10 items-center justify-end pr-1">{right}</div>
    </div>
  );
}
