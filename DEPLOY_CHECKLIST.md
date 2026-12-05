# DEPLOY_CHECKLIST — SuperTim (lamarin-inpack)

Status per 2026-12-05: **GitHub beres, Neon beres, Vercel beres — aplikasi LIVE di
https://lamarin-inpack.vercel.app** (deployment dpl_6BkjwJf5FcSfaWjSxmEqKoajJehN,
dari commit afaa58d).

## Perubahan lokal belum di-push (6 Des 2026)

- Commit lokal `9bd3ebe` — Server Action supaya keputusan HRD + Tes WA tersimpan
  di database (live saat ini masih localStorage). Belum di-push, belum di-deploy.
- Restyle tema ERP Blue (sidebar navy, kartu statistik gradien, footer "by
  Rancang Alur") + laporan `EVALUASI-SUPERTIM.md` — perubahan lokal, build lolos,
  belum di-commit/di-push, belum di-deploy. **Jangan push/deploy tanpa
  persetujuan Amir.**
- Yang masih manual: Form → Sheet belum disambungkan (`linkedSheetId` None);
  keputusan Trifano/Reno dan jadwal wawancara Fairus/Ariel masih menunggu Amir.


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
- [x] Vercel — login lewat browser konsol (email + kode verifikasi, akun
      sobataai99-4227); konektor Vercel Muse terhubung. "Continue with
      GitHub" ditolak Vercel (github_account_not_linked), lalu GitHub
      disambungkan lewat Team Settings > Git (aplikasi Vercel dipasang
      hanya untuk repo lamarin-inpack).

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

## 4. Vercel — selesai 2026-12-05

- [x] Proyek `lamarin-inpack` dibuat lewat konektor (ID prj_yjttvbvqvBhqQwo8qD6XdUQAURKr),
      terhubung ke repo GitHub, branch main. Percobaan pertama gagal karena
      Vercel belum punya Login Connection GitHub — disambungkan dulu lewat
      browser konsol (lihat bagian 1).
- [x] `DATABASE_URL` → Vercel env `production` dan `preview` (sensitive).
- [x] Deployment produksi pertama (ID dpl_6BkjwJf5FcSfaWjSxmEqKoajJehN,
      dari commit afaa58d) — status READY. Vercel otomatis memberi alias
      **lamarin-inpack.vercel.app** (tidak ada akhiran acak).
- [x] Cek domain: https://lamarin-inpack.vercel.app — HTTP 200.

## 5. Google (sudah terhubung, tinggal 1 langkah manual)

- [ ] Buka Form baru “Lamaran Inpack Solution - SuperTim” → tab Responses →
      Select response destination → pilih Sheet “SuperTim - Lamaran Inpack Solution”.
      (linkedSheetId hanya read-only di Forms API, tidak bisa diubah lewat kode.)
- [ ] Tambahkan tombol Upload File di editor Form bila mau kembali ke upload CV
      (di Form baru ini sementara diganti Link CV Google Drive).

## 6. Verifikasi setelah deploy — selesai 2026-12-05

- [x] Buka https://lamarin-inpack.vercel.app — Dashboard menampilkan 29 pelamar
- [x] /pelamar menampilkan 29 kartu, /pelamar/APP-202611-001 terbuka dengan CV
- [x] /screening menampilkan antrean
- [x] Tombol Chat WhatsApp membuka wa.me/6289671712020 dengan sapaan Ifa

## 7. Keputusan HRD bersama (Server Action) — disiapkan 2026-12-05, BELUM deploy

Masalah: keputusan HRD dan hasil Tes WA masih tersimpan di localStorage
perangkat masing-masing, jadi keputusan Ifa tidak terlihat di perangkat Amir.
Perubahan sudah dibuat di kode lokal (belum di-push, belum di-deploy):
- `src/app/actions.ts` (baru): `saveDecision` → status pelamar +
  `activity_log`; `saveWaTest` → `screening_steps` + `activity_log`.
- `src/lib/data.ts`: `loadApplicants()` baca dari Neon bila ada
  `DATABASE_URL`, kalau tidak pakai data seed; `dashboardStats(list)`.
- 4 halaman jadi dinamis per permintaan (`connection()` — wajib di
  Next.js 16 + cacheComponents; `export const dynamic` tidak bisa dipakai)
  + `src/app/loading.tsx` baru.
- `DetailActions` + `ScreeningClient` memanggil Server Action dulu,
  localStorage hanya cadangan bila database belum terhubung.
- Build lokal berhasil (`tsc` bersih, `npm run build` sukses, halaman
  berstatus Partial Prerender). Server lokal menampilkan 29 pelamar.
- Catatan: koneksi Neon dari sesi ini sempat gagal (`fetch failed`),
  jadi isi database belum bisa dicek ulang dari sini — pastikan status
  pelamar tidak berubah sebelum deploy (cek lewat deployment aktif).
- Langkah deploy: push file-file di bawah ke GitHub (snapshot push),
  lalu buat deployment produksi baru dari commit terbaru.
