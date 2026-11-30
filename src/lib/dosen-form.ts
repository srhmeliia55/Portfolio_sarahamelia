/**
 * Pembacaan & validasi payload form dosen (multipart/form-data).
 * Dipakai oleh route handler POST dan PUT.
 */

import {
  ALLOWED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  validateDosen,
  type DosenErrors,
} from "./dosen";

export type DosenFormValues = {
  nidn: string;
  nama: string;
  email: string;
  /** true bila pengguna menekan "Hapus foto" saat mengedit. */
  removePhoto: boolean;
};

export type DosenFormParse = {
  values: DosenFormValues;
  /** File baru yang perlu disimpan, null bila tidak ada upload. */
  photo: File | null;
  errors: DosenErrors;
};

export async function readDosenForm(request: Request): Promise<DosenFormParse> {
  const form = await request.formData();

  const values: DosenFormValues = {
    nidn: String(form.get("nidn") ?? "").trim(),
    nama: String(form.get("nama") ?? "").trim(),
    email: String(form.get("email") ?? "").trim().toLowerCase(),
    removePhoto: String(form.get("removePhoto") ?? "") === "true",
  };

  const errors = validateDosen(values);

  const raw = form.get("foto");
  let photo: File | null = null;

  if (raw instanceof File && raw.size > 0) {
    if (raw.size > MAX_PHOTO_BYTES) {
      errors.foto = "Ukuran foto maksimal 2 MB.";
    } else if (!ALLOWED_PHOTO_TYPES[raw.type]) {
      errors.foto = "Format foto harus JPG, PNG, WEBP, atau GIF.";
    } else {
      photo = raw;
    }
  }

  return { values, photo, errors };
}

export function hasErrors(errors: DosenErrors): boolean {
  return Object.keys(errors).length > 0;
}
