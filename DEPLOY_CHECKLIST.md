# DEPLOY_CHECKLIST — SuperTim (lamarin-inpack)

Status per 2026-12-05 pagi: **GitHub beres, Neon beres, Vercel belum.**
Repo: https://github.com/sobataai99-cell/lamarin-inpack (publik, 34 file, 3 commit).
Neon: proyek `lamarin-inpack-db` (ID raspy-queen-33906830), Singapore
aws-ap-southeast-1, Postgres 18, database neondb. `DATABASE_URL` sudah di
`.env.local` (jangan commit). Tabel sudah dibuat, seed 29 pelamar +
campaign CMP-202611-001 sudah terverifikasi di database.

## 1. Login (3 akun)

- [x] GitHub — login browser sebagai sobataai99-cell (2026-12-04 21:02 WIB);
      konektor GitHub Muse terhubung, akses All repositories.
      Catatan: `gh` CLI di komputer Muse tetap belum login; pembuatan repo
      lewat konektor ditolak GitHub (403, aplikasi tidak boleh membuat repo),
      jadi repo dibuat lewat browser. Push kode lewat snapshot push konektor,
      bukan `git push` (riwayat Git lokal dan GitHub berbeda).
- [x] Neon — login lewat browser konsol (akun Kenzi); `neonctl auth` tidak
      bisa dipakai di sini karena tautan loginnya butuh browser di mesin
      yang sama (loopback 127.0.0.1).
- [ ] Vercel — `npx vercel login` (lanjutkan dengan GitHub) atau konektor Vercel.

## 2. Neon (Singapore) — selesai

- [x] Proyek `lamarin-inpack-db` dibuat lewat konsol Neon (bukan `neonctl`).
- [x] `connection_uri` (pooled) → `.env.local` sebagai `DATABASE_URL`.
- [x] Migrasi: `npx drizzle-kit migrate` JANGAN diandalkan — dengan driver
      `@neondatabase/serverless` (HTTP) perintah itu keluar kode 0 tapi
      TIDAK membuat tabel apa pun (diam-diam tidak jalan). Migrasi
      `drizzle/0000_nice_captain_cross.sql` (4 tabel + 2 FK) diterapkan
      manual lewat HTTP driver + baris jurnal `drizzle.__drizzle_migrations`.
- [x] `npm run db:seed` — 29 pelamar + campaign CMP-202611-001 (terverifikasi).
      Catatan: skrip seed diperbaiki jadi `tsx --env-file=.env.local ...`
      karena `dotenv/config` hanya membaca `.env`, bukan `.env.local`.

## 3. GitHub — selesai

- [x] Repo `lamarin-inpack` dibuat lewat browser — publik, kosong tanpa README.
- [x] Kode terunggah lewat snapshot push konektor (33 file UTF-8,
      commit a78338f) + `favicon.ico` diunggah lewat browser (commit ae45014,
      file biner tidak bisa ikut snapshot).

## 4. Vercel

- [ ] `npx vercel project ls` — cek nama proyek lamarin-inpack
- [ ] Cek domain: `curl -I https://lamarin-inpack.vercel.app`
      (30 Nov 2026: 404 DEPLOYMENT_NOT_FOUND — belum ada web aktif, kemungkinan tersedia;
      dicek lagi 4 Des 2026: masih 404)
- [ ] `npx vercel link --yes --project lamarin-inpack`
- [ ] `DATABASE_URL` → Vercel env `production` dan `preview`
      (pakai string koneksi pooled yang sama seperti di `.env.local`)
- [ ] `npx vercel --prod --yes`
- [ ] Bila Vercel menambahkan akhiran acak (mis. `lamarin-inpack-x7y8.vercel.app`),
      laporkan ke user dan ganti nama/domain ke alternatif bersih — jangan biarkan link acak.

## 5. Google (sudah terhubung, tinggal 1 langkah manual)

- [ ] Buka Form baru “Lamaran Inpack Solution - SuperTim” → tab Responses →
      Select response destination → pilih Sheet “SuperTim - Lamaran Inpack Solution”.
      (linkedSheetId hanya read-only di Forms API, tidak bisa diubah lewat kode.)
- [ ] Tambahkan tombol Upload File di editor Form bila mau kembali ke upload CV
      (di Form baru ini sementara diganti Link CV Google Drive).

## 6. Verifikasi setelah deploy

- [ ] Buka https://lamarin-inpack.vercel.app — Dashboard menampilkan 29 pelamar
- [ ] /pelamar menampilkan 29 kartu, /pelamar/APP-202611-001 terbuka dengan CV
- [ ] /screening menampilkan antrean (Prioritas AI 80+ dan Tes WA Selesai)
- [ ] Tombol Chat WhatsApp membuka wa.me/6289671712020 dengan sapaan Ifa
