# SuperTim — Screening Pelamar Kerja (Inpack Solution)

Web app screening pelamar kerja, cara Zettbos: **Next.js + TypeScript + Tailwind**,
**Neon Postgres (Singapore) + Drizzle ORM**, **GitHub + Vercel**.

Repo: `lamarin-inpack` • Domain: `lamarin-inpack.vercel.app` (dicek 30 Nov 2026:
belum ada web aktif, kemungkinan tersedia — pastikan saat `vercel link`).

## Menu

1. **Dashboard Eksekutif** (`/`) — campaign terbaru, total pelamar, pelamar baru
   harian, corong rekrutmen, daftar menunggu terlalu lama, target vs terisi,
   platform & alasan gugur.
2. **Data Seluruh Pelamar** (`/pelamar`) — kartu pelamar, cari + filter,
   klik kartu → detail (`/pelamar/[id]`): umur, domisili, checklist persyaratan,
   campaign + sumber, tombol Buka CV, keputusan Lanjut / Cadangan / Tidak Dilanjutkan.
3. **Screening** (`/screening`) — antrean kandidat lanjutan, checklist Tes WA,
   tombol Chat WhatsApp (wa.me) dengan sapaan Ifa terisi otomatis, tombol Buka CV
   dan Buka Surat Lamaran dari Drive, Catat Hasil Tes.

## Data

- Sumber: Google Form “Lamaran Inpack Solution - SuperTim”
  (ID `1tNYhdPKBWyThXnmhrQ9wT0D3r00EUE6O5pRQahmKHls`)
  → Sheet baru “SuperTim - Lamaran Inpack Solution”
  (ID `1hVlzQHxv76k6yPF1tvnn3uC7RvqXy-Eit9ezVoAeQw0`).
- Seed lokal: `src/db/applicants.json` — 29 pelamar asli dari Sheet
  (Form Responses 1, baris 2–30), campaign CMP-202611-001.
- Tanpa `DATABASE_URL`, aplikasi memakai data seed sehingga `npm run build`
  tetap berhasil. Keputusan HRD dan hasil Tes WA di mode seed disimpan
  di localStorage perangkat; bila `DATABASE_URL` terisi, keduanya disimpan
  ke database Neon lewat Server Action (`src/app/actions.ts`) — halaman
  dimuat dinamis dari database (`loadApplicants`), jadi keputusan Ifa
  langsung terlihat di perangkat Amir, dan sebaliknya.
- WA Bisnis: +6289671712020, admin Ifa.
  Sapaan: “Halo, Saya Ifa Admin dari Inpack Solution.”
- Drive CV & lamaran: folder “SuperTim - CV & Lamaran”
  (ID `1qQWLXg5KFiILNApjWedeRmpchPo0basQ`) di dalam folder SOBAT AI.

## Jalankan lokal

```bash
npm install
cp .env.example .env.local   # isi DATABASE_URL Neon bila ada; kosong pun bisa build
npm run dev                  # http://localhost:3000
npm run build
```

## Database (Neon, migrasi — bukan push --force)

```bash
npx drizzle-kit generate   # hasilkan migrasi di ./drizzle
npx drizzle-kit migrate    # terapkan migrasi ke Neon
npm run db:seed            # isi campaign + 29 pelamar
```

`npm run build` TIDAK menjalankan migrasi. Jangan pernah memakai
`drizzle-kit push --force` di build untuk data pelamar sungguhan.

Catatan: `drizzle-kit migrate` dengan driver HTTP `@neondatabase/serverless`
keluar kode 0 tapi diam-diam TIDAK membuat tabel. Bila itu terjadi,
terapkan file SQL di `./drizzle` secara manual lewat HTTP driver, lalu isi
baris jurnal `drizzle.__drizzle_migrations` (hash = sha256 isi file SQL).

## Deploy (Zettbos, lihat DEPLOY_CHECKLIST.md)

```bash
git init && git add . && git commit -m "feat: SuperTim awal"
gh repo create lamarin-inpack --public --source=. --remote=origin --push
npx vercel link --yes --project lamarin-inpack
# isi DATABASE_URL ke Vercel (production + preview):
printf '%s' "$DATABASE_URL" | npx vercel env add DATABASE_URL production
printf '%s' "$DATABASE_URL" | npx vercel env add DATABASE_URL preview
npx vercel --prod --yes
```

Neon project wajib region `aws-ap-southeast-1` (Singapore).
