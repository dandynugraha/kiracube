// Helper prefix basePath untuk aset di /public (img src biasa tidak otomatis kena basePath).
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function asset(path: string): string {
  return `${BASE_PATH}${path}`;
}
