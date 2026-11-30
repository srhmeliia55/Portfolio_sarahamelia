/**
 * =====================================================================
 *  TIPE & VALIDASI DATA DOSEN
 * =====================================================================
 *  File ini aman dipakai di client maupun server (tidak menyentuh `fs`).
 *  Penyimpanan ada di `src/lib/dosen-store.ts`.
 * =====================================================================
 */

export type Dosen = {
  id: string;
  nidn: string;
  nama: string;
  email: string;
  /** URL foto, mis. `/uploads/dosen/1712345678-ab12cd34.jpg`. Null bila kosong. */
  foto: string | null;
  /** ISO date string. */
  createdAt: string;
  updatedAt: string;
};

/** Data yang dikirim dari form (tanpa id & timestamp). */
export type DosenDraft = {
  nidn: string;
  nama: string;
  email: string;
  foto: string | null;
};

export type DosenField = "nidn" | "nama" | "email" | "foto";

export type DosenErrors = Partial<Record<DosenField, string>>;

/** NIDN: 6–20 digit angka. */
export const NIDN_PATTERN = /^\d{6,20}$/;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB

export const ALLOWED_PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Validasi kolom teks. Foto divalidasi terpisah (butuh objek File). */
export function validateDosen(values: {
  nidn: string;
  nama: string;
  email: string;
}): DosenErrors {
  const errors: DosenErrors = {};

  if (!values.nidn) {
    errors.nidn = "NIDN wajib diisi.";
  } else if (!NIDN_PATTERN.test(values.nidn)) {
    errors.nidn = "NIDN harus berupa 6–20 digit angka.";
  }

  if (!values.nama) {
    errors.nama = "Nama wajib diisi.";
  } else if (values.nama.length < 3) {
    errors.nama = "Nama minimal 3 karakter.";
  } else if (values.nama.length > 80) {
    errors.nama = "Nama maksimal 80 karakter.";
  }

  if (!values.email) {
    errors.email = "Email wajib diisi.";
  } else if (values.email.length > 120) {
    errors.email = "Email maksimal 120 karakter.";
  } else if (!EMAIL_PATTERN.test(values.email)) {
    errors.email = "Format email tidak valid.";
  }

  return errors;
}

/** Inisial untuk avatar pengganti saat foto kosong. */
export function initialsOf(nama: string): string {
  const parts = nama.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Urutkan data terbaru lebih dulu. */
export function sortDosen(items: Dosen[]): Dosen[] {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
