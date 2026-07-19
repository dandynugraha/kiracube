"use client";

// Rute lama /classroom — arahkan ke fitur kelas.
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppBar from "@/components/ui/AppBar";
import Icon from "@/components/ui/Icon";

export default function ClassroomPage() {
  const router = useRouter();
  return (
    <main className="flex flex-1 flex-col bg-ground">
      <AppBar title="Kelas" onBack={() => router.push("/home")} />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-teal-soft text-teal">
          <Icon name="users" className="h-8 w-8" />
        </span>
        <h2 className="text-[22px] font-bold text-label">Mau ke mana?</h2>
        <Link href="/join-class" className="btn btn-teal w-full">
          Gabung kelas — untuk siswa
        </Link>
        <Link href="/teacher" className="btn btn-primary w-full">
          Mode guru — buat dan pantau kelas
        </Link>
      </div>
    </main>
  );
}
