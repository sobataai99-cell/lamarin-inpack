# DEPLOY_CHECKLIST — SuperTim (lamarin-inpack)

Status: kode lokal selesai, **belum login, belum push, belum deploy**.
Yang di bawah ini masih harus dilakukan oleh pemilik akun (parent agent).

## 1. Login yang masih dibutuhkan (3 akun)

- [ ] GitHub — `gh auth login` (akun pemilik repo lamarin-inpack)
- [ ] Neon — `npx neonctl auth` (buat project database)
- [ ] Vercel — `npx vercel login` (lanjutkan dengan GitHub)

## 2. Neon (Singapore)

- [ ] `npx neonctl projects create --name lamarin-inpack-db --region-id aws-ap-southeast-1 --output json`
- [ ] Ambil `connection_uri` → tulis ke `.env.local` sebagai `DATABASE_URL` (jangan commit)
- [ ] `npx drizzle-kit migrate` (bukan `push --force`)
- [ ] `npm run db:seed` — 29 pelamar + campaign CMP-202611-001

## 3. GitHub

- [ ] `gh repo view lamarin-inpack` — cek apakah nama sudah dipakai di akun ini
- [ ] `gh repo create lamarin-inpack --public --source=. --remote=origin --push`
      (atau `--private` bila mau tertutup)

## 4. Vercel

- [ ] `npx vercel project ls` — cek nama proyek lamarin-inpack
- [ ] Cek domain: `curl -I https://lamarin-inpack.vercel.app`
      (30 Nov 2026: 404 DEPLOYMENT_NOT_FOUND — belum ada web aktif, kemungkinan tersedia)
- [ ] `npx vercel link --yes --project lamarin-inpack`
- [ ] `DATABASE_URL` → Vercel env `production` dan `preview`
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
