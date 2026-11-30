"use client";

/* eslint-disable @next/next/no-img-element */

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useLenis } from "lenis/react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ALLOWED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  initialsOf,
  validateDosen,
  type Dosen,
  type DosenErrors,
} from "@/lib/dosen";
import { cn } from "@/lib/cn";
import { EASE_OUT } from "@/lib/motion";

/* ================================================================== */
/*  Tipe lokal                                                         */
/* ================================================================== */

type Toast = { tone: "success" | "error"; text: string } | null;

type ApiBody = {
  data?: Dosen;
  message?: string;
  errors?: DosenErrors;
};

/* ================================================================== */
/*  Komponen kecil                                                     */
/* ================================================================== */

function DosenAvatar({
  dosen,
  className,
}: {
  dosen: Pick<Dosen, "nama" | "foto">;
  className?: string;
}) {
  if (dosen.foto) {
    return (
      <img
        src={dosen.foto}
        alt={`Foto ${dosen.nama}`}
        loading="lazy"
        className={cn("size-14 shrink-0 rounded-2xl object-cover ring-1 ring-hairline", className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 font-display text-[15px] font-bold text-white shadow-[0_8px_24px_-12px_rgba(167,139,250,0.9)]",
        className,
      )}
    >
      {initialsOf(dosen.nama)}
    </span>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink-3"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-[11.5px] text-rose-400">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11.5px] text-ink-4">{hint}</p>
      ) : null}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-hairline bg-elevated px-3.5 py-2.5 text-[13.5px] text-ink placeholder:text-ink-4 transition focus:border-violet-400/60 focus:bg-elevated-2 focus:outline-none";

/* ================================================================== */
/*  Dialog form tambah / edit                                          */
/* ================================================================== */

