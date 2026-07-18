// KIRA — Tile data, colors, quiz questions
// Semua konten teks aplikasi ada di file ini. Jangan hardcode di component.

export type TileType =
  | "variable"
  | "string"
  | "function"
  | "keyword"
  | "operator"
  | "number"
  | "punctuation";

export interface Tile {
  text: string;
  syntaxColor: string;
  type: TileType;
}

export interface Quiz {
  question: string;
  options: string[];
  correct: number;
}

export interface FaceData {
  label: string;
  concept: string;
  color: string;
  emoji: string;
  tiles: Tile[];
  program: string;
  output: string;
  explanation: string;
  challenges: string[];
  quizzes: Quiz[];
}

export type FaceKey = "front" | "back" | "right" | "left" | "top" | "bottom";

export const FACES: Record<FaceKey, FaceData> = {
  front: {
    label: "Print & Variabel",
    concept: "PRINT",
    color: "#F5F5F5", // putih
    emoji: "⬜",
    tiles: [
      { text: "msg =", syntaxColor: "#D4D4D4", type: "variable" },
      { text: '"Hi!"', syntaxColor: "#6A9955", type: "string" },
      { text: "x = 5", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "y = 3", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "z =", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "x + y", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "print(", syntaxColor: "#DCDC9D", type: "function" },
      { text: "msg,", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "z)", syntaxColor: "#D4D4D4", type: "variable" },
    ],
    program: 'msg = "Hi!"\nx = 5\ny = 3\nz = x + y\nprint(msg, z)',
    output: "Hi! 8",
    explanation:
      "Variabel adalah wadah untuk menyimpan data. print() menampilkan data ke layar. Operator + menjumlahkan angka.",
    challenges: [
      'Ganti "Hi!" jadi sapaan versi kamu!',
      "Ubah nilai x dan y — tebak dulu hasilnya sebelum dijalankan.",
      "Tambahkan variabel baru dan print isinya.",
    ],
    quizzes: [
      {
        question: "Apa output dari: print(3 + 4)?",
        options: ["3 + 4", "7", "34", "Error"],
        correct: 1,
      },
      {
        question: "Mana yang benar untuk menyimpan nama?",
        options: ['nama = "Budi"', "nama : Budi", '"Budi" = nama', "set nama Budi"],
        correct: 0,
      },
      {
        question: "Apa fungsi print()?",
        options: [
          "Menyimpan data",
          "Menghapus data",
          "Menampilkan data ke layar",
          "Menghitung angka",
        ],
        correct: 2,
      },
    ],
  },
  back: {
    label: "If / Else",
    concept: "IF",
    color: "#FFD500", // kuning
    emoji: "🟨",
    tiles: [
      { text: "x = 10", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "if x", syntaxColor: "#569CD6", type: "keyword" },
      { text: "> 5:", syntaxColor: "#D4D4D4", type: "operator" },
      { text: "ans =", syntaxColor: "#D4D4D4", type: "variable" },
      { text: '"Big"', syntaxColor: "#6A9955", type: "string" },
      { text: "else:", syntaxColor: "#569CD6", type: "keyword" },
      { text: "ans =", syntaxColor: "#D4D4D4", type: "variable" },
      { text: '"Small"', syntaxColor: "#6A9955", type: "string" },
      { text: "print(ans)", syntaxColor: "#DCDC9D", type: "function" },
    ],
    program: 'x = 10\nif x > 5:\n    ans = "Big"\nelse:\n    ans = "Small"\nprint(ans)',
    output: "Big",
    explanation:
      "If/else membuat program bisa mengambil keputusan. Jika kondisi True, jalankan blok if. Jika False, jalankan blok else.",
    challenges: [
      "Ganti x jadi 3. Apa yang berubah?",
      'Tambahkan elif x == 5: ans = "Pas"',
      "Bikin if untuk cek umur boleh bikin SIM (17+).",
    ],
    quizzes: [
      {
        question: 'x = 3. Apa output: if x > 5: print("Ya") else: print("Tidak")?',
        options: ["Ya", "Tidak", "Error", "3"],
        correct: 1,
      },
      {
        question: "Tanda apa yang digunakan setelah if dan else?",
        options: [".", ";", ":", "!"],
        correct: 2,
      },
      {
        question: "Apa arti == dalam Python?",
        options: [
          "Sama dengan (assignment)",
          "Sama dengan (perbandingan)",
          "Tidak sama dengan",
          "Lebih besar",
        ],
        correct: 1,
      },
    ],
  },
  right: {
    label: "For Loop",
    concept: "FOR",
    color: "#B90000", // merah
    emoji: "🟥",
    tiles: [
      { text: "for i", syntaxColor: "#569CD6", type: "keyword" },
      { text: "in", syntaxColor: "#569CD6", type: "keyword" },
      { text: "range(", syntaxColor: "#569CD6", type: "keyword" },
      { text: "1,", syntaxColor: "#D19A66", type: "number" },
      { text: "6):", syntaxColor: "#D19A66", type: "number" },
      { text: "print(", syntaxColor: "#DCDC9D", type: "function" },
      { text: '"Num:",', syntaxColor: "#6A9955", type: "string" },
      { text: "i", syntaxColor: "#D4D4D4", type: "variable" },
      { text: ")", syntaxColor: "#D4D4D4", type: "punctuation" },
    ],
    program: 'for i in range(1, 6):\n    print("Num:", i)',
    output: "Num: 1\nNum: 2\nNum: 3\nNum: 4\nNum: 5",
    explanation:
      "For loop mengulang kode sejumlah tertentu. range(1, 6) artinya dari 1 sampai 5. Variabel i berubah setiap putaran.",
    challenges: [
      "Coba ganti range(1, 6) jadi range(1, 11). Apa yang terjadi?",
      'Ganti "Num:" jadi nama kamu!',
      "Bikin loop yang print angka genap saja (petunjuk: range punya argumen ketiga).",
    ],
    quizzes: [
      {
        question: "range(1, 4) menghasilkan angka apa saja?",
        options: ["1, 2, 3, 4", "1, 2, 3", "0, 1, 2, 3", "1, 4"],
        correct: 1,
      },
      {
        question: "Berapa kali loop berjalan: for i in range(5)?",
        options: ["4 kali", "5 kali", "6 kali", "1 kali"],
        correct: 1,
      },
      {
        question: "Apa output: for i in range(3): print(i)?",
        options: ["1 2 3", "0 1 2", "0 1 2 3", "1 2"],
        correct: 1,
      },
    ],
  },
  left: {
    label: "While Loop",
    concept: "WHILE",
    color: "#FF5900", // oranye
    emoji: "🟧",
    tiles: [
      { text: "x = 0", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "while", syntaxColor: "#569CD6", type: "keyword" },
      { text: "x < 5:", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "print(", syntaxColor: "#DCDC9D", type: "function" },
      { text: '"x ="', syntaxColor: "#6A9955", type: "string" },
      { text: ", x)", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "x =", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "x +", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "1", syntaxColor: "#D19A66", type: "number" },
    ],
    program: 'x = 0\nwhile x < 5:\n    print("x =", x)\n    x = x + 1',
    output: "x = 0\nx = 1\nx = 2\nx = 3\nx = 4",
    explanation:
      "While loop mengulang kode SELAMA kondisi masih True. Penting: harus ada perubahan (x = x + 1) agar tidak infinite loop!",
    challenges: [
      "Bikin while loop yang count down dari 10 ke 0.",
      "Ubah kondisi jadi x < 3. Berapa baris output-nya?",
      "Apa yang terjadi kalau x = x + 1 dihapus? (Jangan takut, ada timeout 😄)",
    ],
    quizzes: [
      {
        question: "Apa bedanya for dan while?",
        options: [
          "Tidak ada",
          "For untuk angka, while untuk teks",
          "For tahu berapa kali loop, while berdasarkan kondisi",
          "While lebih cepat",
        ],
        correct: 2,
      },
      {
        question: 'Apa yang terjadi jika while True: print("Hi")?',
        options: ["Print sekali", "Error", "Infinite loop (tidak berhenti)", "Print 5 kali"],
        correct: 2,
      },
      {
        question: "x = 10. while x > 8: x = x - 1. Berapa nilai x akhir?",
        options: ["8", "9", "7", "0"],
        correct: 0,
      },
    ],
  },
  top: {
    label: "List",
    concept: "LIST",
    color: "#0045AD", // biru
    emoji: "🟦",
    tiles: [
      { text: "a =", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "[1, 2]", syntaxColor: "#D19A66", type: "number" },
      { text: "a.append", syntaxColor: "#DCDC9D", type: "function" },
      { text: "(3)", syntaxColor: "#D19A66", type: "number" },
      { text: "x =", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "len(a)", syntaxColor: "#DCDC9D", type: "function" },
      { text: "print(", syntaxColor: "#DCDC9D", type: "function" },
      { text: "a,", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "x)", syntaxColor: "#D4D4D4", type: "variable" },
    ],
    program: "a = [1, 2]\na.append(3)\nx = len(a)\nprint(a, x)",
    output: "[1, 2, 3] 3",
    explanation:
      "List menyimpan banyak data dalam satu variabel. append() menambah item. len() menghitung jumlah item.",
    challenges: [
      "Bikin list berisi 3 makanan favoritmu, lalu print.",
      "Tambahkan item ke-4 dengan append().",
      "Print item pertama saja (petunjuk: a[0]).",
    ],
    quizzes: [
      {
        question: "a = [10, 20, 30]. Apa nilai a[1]?",
        options: ["10", "20", "30", "Error"],
        correct: 1,
      },
      {
        question: "a = [1, 2]. a.append(3). Apa isi a?",
        options: ["[1, 2]", "[3, 1, 2]", "[1, 2, 3]", "[1, 3, 2]"],
        correct: 2,
      },
      {
        question: "len([5, 10, 15, 20]) hasilnya?",
        options: ["20", "4", "50", "15"],
        correct: 1,
      },
    ],
  },
  bottom: {
    label: "Def Function",
    concept: "DEF",
    color: "#009B48", // hijau
    emoji: "🟩",
    tiles: [
      { text: "def", syntaxColor: "#569CD6", type: "keyword" },
      { text: "add(", syntaxColor: "#DCDC9D", type: "function" },
      { text: "a, b):", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "return", syntaxColor: "#569CD6", type: "keyword" },
      { text: "a + b", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "res =", syntaxColor: "#D4D4D4", type: "variable" },
      { text: "add(2,3)", syntaxColor: "#DCDC9D", type: "function" },
      { text: "print(", syntaxColor: "#DCDC9D", type: "function" },
      { text: "res)", syntaxColor: "#D4D4D4", type: "variable" },
    ],
    program: "def add(a, b):\n    return a + b\nres = add(2, 3)\nprint(res)",
    output: "5",
    explanation:
      "Function adalah blok kode yang bisa dipanggil berkali-kali. def mendefinisikan function. return mengembalikan hasil.",
    challenges: [
      "Bikin function kali(a, b) yang mengalikan dua angka.",
      "Bikin function sapa(nama) yang print sapaan.",
      "Gabungkan: function yang menghitung luas persegi panjang.",
    ],
    quizzes: [
      {
        question: "Apa keyword untuk membuat function?",
        options: ["func", "function", "def", "create"],
        correct: 2,
      },
      {
        question: "def kali(a, b): return a * b. Apa hasil kali(3, 4)?",
        options: ["7", "12", "34", "Error"],
        correct: 1,
      },
      {
        question: "Apa fungsi return?",
        options: [
          "Menghentikan program",
          "Mengulang function",
          "Mengembalikan nilai dari function",
          "Mencetak ke layar",
        ],
        correct: 2,
      },
    ],
  },
};

