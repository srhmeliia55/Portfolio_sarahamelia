import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft, Database, GraduationCap } from "lucide-react";
import { Footer } from "@/components/layout/footer";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Navbar } from "@/components/layout/navbar";
import { Container, Eyebrow } from "@/components/ui/section";
import { DosenCrud } from "@/components/uts/dosen-crud";
import { listDosen } from "@/lib/dosen-store";

export const metadata: Metadata = {
  title: "UTS — CRUD Data Dosen",
  description:
    "Aplikasi CRUD data dosen untuk UTS: tambah, cari, ubah, dan hapus data dosen lengkap dengan NIDN, nama, email, dan foto.",
  alternates: {
    canonical: "/uts",
  },
  openGraph: {
    title: "UTS — CRUD Data Dosen",
    description:
      "Aplikasi CRUD data dosen untuk UTS: tambah, cari, ubah, dan hapus data dosen lengkap dengan NIDN, nama, email, dan foto.",
    url: "/uts",
    type: "website",
  },
  robots: {
    index: false,
    follow: true,
  },
};

/** Placeholder selama data dosen dimuat di server. */
function DosenSkeleton() {
  return (
    <div>
      <div className="flex flex-wrap gap-2" aria-hidden="true">
        <span className="h-7 w-36 animate-pulse rounded-full border border-hairline bg-elevated" />
        <span className="h-7 w-32 animate-pulse rounded-full border border-hairline bg-elevated" />
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="h-10 w-full animate-pulse rounded-full border border-hairline bg-elevated sm:max-w-sm" />
        <span className="h-10 w-40 shrink-0 animate-pulse rounded-full border border-hairline bg-elevated" />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="h-[148px] animate-pulse rounded-3xl border border-hairline bg-card"
          />
        ))}
      </div>
    </div>
  );
}

/** Membaca data dosen saat request (bukan saat build). */
async function DosenData() {
  await connection();
  const initialItems = await listDosen();

  return <DosenCrud initialItems={initialItems} />;
}

export default function UtsPage() {
  return (
    <>
      <Navbar activeId="uts" />
      <MobileNav activeId="uts" />

      <main className="relative pb-24 pt-28 sm:pt-32">
        {/* Aksen latar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] overflow-hidden"
        >
          <div className="absolute left-1/2 top-[-160px] size-[520px] -translate-x-1/2 rounded-full bg-violet-500/15 blur-[120px] dark:bg-violet-600/25" />
          <div className="absolute right-0 top-10 size-[320px] rounded-full bg-cyan-400/10 blur-[110px] dark:bg-cyan-500/15" />
          <div className="absolute inset-0 bg-grid opacity-40" />
        </div>

        <Container>
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[12px] text-ink-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 transition hover:text-accent"
            >
              <ArrowLeft className="size-3.5" />
              Beranda
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-ink-3">UTS</span>
          </nav>

          {/* Judul */}
          <header className="mt-6 max-w-2xl">
            <Eyebrow>
              <GraduationCap className="size-3.5" aria-hidden="true" />
              UTS · Pemrograman Web
            </Eyebrow>

            <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight text-balance text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
              CRUD <span className="text-gradient">Data Dosen</span>
            </h1>

            <p className="mt-4 text-[15px] leading-relaxed text-ink-3">
              Kelola data dosen lengkap dengan <strong className="font-semibold text-ink-2">NIDN</strong>,{" "}
              <strong className="font-semibold text-ink-2">nama</strong>,{" "}
              <strong className="font-semibold text-ink-2">email</strong>, dan{" "}
              <strong className="font-semibold text-ink-2">foto</strong>. Tambah data baru, cari,
              ubah, lalu hapus — semuanya dari satu halaman.
            </p>
          </header>

          {/* Aplikasi */}
          <div className="mt-10">
            <Suspense fallback={<DosenSkeleton />}>
              <DosenData />
            </Suspense>
          </div>

          {/* Catatan teknis */}
          <div className="mt-10 flex flex-col gap-2 rounded-2xl border border-hairline bg-card/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-[12px] text-ink-4">
              <Database className="size-3.5 shrink-0 text-accent" aria-hidden="true" />
              Data disimpan di{" "}
              <code className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[11px] text-ink-3">
                data/dosen.json
              </code>{" "}
              · foto di{" "}
              <code className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[11px] text-ink-3">
                public/uploads/dosen
              </code>
            </p>
            <span className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-4">
              Next.js · API Route · JSON
            </span>
          </div>
        </Container>
      </main>

      <Footer />
    </>
  );
}
