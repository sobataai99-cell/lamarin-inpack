-- Standar pembalikan/koreksi LamarIn (29 Des 2026). Aditif & idempoten:
-- kode lama mengabaikan kolom baru, jadi aman diterapkan sebelum deploy.
ALTER TABLE "activity_log" ADD COLUMN IF NOT EXISTS "kind" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "activity_log" ADD COLUMN IF NOT EXISTS "snapshot" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "activity_log" ADD COLUMN IF NOT EXISTS "reversal_of" integer;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "activity_log_reversal_of_unique"
  ON "activity_log" ("reversal_of") WHERE "reversal_of" IS NOT NULL;