// Urutan level — progressive unlock
export const LEVEL_ORDER: FaceKey[] = ["front", "back", "right", "left", "top", "bottom"];

// Mapping sisi → notasi Kociemba/cubejs
export const FACE_MAPPING: Record<FaceKey, string> = {
  front: "F",
  back: "B",
  right: "R",
  left: "L",
  top: "U",
  bottom: "D",
};

// Kebalikan: notasi → sisi
export const NOTATION_TO_FACE: Record<string, FaceKey> = {
  F: "front",
  B: "back",
  R: "right",
  L: "left",
  U: "top",
  D: "bottom",
};

// Nama arah putaran dalam Bahasa Indonesia untuk solve guide
export const MOVE_LABELS: Record<string, string> = {
  F: "Putar sisi DEPAN searah jarum jam",
  "F'": "Putar sisi DEPAN berlawanan jarum jam",
  F2: "Putar sisi DEPAN dua kali (180°)",
  B: "Putar sisi BELAKANG searah jarum jam",
  "B'": "Putar sisi BELAKANG berlawanan jarum jam",
  B2: "Putar sisi BELAKANG dua kali (180°)",
  R: "Putar sisi KANAN searah jarum jam",
  "R'": "Putar sisi KANAN berlawanan jarum jam",
  R2: "Putar sisi KANAN dua kali (180°)",
  L: "Putar sisi KIRI searah jarum jam",
  "L'": "Putar sisi KIRI berlawanan jarum jam",
  L2: "Putar sisi KIRI dua kali (180°)",
  U: "Putar sisi ATAS searah jarum jam",
  "U'": "Putar sisi ATAS berlawanan jarum jam",
  U2: "Putar sisi ATAS dua kali (180°)",
  D: "Putar sisi BAWAH searah jarum jam",
  "D'": "Putar sisi BAWAH berlawanan jarum jam",
  D2: "Putar sisi BAWAH dua kali (180°)",
};

