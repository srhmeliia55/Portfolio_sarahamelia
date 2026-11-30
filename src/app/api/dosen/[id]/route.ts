import { NextResponse } from "next/server";
import { hasErrors, readDosenForm } from "@/lib/dosen-form";
import {
  deleteDosen,
  DosenConflictError,
  DosenNotFoundError,
  getDosen,
  removePhoto,
  savePhoto,
  updateDosen,
} from "@/lib/dosen-store";

type RouteParams = { params: Promise<{ id: string }> };

/** GET /api/dosen/:id — detail satu dosen. */
export async function GET(_request: Request, { params }: RouteParams) {
  const { id } = await params;

  try {
    const dosen = await getDosen(id);
    if (!dosen) {
      return NextResponse.json(
        { message: "Data dosen tidak ditemukan." },
        { status: 404 },
      );
    }
    return NextResponse.json({ data: dosen });
  } catch (error) {
    console.error("[GET /api/dosen/:id]", error);
    return NextResponse.json(
      { message: "Gagal membaca data dosen." },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/dosen/:id — perbarui data dosen (multipart/form-data).
 * Kirim `removePhoto=true` untuk menghapus foto tanpa mengunggah yang baru.
 */
export async function PUT(request: Request, { params }: RouteParams) {
  const { id } = await params;

  let parsed;
  try {
    parsed = await readDosenForm(request);
  } catch {
    return NextResponse.json(
      { message: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  if (hasErrors(parsed.errors)) {
    return NextResponse.json(
      { message: "Periksa kembali data yang diisi.", errors: parsed.errors },
      { status: 422 },
    );
  }

  let existing;
  try {
    existing = await getDosen(id);
  } catch (error) {
    console.error("[PUT /api/dosen/:id] read", error);
    return NextResponse.json(
      { message: "Gagal membaca data dosen." },
      { status: 500 },
    );
  }

  if (!existing) {
    return NextResponse.json(
      { message: "Data dosen tidak ditemukan." },
      { status: 404 },
    );
  }

  let newPhotoUrl: string | null = null;

  try {
    if (parsed.photo) {
      newPhotoUrl = await savePhoto(parsed.photo);
    }

    const foto = newPhotoUrl ?? (parsed.values.removePhoto ? null : existing.foto);

    const dosen = await updateDosen(id, {
      nidn: parsed.values.nidn,
      nama: parsed.values.nama,
      email: parsed.values.email,
      foto,
    });

    // Bersihkan file lama hanya setelah data tersimpan.
    if (existing.foto && existing.foto !== dosen.foto) {
      await removePhoto(existing.foto);
    }

    return NextResponse.json({ data: dosen });
  } catch (error) {
    if (newPhotoUrl) await removePhoto(newPhotoUrl);

    if (error instanceof DosenConflictError) {
      return NextResponse.json(
        {
          message: error.message,
          errors: { [error.field]: error.message },
        },
        { status: 409 },
      );
    }

    if (error instanceof DosenNotFoundError) {
      return NextResponse.json({ message: error.message }, { status: 404 });
    }

    console.error("[PUT /api/dosen/:id]", error);
    return NextResponse.json(
      { message: "Gagal memperbarui data dosen." },
      { status: 500 },
    );
  }
}

/** DELETE /api/dosen/:id — hapus dosen beserta fotonya. */
export async function DELETE(_request: Request, { params }: RouteParams) {
  const { id } = await params;

  try {
    const removed = await deleteDosen(id);
    await removePhoto(removed.foto);

    return NextResponse.json({ data: { id: removed.id } });
  } catch (error) {
    if (error instanceof DosenNotFoundError) {
      return NextResponse.json({ message: error.message }, { status: 404 });
    }

    console.error("[DELETE /api/dosen/:id]", error);
    return NextResponse.json(
      { message: "Gagal menghapus data dosen." },
      { status: 500 },
    );
  }
}
