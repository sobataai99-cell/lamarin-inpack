"use server";

import { revalidatePath } from "next/cache";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";

export type Decision = "lanjut" | "cadangan" | "tidak";

/**
 * Keputusan HRD dari halaman detail pelamar. Menulis ke Neon
 * (tabel applicants + activity_log) supaya keputusan Ifa dan Amir
 * terlihat sama di semua perangkat. Tanpa DATABASE_URL, mengembalikan
 * ok:false dan komponen memakai localStorage sebagai cadangan.
 */
export async function saveDecision(
  applicantId: string,
  decision: Decision,
  reason: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!db) return { ok: false, error: "Database belum terhubung" };
  const status = decision === "lanjut" ? "tes_wa" : decision === "cadangan" ? "cadangan" : "gugur";
  try {
    await db
      .update(schema.applicants)
      .set({
        status,
        dropReason: decision === "tidak" ? reason : "",
        dropStage: decision === "tidak" ? "screening_awal" : "",
      })
      .where(eq(schema.applicants.id, applicantId));
    await db.insert(schema.activityLog).values({
      applicantId,
      actor: "Ifa",
      action: `Keputusan HRD: ${decision === "lanjut" ? "Lanjut ke Screening" : decision === "cadangan" ? "Cadangan" : "Tidak Dilanjutkan"}`,
      note: reason,
    });
    revalidatePath("/");
    revalidatePath("/pelamar");
    revalidatePath(`/pelamar/${applicantId}`);
    revalidatePath("/screening");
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
 * Hasil Tes WA dari menu Screening. Mencatat langkah tes_wa di tabel
 * screening_steps (skor rata-rata 1–5) + activity_log, supaya hasilnya
 * tersimpan di database, bukan di perangkat HRD saja.
 */
export async function saveWaTest(
  applicantId: string,
  input: WaTestInput,
): Promise<{ ok: boolean; error?: string }> {
  if (!db) return { ok: false, error: "Database belum terhubung" };
  try {
    const detail = [
      `Rata-rata ${input.avg}/5`,
      ...Object.entries(input.scores)
        .filter(([, v]) => v !== "")
        .map(([k, v]) => `${k}: ${v}`),
      input.note,
    ]
      .filter(Boolean)
      .join(" | ");
    const existing = await db
      .select()
      .from(schema.screeningSteps)
      .where(
        and(
          eq(schema.screeningSteps.applicantId, applicantId),
          eq(schema.screeningSteps.stage, "tes_wa"),
        ),
      )
      .limit(1);
    if (existing.length > 0) {
      await db
        .update(schema.screeningSteps)
        .set({
          status: "selesai",
          score: Math.round(Number(input.avg) * 20) || null,
          notes: detail,
          updatedAt: new Date(),
        })
        .where(eq(schema.screeningSteps.id, existing[0].id));
    } else {
      await db.insert(schema.screeningSteps).values({
        applicantId,
        stage: "tes_wa",
        status: "selesai",
        score: Math.round(Number(input.avg) * 20) || null,
        notes: detail,
      });
    }
    await db.insert(schema.activityLog).values({
      applicantId,
      actor: "Ifa",
      action: "Tes WA selesai",
      note: detail,
    });
    revalidatePath("/screening");
    revalidatePath(`/pelamar/${applicantId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Gagal menyimpan" };
  }
}