// Warna UI (dari palet logo tim)
export const UI = {
  ungu: "#800080",
  unguDeep: "#5C005C",
  unguSoft: "#F5E6F5",
  teal: "#008080",
  tealDeep: "#005F5F",
  tealSoft: "#E0F1F1",
  navy: "#274482",
  navySoft: "#E8EDF8",
  olive: "#555548",
  ink: "#2B2733",
  muted: "#7A7284",
  ground: "#FAF7FA",
  surface: "#FFFFFF",
  line: "#E9E1EA",
  codeBg: "#1D1A26",
  success: "#1E9E5A",
  successSoft: "#E2F5EA",
  warn: "#D98E04",
  warnSoft: "#FDEED2",
  danger: "#D64550",
};

// Banner gradient per sisi untuk halaman Learn (warna sisi → versi gelapnya)
export const FACE_BANNER: Record<
  FaceKey,
  { from: string; to: string; text: string; sub: string; icon: string }
> = {
  front: { from: "#8A8A7C", to: "#555548", text: "#FFFFFF", sub: "#E8E8E0", icon: "💬" },
  back: { from: "#FFD500", to: "#B89A00", text: "#4A3A00", sub: "#6B5600", icon: "🔀" },
  right: { from: "#B90000", to: "#6E0000", text: "#FFFFFF", sub: "#FFD6D6", icon: "🔁" },
  left: { from: "#FF5900", to: "#B23E00", text: "#FFFFFF", sub: "#FFE1CC", icon: "🔂" },
  top: { from: "#0045AD", to: "#002B6E", text: "#FFFFFF", sub: "#C9DBFF", icon: "📦" },
  bottom: { from: "#009B48", to: "#00602D", text: "#FFFFFF", sub: "#C9F2DB", icon: "🛠️" },
};

