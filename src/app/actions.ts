"use server";

import { revalidatePath } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import {
  applyCorrection,
  applyDecision,
  applyWaTest,
  snapshotOf,
  validateCancel,
  type CorrectableField,
  type Decision,
  type LogEntry,
  type PelamarState,
} from "@/lib/reversal-core";

export type { Decision };

const ACTOR = "Ifa";

function revalidateAll(applicantId: string) {
  revalidatePath("/");
  revalidatePath("/pelamar");
  revalidatePath(`/pelamar/${applicantId}`);
  revalidatePath("/screening");
  revalidatePath("/audit");
}

async function loadState(applicantId: string): Promise<PelamarState | null> {
  if (!db) return null;
  const rows = await db
    .select()
    .from(schema.applicants)
    .where(eq(schema.applicants.id, applicantId))
    .limit(1);
  if (rows.length === 0) return null;
  const a = rows[0];
  const steps = await db
    .select()
    .from(schema.screeningSteps)
    .where(eq(schema.screeningSteps.applicantId, applicantId))
    .orderBy(asc(schema.screeningSteps.id));
  return {
    applicant: {
      status: a.status,
      dropReason: a.dropReason,
      dropStage: a.dropStage,
      nama: a.nama,
      email: a.email,
      noWa: a.noWa,
      domisili: a.domisili,
      posisi: a.posisi,
      usia: a.usia,
      simC: a.simC,
      pengalamanSablon: a.pengalamanSablon,
      gaji: a.gaji,
      formScore: a.formScore,
      aiScore: a.aiScore,
    },
    steps: steps.map((s) => ({ stage: s.stage, status: s.status, score: s.score, notes: s.notes })),
  };
}

async function loadLogs(applicantId: string): Promise<LogEntry[]> {
  if (!db) return [];
  const rows = await db
    .select()
    .from(schema.activityLog)
    .where(eq(schema.activityLog.applicantId, applicantId))
    .orderBy(asc(schema.activityLog.id));
  return rows.map((r) => ({
    id: r.id,
    applicantId: r.applicantId,
    kind: r.kind,
    action: r.action,
    reversalOf: r.reversalOf,
    snapshot: r.snapshot,
  }));
}

/**
 * Simpan keadaan baru + baris audit dalam SATU batch: gagal di tengah =
 * semuanya batal, tidak ada yang setengah berubah (standar pembalikan).
 */
async function persist(
  applicantId: string,
  next: PelamarState,
  log: { kind: string; action: string; note: string; snapshot: string; reversalOf?: number },
) {
  if (!db) throw new Error("Database belum terhubung");
  const queries = [
    db
      .update(schema.applicants)
      .set({ ...next.applicant })
      .where(eq(schema.applicants.id, applicantId)),
    db.delete(schema.screeningSteps).where(eq(schema.screeningSteps.applicantId, applicantId)),
    ...(next.steps.length > 0
      ? [
          db.insert(schema.screeningSteps).values(
            next.steps.map((s) => ({
              applicantId,
              stage: s.stage,
              status: s.status,
              score: s.score,
              notes: s.notes,
              updatedAt: new Date(),
            })),
          ),
        ]
      : []),
    db.insert(schema.activityLog).values({
      applicantId,
      actor: ACTOR,
      action: log.action,
      note: log.note,
      kind: log.kind,
      snapshot: log.snapshot,
      reversalOf: log.reversalOf ?? null,
    }),
  ];
  // Batch neon-http: semua query jalan sebagai satu transaksi di Neon.
  await db.batch(queries as unknown as Parameters<typeof db.batch>[0]);
}

/**
 * Keputusan HRD dari halaman detail pelamar. Snapshot keadaan sebelum
 * keputusan tersimpan di audit, jadi keputusan bisa dibatalkan utuh
 * (status + tahap/antrean Screening kembali persis) lewat cancelAction.
 * Tanpa DATABASE_URL, mengembalikan ok:false dan komponen memakai
 * localStorage sebagai cadangan.
 */
export async function saveDecision(
  applicantId: string,
  decision: Decision,
  reason: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!db) return { ok: false, error: "Database belum terhubung" };
  try {
    const before = await loadState(applicantId);
    if (!before) return { ok: false, error: "Pelamar tidak ditemukan" };
    const result = applyDecision(before, decision, reason);
    if ("error" in result) return { ok: false, error: result.error };
    await persist(applicantId, result.state, {
      kind: "keputusan",
      action: result.label,
      note: decision === "tidak" ? reason.trim() : "",
      snapshot: snapshotOf(before),
    });
    revalidateAll(applicantId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Gagal menyimpan" };
  }
}

