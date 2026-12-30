import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/**
 * SuperTim — skema Postgres (Neon, region Singapore).
 * Satu sumber data: Sheet baru "SuperTim - Lamaran Inpack Solution".
 * Status pelamar: baru | layak | tes_wa | wawancara | percobaan | kontrak
 *              | dipilih | cadangan | gugur
 */
export const campaigns = pgTable("campaigns", {
  id: text("id").primaryKey(), // mis. CMP-202611-001
  name: text("name").notNull(),
  positions: text("positions").notNull().default(""),
  sources: text("sources").notNull().default(""),
  status: text("status").notNull().default("Aktif"),
  targetHires: integer("target_hires").notNull().default(6),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const applicants = pgTable("applicants", {
  id: text("id").primaryKey(), // APP-202611-001
  campaignId: text("campaign_id")
    .notNull()
    .references(() => campaigns.id),
  timestamp: text("timestamp").notNull().default(""),
  email: text("email").notNull().default(""),
  nama: text("nama").notNull(),
  noWa: text("no_wa").notNull().default(""),
  domisili: text("domisili").notNull().default(""),
  posisi: text("posisi").notNull().default(""),
  posisiAsli: text("posisi_asli").notNull().default(""),
  pengalamanSablon: text("pengalaman_sablon").notNull().default(""),
  tempatTanggalLahir: text("tempat_tanggal_lahir").notNull().default(""),
  usia: integer("usia"),
  usiaAsli: text("usia_asli").notNull().default(""),
  simC: text("sim_c").notNull().default(""),
  kerjaTerakhir: text("kerja_terakhir").notNull().default(""),
  sebabKeluar: text("sebab_keluar").notNull().default(""),
  gaji: text("gaji").notNull().default(""),
  cvLink: text("cv_link").notNull().default(""),
  jobdesk: text("jobdesk").notNull().default(""),
  source: text("source").notNull().default("Google Form"),
  status: text("status").notNull().default("baru"),
  formScore: integer("form_score"),
  aiScore: integer("ai_score"),
  aiRecommendation: text("ai_recommendation").notNull().default(""),
  aiNotes: text("ai_notes").notNull().default(""),
  dropReason: text("drop_reason").notNull().default(""),
  dropStage: text("drop_stage").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const screeningSteps = pgTable("screening_steps", {
  id: serial("id").primaryKey(),
  applicantId: text("applicant_id")
    .notNull()
    .references(() => applicants.id),
  stage: text("stage").notNull(), // berkas | rekomendasi_ai | tes_wa | wawancara | percobaan | kontrak
  status: text("status").notNull().default("belum"), // belum | sedang | selesai | gugur
  score: integer("score"),
  notes: text("notes").notNull().default(""),
  // Tes WA: centang selesai per butir + skor per butir (JSON), supaya
  // form Screening terisi kembali persis sesudah muat ulang. Sebelumnya
  // centang dikirim klien tapi dibuang server (isian mati).
  checks: text("checks").notNull().default(""),
  scores: text("scores").notNull().default(""),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const activityLog = pgTable("activity_log", {
  id: serial("id").primaryKey(),
  applicantId: text("applicant_id").notNull(),
  actor: text("actor").notNull().default("Ifa"),
  action: text("action").notNull(),
  note: text("note").notNull().default(""),
  // Standar pembalikan (29 Des 2026): kind = keputusan | tes_wa | koreksi | batal;
  // snapshot = JSON keadaan pelamar+tahap SEBELUM aksi (yang dipulihkan saat batal);
  // reversalOf = id catatan asal yang dibatalkan baris ini (unique index di database
  // menolak pembatalan kedua / dobel klik).
  kind: text("kind").notNull().default(""),
  snapshot: text("snapshot").notNull().default(""),
  reversalOf: integer("reversal_of"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
