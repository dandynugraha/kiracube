"use client";

// Rute lama /classroom — arahkan ke fitur kelas yang baru.
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppBar from "@/components/ui/AppBar";

export default function ClassroomPage() {
  const router = useRouter();
  return (
    <main className="flex flex-1 flex-col bg-ground">
      <AppBar title="🏫 Classroom" onBack={() => router.push("/home")} />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <p className="text-5xl">🏫</p>
        <h2 className="text-xl font-extrabold text-ink">Mau ngapain di kelas?</h2>
        <Link href="/join-class" className="kira-btn kira-btn-teal w-full">
          📎 Join Kelas (siswa)
        </Link>
        <Link href="/teacher" className="kira-btn kira-btn-ungu w-full">
          👨‍🏫 Mode Guru
        </Link>
      </div>
    </main>
  );
}