export type WaTestInput = {
  checks: Record<string, boolean>;
  scores: Record<string, string>;
  note: string;
  avg: string;
};

/**
 * Hasil Tes WA dari menu Screening. Skor divalidasi 1–5 dan rata-rata
 * dihitung ulang di server (batas kumulatif). Menyimpan ulang adalah
 * koreksi berlog lama→baru dan bisa dibatalkan (snapshot tersimpan).
 */
export async function saveWaTest(
  applicantId: string,
  input: WaTestInput,
): Promise<{ ok: boolean; error?: string; avg?: string }> {
  if (!db) return { ok: false, error: "Database belum terhubung" };
  try {
    const before = await loadState(applicantId);
    if (!before) return { ok: false, error: "Pelamar tidak ditemukan" };
    const result = applyWaTest(before, input.scores, input.note);
    if ("error" in result) return { ok: false, error: result.error };
    const oldStep = before.steps.find((s) => s.stage === "tes_wa");
    const isCorrection = oldStep?.status === "selesai";
    await persist(applicantId, result.state, {
      kind: "tes_wa",
      action: isCorrection ? "Koreksi Hasil Tes WA" : "Tes WA selesai",
      note: isCorrection
        ? `Lama: ${oldStep?.notes || "—"} → Baru: ${result.detail}`
        : result.detail,
      snapshot: snapshotOf(before),
    });
    revalidateAll(applicantId);
    return { ok: true, avg: result.avg };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Gagal menyimpan" };
  }
}

/**
 * Koreksi data pelamar: berlog lama→baru per kolom, alasan wajib,
 * angka berbatas, dan bisa dibatalkan (snapshot sebelum koreksi).
 */
export async function correctApplicant(
  applicantId: string,
  fields: Partial<Record<CorrectableField, string>>,
  reason: string,
): Promise<{ ok: boolean; error?: string; changes?: string[] }> {
  if (!db) return { ok: false, error: "Database belum terhubung" };
  try {
    const before = await loadState(applicantId);
    if (!before) return { ok: false, error: "Pelamar tidak ditemukan" };
    const result = applyCorrection(before, fields, reason);
    if ("error" in result) return { ok: false, error: result.error };
    await persist(applicantId, result.state, {
      kind: "koreksi",
      action: "Koreksi Data Pelamar",
      note: `${result.changes.join("; ")} | Alasan: ${reason.trim()}`,
      snapshot: snapshotOf(before),
    });
    revalidateAll(applicantId);
    return { ok: true, changes: result.changes };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Gagal mengoreksi" };
  }
}

/**
 * Batalkan satu aksi (keputusan / Tes WA / koreksi): dokumen pembalik
 * baru terhubung ke catatan asal, keadaan dipulihkan persis dari
 * snapshot sebelum aksi (status, tahap, skor, data), alasan+pelaku
 * tercatat, catatan asal tetap terbaca berlabel BATAL. Pembatalan
 * kedua ditolak jelas (validateCancel + unique index reversal_of).
 */
export async function cancelAction(
  applicantId: string,
  logId: number,
  reason: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!db) return { ok: false, error: "Database belum terhubung" };
  try {
    const [before, logs] = await Promise.all([loadState(applicantId), loadLogs(applicantId)]);
    if (!before) return { ok: false, error: "Pelamar tidak ditemukan" };
    const verdict = validateCancel(logs, logId, reason);
    if ("error" in verdict) return { ok: false, error: verdict.error };
    await persist(applicantId, verdict.restore, {
      kind: "batal",
      action: `BATAL: ${verdict.target.action}`,
      note: `Alasan: ${reason.trim()} | Membalik catatan #${logId}`,
      snapshot: snapshotOf(before),
      reversalOf: logId,
    });
    revalidateAll(applicantId);
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Gagal membatalkan";
    if (/unique|duplicate/i.test(msg)) {
      return { ok: false, error: "Aksi ini sudah dibatalkan sebelumnya. Pembatalan kedua ditolak." };
    }
    return { ok: false, error: msg };
  }
}