// Deskripsi singkat konsep untuk banner Learn
export const FACE_TAGLINE: Record<FaceKey, string> = {
  front: "Menyimpan & menampilkan data",
  back: "Program yang bisa memilih",
  right: "Konsep pengulangan terukur",
  left: "Mengulang selama kondisi benar",
  top: "Banyak data, satu wadah",
  bottom: "Blok kode siap pakai ulang",
};

// Warna sticker cube per notasi face (untuk 3D & net)
export const STICKER_COLORS: Record<string, string> = {
  U: "#0045AD", // top biru
  R: "#B90000", // right merah
  F: "#F5F5F5", // front putih
  D: "#009B48", // bottom hijau
  L: "#FF5900", // left oranye
  B: "#FFD500", // back kuning
};

// Teks gelap untuk sticker terang
export const STICKER_TEXT_DARK = new Set(["F", "B"]);

// Fun Fact + real-world use case per sisi (tahap 3 dari 4 di tiap level)
export const FUN_FACTS: Record<
  FaceKey,
  { fact: string; useCases: { emoji: string; text: string }[] }
> = {
  front: {
    fact: "print() adalah fungsi PERTAMA yang dipelajari 90% programmer di dunia — termasuk kamu sekarang!",
    useCases: [
      { emoji: "🤖", text: "Debug program — mencari letak error" },
      { emoji: "💬", text: "Chatbot — menampilkan respon ke user" },
      { emoji: "📊", text: "Data science — menampilkan hasil analisis" },
      { emoji: "🎮", text: "Game — menampilkan skor & dialog karakter" },
    ],
  },
  back: {
    fact: "Setiap app di HP kamu memakai RIBUAN if/else! Cek cuaca → if hujan: bawa payung.",
    useCases: [
      { emoji: "📧", text: "Filter spam — if mencurigakan: masuk spam" },
      { emoji: "🔐", text: "Login — if password benar: masuk" },
      { emoji: "🎮", text: "Game — cerita bercabang sesuai pilihanmu" },
      { emoji: "🚦", text: "Lampu lalu lintas pintar — if macet: atur ulang" },
    ],
  },
  right: {
    fact: "Instagram me-load 10 foto sekaligus di feed kamu — itu pakai for loop!",
    useCases: [
      { emoji: "📱", text: "Render feed & timeline media sosial" },
      { emoji: "📨", text: "Kirim email ke ribuan orang sekaligus" },
      { emoji: "🖼️", text: "Proses banyak foto sekaligus (filter, resize)" },
      { emoji: "🎵", text: "Putar semua lagu di playlist satu per satu" },
    ],
  },
  left: {
    fact: "Game Flappy Bird jalan pakai while loop — selama belum nabrak, terus jalan!",
    useCases: [
      { emoji: "🎮", text: "Game loop — jalan terus sampai game over" },
      { emoji: "🌡️", text: "Monitoring sensor — cek suhu terus-menerus" },
      { emoji: "💬", text: "Chat app — menunggu pesan masuk" },
      { emoji: "🤖", text: "Robot — ulangi tugas sampai baterai habis" },
    ],
  },
  top: {
    fact: "Playlist Spotify kamu = list lagu! Shuffle itu cuma random.shuffle(list).",
    useCases: [
      { emoji: "🛒", text: "Keranjang belanja e-commerce" },
      { emoji: "📇", text: "Daftar kontak di HP kamu" },
      { emoji: "✅", text: "To-do list & reminder" },
      { emoji: "🏆", text: "Leaderboard skor game" },
    ],
  },
  bottom: {
    fact: "TikTok punya 100.000+ function di code-nya. Kamu baru bikin 1 — terus bikin lagi!",
    useCases: [
      { emoji: "♻️", text: "Kode dipakai ulang tanpa nulis ulang" },
      { emoji: "🌐", text: "API — function yang dipanggil lewat internet" },
      { emoji: "🧮", text: "Kalkulasi matematika kompleks" },
      { emoji: "🔄", text: "Transformasi data (ubah format, bersihkan)" },
    ],
  },
};

