/**
 * Seed SuperTim ke Neon.
 * Jalankan:  npx drizzle-kit migrate && npm run db:seed
 * Membutuhkan DATABASE_URL di .env.local. TIDAK memakai drizzle-kit push --force.
 */
import "dotenv/config";
import { db } from "./index";
import * as schema from "./schema";
import applicants from "./applicants.json";

async function main() {
  if (!db) throw new Error("DATABASE_URL belum diisi di .env.local");
  await db
    .insert(schema.campaigns)
    .values({
      id: "CMP-202611-001",
      name: "Sablon & Gudang Batch Nov 2026",
      positions: "Operator Mesin Sablon, Gudang & Pengiriman",
      sources: "Instagram, TikTok, Glints, JobStreet, Referensi, Spanduk, Google Form",
      status: "Aktif",
      targetHires: 6,
    })
    .onConflictDoNothing();

  let inserted = 0;
  for (const a of applicants as typeof schema.applicants.$inferInsert[]) {
    await db.insert(schema.applicants).values(a).onConflictDoNothing();
    inserted++;
  }
  console.log(`Seed selesai: ${inserted} pelamar, 1 campaign (CMP-202611-001).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
