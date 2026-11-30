import { NextResponse } from "next/server";
import { hasErrors, readDosenForm } from "@/lib/dosen-form";
import {
  createDosen,
  DosenConflictError,
  listDosen,
  removePhoto,
  savePhoto,
} from "@/lib/dosen-store";

/**
 * GET /api/dosen — daftar seluruh dosen (terbaru lebih dulu).
 */
export async function GET() {
  try {
    const data = await listDosen();
    return NextResponse.json({ data });
  } catch (error) {
    console.error("[GET /api/dosen]", error);
    return NextResponse.json(
      { message: "Gagal membaca data dosen." },
      { status: 500 },
    );
  }
}

/**
 * POST /api/dosen — tambah dosen baru (multipart/form-data).
 * Field: nidn, nama, email, foto (opsional).
 */
export async function POST(request: Request) {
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

  let photoUrl: string | null = null;

  try {
    if (parsed.photo) {
      photoUrl = await savePhoto(parsed.photo);
    }

    const dosen = await createDosen({
      ...parsed.values,
      foto: photoUrl,
    });

    return NextResponse.json({ data: dosen }, { status: 201 });
  } catch (error) {
    if (photoUrl) await removePhoto(photoUrl);

    if (error instanceof DosenConflictError) {
      return NextResponse.json(
        {
          message: error.message,
          errors: { [error.field]: error.message },
        },
        { status: 409 },
      );
    }

    console.error("[POST /api/dosen]", error);
    return NextResponse.json(
      { message: "Gagal menyimpan data dosen." },
      { status: 500 },
    );
  }
}