// 10 badge achievement
export interface BadgeDef {
  id: string;
  emoji: string;
  name: string;
  desc: string;
}
export const BADGES: BadgeDef[] = [
  { id: "first_solve", emoji: "🎯", name: "First Solve", desc: "Solve sisi pertama" },
  { id: "speed_demon", emoji: "⚡", name: "Speed Demon", desc: "Solve 1 sisi < 2 menit" },
  { id: "perfect_score", emoji: "💯", name: "Perfect Score", desc: "Quiz 3/3 di level mana pun" },
  { id: "full_stack", emoji: "🌟", name: "Full Stack", desc: "Semua 6 level ⭐⭐⭐" },
  { id: "streak_master", emoji: "🔥", name: "Streak Master", desc: "Aktif 7 hari berturut-turut" },
  { id: "code_ninja", emoji: "🥷", name: "Code Ninja", desc: "Run playground 10 kali" },
  { id: "social_solver", emoji: "⚔️", name: "Social Solver", desc: "Main battle 3 kali" },
  { id: "explorer", emoji: "🧭", name: "Explorer", desc: "Baca semua fun fact (6/6)" },
  { id: "challenger", emoji: "🏆", name: "Challenger", desc: "Selesaikan Final Challenge" },
  { id: "daily_grinder", emoji: "📅", name: "Daily Grinder", desc: "Selesaikan 5 daily challenge" },
];