function DosenFormDialog({
  open,
  initial,
  onClose,
  onSaved,
}: {
  open: boolean;
  initial: Dosen | null;
  onClose: () => void;
  onSaved: (message: string, dosen: Dosen) => void;
}) {
  const uid = useId();
  const lenis = useLenis();

  const [nidn, setNidn] = useState(initial?.nidn ?? "");
  const [nama, setNama] = useState(initial?.nama ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [errors, setErrors] = useState<DosenErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const shownPhoto = file ? previewUrl : removePhoto ? null : initial?.foto ?? null;

  /* Kunci gulir halaman selama dialog terbuka. */
  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previous;
      lenis?.start();
    };
  }, [open, lenis]);

  /* Tombol Esc menutup dialog. */
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, saving, onClose]);

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0] ?? null;
    event.target.value = "";

    if (!picked) return;

    if (!ALLOWED_PHOTO_TYPES[picked.type]) {
      setErrors((prev) => ({ ...prev, foto: "Format foto harus JPG, PNG, WEBP, atau GIF." }));
      return;
    }
    if (picked.size > MAX_PHOTO_BYTES) {
      setErrors((prev) => ({ ...prev, foto: "Ukuran foto maksimal 2 MB." }));
      return;
    }

    setErrors((prev) => ({ ...prev, foto: undefined }));
    setFile(picked);
    setRemovePhoto(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const nextErrors = validateDosen({ nidn: nidn.trim(), nama: nama.trim(), email: email.trim() });
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setMessage("Periksa kembali data yang diisi.");
      return;
    }

    setSaving(true);
    setErrors({});
    setMessage(null);

    const body = new FormData();
    body.set("nidn", nidn.trim());
    body.set("nama", nama.trim());
    body.set("email", email.trim());
    if (file) body.set("foto", file);
    if (removePhoto) body.set("removePhoto", "true");

    try {
      const response = await fetch(initial ? `/api/dosen/${initial.id}` : "/api/dosen", {
        method: initial ? "PUT" : "POST",
        body,
      });
      const payload = (await response.json().catch(() => null)) as ApiBody | null;

      if (!response.ok || !payload?.data) {
        setErrors(payload?.errors ?? {});
        setMessage(payload?.message ?? "Gagal menyimpan data. Coba lagi.");
        return;
      }

      onSaved(initial ? "Data dosen berhasil diperbarui." : "Dosen baru berhasil ditambahkan.", payload.data);
    } catch {
      setMessage("Tidak dapat menghubungi server. Periksa koneksi Anda.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto p-4 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          data-lenis-prevent
        >
          <div
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => {
              if (!saving) onClose();
            }}
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${uid}-title`}
            initial={{ opacity: 0, y: 26, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.32, ease: EASE_OUT }}
            className="relative my-auto w-full max-w-lg rounded-3xl border border-hairline bg-canvas-2 p-6 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.6)] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-accent">
                  {initial ? "Ubah data" : "Data baru"}
                </p>
                <h2
                  id={`${uid}-title`}
                  className="mt-2 font-display text-xl font-semibold tracking-tight text-ink"
                >
                  {initial ? "Edit Dosen" : "Tambah Dosen"}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                aria-label="Tutup dialog"
                className="grid size-9 place-items-center rounded-xl border border-hairline bg-elevated text-ink-3 transition hover:text-ink disabled:opacity-50"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
              {/* Foto */}
              <div className="flex items-center gap-4 rounded-2xl border border-hairline bg-elevated/60 p-3.5">
                {shownPhoto ? (
                  <img
                    src={shownPhoto}
                    alt="Pratinjau foto dosen"
                    className="size-16 shrink-0 rounded-2xl object-cover ring-1 ring-hairline"
                  />
                ) : (
                  <span className="grid size-16 shrink-0 place-items-center rounded-2xl border border-dashed border-hairline-2 bg-elevated text-ink-4">
                    <ImagePlus className="size-6" />
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-semibold text-ink">Foto dosen</p>
                  <p className="mt-0.5 truncate text-[11.5px] text-ink-4">
                    {file ? file.name : "JPG, PNG, WEBP, atau GIF · maks 2 MB"}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated-2 px-3 py-1.5 text-[11.5px] font-semibold text-ink-2 transition hover:border-violet-400/40 hover:text-ink"
                    >
                      <Upload className="size-3.5" />
                      {shownPhoto ? "Ganti" : "Unggah"}
                    </button>

                    {shownPhoto ? (
                      <button
                        type="button"
                        onClick={() => {
                          setFile(null);
                          setRemovePhoto(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-3 py-1.5 text-[11.5px] font-medium text-ink-3 transition hover:border-rose-400/40 hover:text-rose-400"
                      >
                        <Trash2 className="size-3.5" />
                        Hapus
                      </button>
                    ) : null}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleFile}
                    className="hidden"
                  />
                </div>
              </div>

              {errors.foto ? (
                <p className="-mt-2 text-[11.5px] text-rose-400">{errors.foto}</p>
              ) : null}

              <Field id={`${uid}-nidn`} label="NIDN" error={errors.nidn} hint="6–20 digit angka.">
                <input
                  id={`${uid}-nidn`}
                  name="nidn"
                  value={nidn}
                  onChange={(event) => setNidn(event.target.value)}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0012345678"
                  aria-invalid={Boolean(errors.nidn)}
                  aria-describedby={errors.nidn ? `${uid}-nidn-error` : undefined}
                  className={cn(inputClass, "font-mono tracking-[0.06em]", errors.nidn && "border-rose-400/60")}
                  autoFocus
                />
              </Field>

              <Field id={`${uid}-nama`} label="Nama lengkap" error={errors.nama}>
                <input
                  id={`${uid}-nama`}
                  name="nama"
                  value={nama}
                  onChange={(event) => setNama(event.target.value)}
                  autoComplete="name"
                  placeholder="Dr. Budi Santoso, M.Kom."
                  aria-invalid={Boolean(errors.nama)}
                  aria-describedby={errors.nama ? `${uid}-nama-error` : undefined}
                  className={cn(inputClass, errors.nama && "border-rose-400/60")}
                />
              </Field>

              <Field id={`${uid}-email`} label="Email" error={errors.email}>
                <input
                  id={`${uid}-email`}
                  name="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  placeholder="budi@kampus.ac.id"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? `${uid}-email-error` : undefined}
                  className={cn(inputClass, errors.email && "border-rose-400/60")}
                />
              </Field>

              {message ? (
                <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-[12.5px] text-rose-300">
                  {message}
                </p>
              ) : null}

              <div className="mt-1 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="rounded-full border border-hairline bg-elevated px-4 py-2.5 text-[13px] font-medium text-ink-2 transition hover:text-ink disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-2.5 text-[13px] font-semibold text-white shadow-[0_10px_30px_-12px_rgba(192,38,211,0.9)] transition hover:brightness-110 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                  {saving ? "Menyimpan…" : initial ? "Simpan perubahan" : "Simpan data"}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/* ================================================================== */
/*  Dialog konfirmasi hapus                                            */
/* ================================================================== */

function DeleteDialog({
  dosen,
  busy,
  onCancel,
  onConfirm,
}: {
  dosen: Dosen | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AnimatePresence>
      {dosen ? (
        <motion.div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => {
              if (!busy) onCancel();
            }}
            aria-hidden="true"
          />

          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-dosen-title"
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: EASE_OUT }}
            className="relative w-full max-w-sm rounded-3xl border border-hairline bg-canvas-2 p-6 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.6)]"
          >
            <span className="grid size-11 place-items-center rounded-2xl border border-rose-400/30 bg-rose-500/10 text-rose-400">
              <AlertTriangle className="size-5" />
            </span>

            <h2
              id="delete-dosen-title"
              className="mt-4 font-display text-lg font-semibold tracking-tight text-ink"
            >
              Hapus data dosen?
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-3">
              <span className="font-semibold text-ink">{dosen.nama}</span> ({dosen.nidn}) akan
              dihapus permanen, termasuk fotonya. Tindakan ini tidak bisa dibatalkan.
            </p>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="rounded-full border border-hairline bg-elevated px-4 py-2.5 text-[13px] font-medium text-ink-2 transition hover:text-ink disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-rose-600 disabled:opacity-60"
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                {busy ? "Menghapus…" : "Hapus"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/* ================================================================== */
/*  Komponen utama                                                     */
/* ================================================================== */

export function DosenCrud({ initialItems }: { initialItems: Dosen[] }) {
  const [items, setItems] = useState<Dosen[]>(initialItems);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Dosen | null>(null);

  const [pendingDelete, setPendingDelete] = useState<Dosen | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState<Toast>(null);

  /**
   * Mengambil ulang data dari API (dipakai tombol "Coba lagi").
   * Data awal sudah dikirim server lewat `initialItems`.
   */
  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch("/api/dosen", { cache: "no-store" });
      const payload = (await response.json().catch(() => null)) as { data?: Dosen[]; message?: string } | null;

      if (!response.ok || !payload?.data) {
        throw new Error(payload?.message ?? "Gagal memuat data dosen.");
      }

      setItems(payload.data);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Gagal memuat data dosen.");
    } finally {
      setLoading(false);
    }
  }, []);

  /* Toast hilang otomatis. */
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return items;
    return items.filter(
      (item) =>
        item.nama.toLowerCase().includes(keyword) ||
        item.nidn.toLowerCase().includes(keyword) ||
        item.email.toLowerCase().includes(keyword),
    );
  }, [items, query]);

  const withPhoto = useMemo(() => items.filter((item) => item.foto).length, [items]);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(dosen: Dosen) {
    setEditing(dosen);
    setFormOpen(true);
  }

  function handleSaved(message: string, dosen: Dosen) {
    setItems((prev) => {
      const exists = prev.some((item) => item.id === dosen.id);
      if (exists) return prev.map((item) => (item.id === dosen.id ? dosen : item));
      return [dosen, ...prev];
    });
    setFormOpen(false);
    setEditing(null);
    setToast({ tone: "success", text: message });
  }

  async function confirmDelete() {
    if (!pendingDelete) return;

    setDeleting(true);
    try {
      const response = await fetch(`/api/dosen/${pendingDelete.id}`, { method: "DELETE" });
      const payload = (await response.json().catch(() => null)) as { message?: string } | null;

      if (!response.ok) {
        throw new Error(payload?.message ?? "Gagal menghapus data dosen.");
      }

      setItems((prev) => prev.filter((item) => item.id !== pendingDelete.id));
      setToast({ tone: "success", text: `Data ${pendingDelete.nama} berhasil dihapus.` });
      setPendingDelete(null);
    } catch (error) {
      setToast({
        tone: "error",
        text: error instanceof Error ? error.message : "Gagal menghapus data dosen.",
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="relative">
      {/* Ringkasan */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-[11.5px] font-medium text-ink-3">
          <Users className="size-3.5 text-accent" />
          {items.length} dosen terdaftar
        </span>
        <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-[11.5px] font-medium text-ink-3">
          <ImagePlus className="size-3.5 text-accent-2" />
          {withPhoto} dengan foto
        </span>
      </div>

      {/* Toolbar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-4" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama, NIDN, atau email…"
            aria-label="Cari dosen"
            className="w-full rounded-full border border-hairline bg-elevated py-2.5 pl-10 pr-10 text-[13px] text-ink placeholder:text-ink-4 transition focus:border-violet-400/60 focus:bg-elevated-2 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-ink-4 transition hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-2.5 text-[13px] font-semibold text-white shadow-[0_10px_30px_-12px_rgba(192,38,211,0.9)] transition hover:brightness-110"
        >
          <Plus className="size-4" />
          Tambah Dosen
        </button>
      </div>

      {/* Konten */}
      <div className="mt-6">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="h-[148px] animate-pulse rounded-3xl border border-hairline bg-card"
              />
            ))}
          </div>
        ) : loadError ? (
          <div className="rounded-3xl border border-rose-400/30 bg-rose-500/5 p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-rose-400" />
              <div>
                <p className="font-display text-[15px] font-semibold text-ink">
                  Data gagal dimuat
                </p>
                <p className="mt-1 text-[13px] text-ink-3">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void reload()}
                  className="mt-4 inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-4 py-2 text-[12.5px] font-medium text-ink-2 transition hover:text-ink"
                >
                  <RefreshCw className="size-3.5" />
                  Coba lagi
                </button>
              </div>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-hairline bg-card/50 px-6 py-14 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl border border-hairline bg-elevated text-ink-4">
              <UserRound className="size-5" />
            </span>
            <p className="mt-4 font-display text-[15px] font-semibold text-ink">
              {items.length === 0 ? "Belum ada data dosen" : "Tidak ada hasil"}
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-4">
              {items.length === 0
                ? "Tambahkan dosen pertama dengan tombol di atas. NIDN, nama, email, dan foto bisa diisi kapan saja."
                : `Tidak ada data yang cocok dengan “${query}”. Coba kata kunci lain.`}
            </p>
            {items.length === 0 ? (
              <button
                type="button"
                onClick={openCreate}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-2.5 text-[13px] font-semibold text-white transition hover:brightness-110"
              >
                <Plus className="size-4" />
                Tambah Dosen
              </button>
            ) : null}
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((dosen) => (
              <motion.li
                key={dosen.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
                className="group flex flex-col rounded-3xl border border-hairline bg-card p-5 transition-colors duration-300 hover:border-violet-400/35 hover:bg-elevated"
              >
                <div className="flex items-start gap-3.5">
                  <DosenAvatar dosen={dosen} />

                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
                      NIDN {dosen.nidn}
                    </span>
                    <h3 className="mt-1 truncate font-display text-[15px] font-semibold tracking-tight text-ink">
                      {dosen.nama}
                    </h3>
                    <a
                      href={`mailto:${dosen.email}`}
                      className="mt-1 flex items-center gap-1.5 text-[12px] text-ink-3 transition hover:text-accent"
                    >
                      <Mail className="size-3 shrink-0" />
                      <span className="truncate">{dosen.email}</span>
                    </a>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-hairline pt-4">
                  <button
                    type="button"
                    onClick={() => openEdit(dosen)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-[12px] font-semibold text-ink-2 transition hover:border-violet-400/40 hover:text-ink"
                  >
                    <Pencil className="size-3.5" />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => setPendingDelete(dosen)}
                    aria-label={`Hapus ${dosen.nama}`}
                    className="grid size-8 place-items-center rounded-full border border-hairline bg-elevated text-ink-4 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-400"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </div>

      {/* Dialog */}
      <DosenFormDialog
        /* Key berubah setiap kali dialog dibuka agar isian selalu segar. */
        key={formOpen ? (editing?.id ?? "create") : "closed"}
        open={formOpen}
        initial={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSaved={handleSaved}
      />

      <DeleteDialog
        dosen={pendingDelete}
        busy={deleting}
        onCancel={() => {
          if (!deleting) setPendingDelete(null);
        }}
        onConfirm={() => void confirmDelete()}
      />

      {/* Toast */}
      <AnimatePresence>
        {toast ? (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.28, ease: EASE_OUT }}
            className={cn(
              "fixed bottom-24 left-1/2 z-[130] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-start gap-2.5 rounded-2xl border px-4 py-3 text-[12.5px] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.55)] backdrop-blur-md lg:bottom-8",
              toast.tone === "success"
                ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                : "border-rose-400/30 bg-rose-500/10 text-rose-200",
            )}
          >
            {toast.tone === "success" ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            ) : (
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            )}
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Tutup notifikasi"
              className="grid size-5 shrink-0 place-items-center rounded-full opacity-70 transition hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
