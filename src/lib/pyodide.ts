// Pyodide runner — jalan di Web Worker (isolasi + bisa di-terminate saat timeout).
// Worker dibuat dari Blob supaya tidak perlu file terpisah di /public.

const PYODIDE_VERSION = "v0.26.4";
const TIMEOUT_MS = 8000;

const WORKER_SOURCE = `
let pyodideReadyPromise = null;

async function getPyodide() {
  if (!pyodideReadyPromise) {
    importScripts("https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/pyodide.js");
    pyodideReadyPromise = loadPyodide({
      indexURL: "https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/",
    });
  }
  return pyodideReadyPromise;
}

self.onmessage = async (e) => {
  const { id, type, code } = e.data;
  try {
    if (type === "init") {
      await getPyodide();
      self.postMessage({ id, type: "ready" });
      return;
    }
    const py = await getPyodide();
    let out = "";
    py.setStdout({ batched: (s) => { out += s + "\\n"; } });
    py.setStderr({ batched: (s) => { out += s + "\\n"; } });
    // Reset namespace tiap run supaya variabel tidak bocor antar eksekusi
    await py.runPythonAsync(
      "import sys\\nfor _m in list(sys.modules):\\n    pass"
    );
    py.globals.clear && py.globals.clear();
    await py.runPythonAsync(code);
    self.postMessage({ id, type: "result", output: out });
  } catch (err) {
    self.postMessage({ id, type: "error", error: String(err && err.message ? err.message : err) });
  }
};
`;

export interface RunResult {
  ok: boolean;
  output: string;
  timedOut?: boolean;
}

let worker: Worker | null = null;
let msgId = 0;

function createWorker(): Worker {
  const blob = new Blob([WORKER_SOURCE], { type: "application/javascript" });
  return new Worker(URL.createObjectURL(blob));
}

function getWorker(): Worker {
  if (!worker) worker = createWorker();
  return worker;
}

/** Pre-load Pyodide (panggil saat halaman playground dibuka). */
export function warmupPyodide(onReady?: () => void): void {
  const w = getWorker();
  const id = ++msgId;
  const handler = (e: MessageEvent) => {
    if (e.data.id === id && e.data.type === "ready") {
      w.removeEventListener("message", handler);
      onReady?.();
    }
  };
  w.addEventListener("message", handler);
  w.postMessage({ id, type: "init" });
}

/** Jalankan kode Python; timeout otomatis men-terminate worker. */
export function runPython(code: string): Promise<RunResult> {
  return new Promise((resolve) => {
    const w = getWorker();
    const id = ++msgId;

    const timer = setTimeout(() => {
      w.removeEventListener("message", handler);
      worker?.terminate();
      worker = null; // worker baru akan dibuat (dan re-load pyodide) di run berikutnya
      resolve({
        ok: false,
        timedOut: true,
        output:
          "⏱️ Waktu habis (8 detik). Kemungkinan ada infinite loop — cek kondisi while kamu!",
      });
    }, TIMEOUT_MS);

    const handler = (e: MessageEvent) => {
      if (e.data.id !== id) return;
      if (e.data.type === "ready") return;
      clearTimeout(timer);
      w.removeEventListener("message", handler);
      if (e.data.type === "result") {
        resolve({ ok: true, output: e.data.output || "(tidak ada output)" });
      } else {
        resolve({ ok: false, output: e.data.error || "Error tidak dikenal" });
      }
    };

    w.addEventListener("message", handler);
    w.postMessage({ id, type: "run", code });
  });
}