// Daily challenge — dirotasi berdasarkan tanggal (WIB)
export interface DailyChallenge {
  title: string;
  hint: string;
  starter: string;
}
export const DAILY_CHALLENGES: DailyChallenge[] = [
  {
    title: "Print nama kamu 5 kali pakai for loop",
    hint: "pakai for i in range(5):",
    starter: "# tulis kodenya di sini\n",
  },
  {
    title: "Cek bilangan genap atau ganjil pakai if/else",
    hint: "pakai if dan operator % (modulo)",
    starter: "n = 7\n# lanjutkan...\n",
  },
  {
    title: "Bikin list buah, tambahin 2 buah, print panjangnya",
    hint: "pakai append() dan len()",
    starter: "buah = [\"apel\"]\n# lanjutkan...\n",
  },
  {
    title: "Countdown dari 10 ke 0 pakai while loop",
    hint: "jangan lupa kurangi angkanya tiap putaran!",
    starter: "x = 10\n# lanjutkan...\n",
  },
  {
    title: "Function hitung luas persegi panjang",
    hint: "def luas(p, l): return ...",
    starter: "# def luas(...):\n",
  },
  {
    title: "Cari angka terbesar dari 3 angka",
    hint: "pakai if bertingkat atau max()",
    starter: "a, b, c = 4, 9, 2\n# lanjutkan...\n",
  },
  {
    title: "Kalkulator sederhana (+, -, ×, ÷)",
    hint: "pakai if/elif untuk tiap operasi",
    starter: "x, y, op = 8, 2, \"+\"\n# lanjutkan...\n",
  },
];

/** Tanggal hari ini dalam zona WIB (UTC+7), format YYYY-MM-DD. */
export function todayWIB(): string {
  const d = new Date(Date.now() + 7 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

/** Challenge hari ini (rotasi berdasarkan tanggal WIB). */
export function getDailyChallenge(): DailyChallenge {
  const dayNum = Math.floor(
    (Date.now() + 7 * 3600 * 1000) / 86400000
  );
  return DAILY_CHALLENGES[dayNum % DAILY_CHALLENGES.length];
}

export const ONBOARDING_SLIDES = [
  {
    emoji: "🧩",
    title: "Selamat datang di KIRA!",
    body: "Rubik's Cube spesial yang tiap tile-nya berisi kode Python. Solve cube-nya, kuasai kodenya!",
  },
  {
    emoji: "📷",
    title: "Scan Rubik kamu",
    body: "Arahkan kamera ke tiap sisi cube. KIRA membaca posisi tile-mu — atau isi manual kalau mau cepat.",
  },
  {
    emoji: "🔄",
    title: "Solve step by step",
    body: "Ikuti panduan 3D langkah demi langkah sampai semua sisi tersusun. Satu sisi selesai = satu konsep terbuka!",
  },
  {
    emoji: "🐍",
    title: "Belajar Python interaktif",
    body: "Setiap sisi mengajarkan satu konsep: print, if/else, loop, list, sampai function. Coba langsung di Playground!",
  },
];
