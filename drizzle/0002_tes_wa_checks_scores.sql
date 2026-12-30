-- Audit isian mati LamarIn (31 Des 2026): centang + skor per butir Tes WA
-- sebelumnya tidak punya kolom, jadi centang dibuang server dan form
-- Screening tidak terisi kembali sesudah muat ulang.
-- Aditif & idempoten. WAJIB diterapkan SEBELUM deploy kode yang
-- membaca kolom ini (kode memilih kolom checks/scores saat simpan/muat).
ALTER TABLE "screening_steps" ADD COLUMN IF NOT EXISTS "checks" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "screening_steps" ADD COLUMN IF NOT EXISTS "scores" text DEFAULT '' NOT NULL;
