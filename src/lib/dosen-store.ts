/**
 * =====================================================================
 *  PENYIMPANAN DATA DOSEN (SERVER ONLY)
 * =====================================================================
 *  Data disimpan di `data/dosen.json`, foto di `public/uploads/dosen`.
 *  Tidak butuh database — cukup untuk demo UTS.
 *
 *  Catatan:
 *   - Jangan import file ini dari komponen client.
 *   - Penulisan diserialkan lewat satu antrean agar dua request yang
 *     datang bersamaan tidak saling menimpa file.
 * =====================================================================
 */

import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import {
  ALLOWED_PHOTO_TYPES,
  sortDosen,
  type Dosen,
  type DosenDraft,
} from "./dosen";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "dosen.json");

const PHOTO_DIR = path.join(process.cwd(), "public", "uploads", "dosen");
export const PHOTO_URL_PREFIX = "/uploads/dosen/";

/* ------------------------------------------------------------------ */
/* Error yang bisa dipetakan ke response HTTP                          */
/* ------------------------------------------------------------------ */

export class DosenConflictError extends Error {
  field: "nidn" | "email";

  constructor(field: "nidn" | "email") {
    super(
      field === "nidn"
        ? "NIDN sudah terdaftar. Gunakan NIDN lain."
        : "Email sudah dipakai dosen lain.",
    );
    this.name = "DosenConflictError";
    this.field = field;
  }
}

export class DosenNotFoundError extends Error {
  constructor() {
    super("Data dosen tidak ditemukan.");
    this.name = "DosenNotFoundError";
  }
}

/* ------------------------------------------------------------------ */
/* Baca / tulis file JSON                                              */
/* ------------------------------------------------------------------ */

async function readAll(): Promise<Dosen[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Dosen[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

/** Tulis atomik: tulis ke file sementara lalu rename. */
async function writeAll(items: Dosen[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temp = `${DATA_FILE}.${process.pid}.tmp`;
  await fs.writeFile(temp, `${JSON.stringify(items, null, 2)}\n`, "utf8");
  await fs.rename(temp, DATA_FILE);
}

/* Antrean sederhana agar operasi tulis tidak balapan. */
let queue: Promise<unknown> = Promise.resolve();

function withLock<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

/* ------------------------------------------------------------------ */
/* Foto                                                               */
/* ------------------------------------------------------------------ */

/** Simpan file foto ke `public/uploads/dosen`, kembalikan URL publiknya. */
export async function savePhoto(file: File): Promise<string> {
  const ext = ALLOWED_PHOTO_TYPES[file.type];
  if (!ext) {
    throw new Error("Format foto tidak didukung.");
  }

  await fs.mkdir(PHOTO_DIR, { recursive: true });

  const fileName = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(PHOTO_DIR, fileName), buffer);

  return `${PHOTO_URL_PREFIX}${fileName}`;
}

/** Hapus file foto lama. Aman bila file sudah tidak ada. */
export async function removePhoto(url: string | null | undefined): Promise<void> {
  if (!url || !url.startsWith(PHOTO_URL_PREFIX)) return;

  const fileName = path.basename(url);
  if (!fileName || fileName === "." || fileName === "..") return;

  try {
    await fs.unlink(path.join(PHOTO_DIR, fileName));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

/* ------------------------------------------------------------------ */
/* CRUD                                                               */
/* ------------------------------------------------------------------ */

export async function listDosen(): Promise<Dosen[]> {
  return sortDosen(await readAll());
}

export async function getDosen(id: string): Promise<Dosen | null> {
  const items = await readAll();
  return items.find((item) => item.id === id) ?? null;
}

export async function createDosen(draft: DosenDraft): Promise<Dosen> {
  return withLock(async () => {
    const items = await readAll();

    if (items.some((item) => item.nidn === draft.nidn)) {
      throw new DosenConflictError("nidn");
    }
    if (items.some((item) => item.email.toLowerCase() === draft.email.toLowerCase())) {
      throw new DosenConflictError("email");
    }

    const now = new Date().toISOString();
    const dosen: Dosen = {
      id: randomUUID(),
      nidn: draft.nidn,
      nama: draft.nama,
      email: draft.email,
      foto: draft.foto,
      createdAt: now,
      updatedAt: now,
    };

    await writeAll([...items, dosen]);
    return dosen;
  });
}

export async function updateDosen(id: string, draft: DosenDraft): Promise<Dosen> {
  return withLock(async () => {
    const items = await readAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) throw new DosenNotFoundError();

    if (items.some((item) => item.id !== id && item.nidn === draft.nidn)) {
      throw new DosenConflictError("nidn");
    }
    if (
      items.some(
        (item) => item.id !== id && item.email.toLowerCase() === draft.email.toLowerCase(),
      )
    ) {
      throw new DosenConflictError("email");
    }

    const updated: Dosen = {
      ...items[index],
      nidn: draft.nidn,
      nama: draft.nama,
      email: draft.email,
      foto: draft.foto,
      updatedAt: new Date().toISOString(),
    };

    const next = [...items];
    next[index] = updated;
    await writeAll(next);
    return updated;
  });
}

export async function deleteDosen(id: string): Promise<Dosen> {
  return withLock(async () => {
    const items = await readAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) throw new DosenNotFoundError();

    const [removed] = items.splice(index, 1);
    await writeAll(items);
    return removed;
  });
}
