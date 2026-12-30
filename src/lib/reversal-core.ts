/**
 * Inti standar pembalikan LamarIn (STANDAR-PEMBALIKAN-TRANSAKSI, 29 Des 2026).
 *
 * Batal = dokumen pembalik, bukan hapus: setiap keputusan / hasil Tes WA /
 * koreksi data menyimpan SNAPSHOT keadaan sebelum aksi di activity_log.
 * Membatalkan = memulihkan snapshot itu persis (status, tahap screening,
 * skor, alasan gugur, data pelamar) lewat baris pembalik baru yang
 * terhubung ke baris asal (reversal_of). Baris asal tetap terbaca dan
 * berlabel BATAL. Fungsi di file ini murni (tanpa database) supaya bisa
 * diuji lokal tanpa menyentuh data live; Server Action hanya memuat
 * keadaan dari Neon, menjalankan fungsi ini, lalu menyimpan hasilnya
 * dalam satu batch (gagal di tengah = semuanya batal).
 */

export type StepState = {
  stage: string;
  status: string;
  score: number | null;
  notes: string;
};

/** Kolom pelamar yang ikut snapshot & bisa dipulihkan saat batal. */
export type ApplicantState = {
  status: string;
  dropReason: string;
  dropStage: string;
  nama: string;
  email: string;
  noWa: string;
  domisili: string;
  posisi: string;
  usia: number | null;
  simC: string;
  pengalamanSablon: string;
  gaji: string;
  formScore: number | null;
  aiScore: number | null;
};

export type PelamarState = { applicant: ApplicantState; steps: StepState[] };

export type LogKind = "keputusan" | "tes_wa" | "koreksi" | "batal" | "";

export type LogEntry = {
  id: number;
  applicantId: string;
  kind: string;
  action: string;
  reversalOf: number | null;
  snapshot: string;
};

export const REVERSIBLE_KINDS = ["keputusan", "tes_wa", "koreksi"] as const;

export function snapshotOf(state: PelamarState): string {
  return JSON.stringify(state);
}

export function parseSnapshot(raw: string): PelamarState | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as PelamarState;
    if (!s.applicant || !Array.isArray(s.steps)) return null;
    return s;
  } catch {
    return null;
  }
}

export type Decision = "lanjut" | "cadangan" | "tidak";

/**
 * Keputusan HRD. "lanjut" memasukkan pelamar ke antrean Screening
 * (status tes_wa + tahap tes_wa berstatus sedang bila belum ada) —
 * antrean/jadwal tahap itu yang ikut berbalik saat keputusan dibatalkan.
 * "tidak" wajib beralasan.
 */
export function applyDecision(
  state: PelamarState,
  decision: Decision,
  reason: string,
): { state: PelamarState; label: string } | { error: string } {
  if (decision === "tidak" && !reason.trim()) {
    return { error: "Alasan tidak dilanjutkan wajib diisi." };
  }
  const applicant = { ...state.applicant };
  let steps = state.steps.map((s) => ({ ...s }));
  if (decision === "lanjut") {
    applicant.status = "tes_wa";
    applicant.dropReason = "";
    applicant.dropStage = "";
    if (!steps.some((s) => s.stage === "tes_wa")) {
      steps = [...steps, { stage: "tes_wa", status: "sedang", score: null, notes: "" }];
    }
  } else if (decision === "cadangan") {
    applicant.status = "cadangan";
    applicant.dropReason = "";
    applicant.dropStage = "";
  } else {
    applicant.status = "gugur";
    applicant.dropReason = reason.trim();
    applicant.dropStage = "screening_awal";
  }
  const label =
    decision === "lanjut"
      ? "Keputusan HRD: Lanjut ke Screening"
      : decision === "cadangan"
        ? "Keputusan HRD: Cadangan"
        : "Keputusan HRD: Tidak Dilanjutkan";
  return { state: { applicant, steps }, label };
}

/**
 * Hasil Tes WA. Skor tiap butir wajib 1–5 (batas kumulatif: rata-rata
 * dihitung ulang di server dari butirnya, tidak percaya angka klien,
 * dan skor tahap = rata-rata × 20 sehingga tidak pernah melebihi 100).
 * Menyimpan ulang = koreksi: snapshot lama tersimpan, bisa dibatalkan.
 */
export function applyWaTest(
  state: PelamarState,
  scores: Record<string, string>,
  note: string,
): { state: PelamarState; avg: string; detail: string } | { error: string } {
  const entries = Object.entries(scores).filter(([, v]) => v !== "");
  if (entries.length === 0) return { error: "Isi minimal satu skor Tes WA (1–5)." };
  for (const [k, v] of entries) {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 5) {
      return { error: `Skor "${k}" harus bilangan 1–5, diterima "${v}". Ditolak.` };
    }
  }
  const avgNum = entries.reduce((s, [, v]) => s + Number(v), 0) / entries.length;
  const avg = avgNum.toFixed(1);
  const detail = [
    `Rata-rata ${avg}/5`,
    ...entries.map(([k, v]) => `${k}: ${v}`),
    note.trim(),
  ]
    .filter(Boolean)
    .join(" | ");
  const step: StepState = {
    stage: "tes_wa",
    status: "selesai",
    score: Math.min(100, Math.round(avgNum * 20)),
    notes: detail,
  };
  const steps = state.steps.some((s) => s.stage === "tes_wa")
    ? state.steps.map((s) => (s.stage === "tes_wa" ? step : { ...s }))
    : [...state.steps.map((s) => ({ ...s })), step];
  return { state: { applicant: { ...state.applicant }, steps }, avg, detail };
}

export const CORRECTABLE_FIELDS = [
  "nama",
  "email",
  "noWa",
  "domisili",
  "posisi",
  "usia",
  "simC",
  "pengalamanSablon",
  "gaji",
  "formScore",
  "aiScore",
] as const;
export type CorrectableField = (typeof CORRECTABLE_FIELDS)[number];

export const FIELD_LABEL: Record<CorrectableField, string> = {
  nama: "Nama",
  email: "Email",
  noWa: "No WA",
  domisili: "Domisili",
  posisi: "Posisi dilamar",
  usia: "Usia",
  simC: "SIM C",
  pengalamanSablon: "Pengalaman sablon",
  gaji: "Kisaran gaji",
  formScore: "Skor Form",
  aiScore: "Skor AI",
};

const NUMERIC_BOUNDS: Partial<Record<CorrectableField, [number, number]>> = {
  usia: [15, 70],
  formScore: [0, 100],
  aiScore: [0, 100],
};

/**
 * Koreksi data pelamar: hanya kolom yang diizinkan, angka berbatas
 * (skor 0–100, usia 15–70 — koreksi tidak boleh melampaui batas nilai
 * asalnya), dan menghasilkan daftar perubahan lama → baru untuk log.
 */
export function applyCorrection(
  state: PelamarState,
  fields: Partial<Record<CorrectableField, string>>,
  reason: string,
): { state: PelamarState; changes: string[] } | { error: string } {
  if (!reason.trim()) return { error: "Alasan koreksi wajib diisi." };
  const applicant = { ...state.applicant };
  const changes: string[] = [];
  for (const field of CORRECTABLE_FIELDS) {
    const raw = fields[field];
    if (raw === undefined) continue;
    const bounds = NUMERIC_BOUNDS[field];
    if (bounds) {
      const trimmed = raw.trim();
      const value = trimmed === "" ? null : Number(trimmed);
      if (value !== null && (!Number.isInteger(value) || value < bounds[0] || value > bounds[1])) {
        return {
          error: `${FIELD_LABEL[field]} harus ${bounds[0]}–${bounds[1]}, diterima "${raw}". Koreksi ditolak, tidak ada yang berubah.`,
        };
      }
      if (applicant[field] !== value) {
        changes.push(`${FIELD_LABEL[field]}: ${applicant[field] ?? "—"} → ${value ?? "—"}`);
        (applicant as Record<string, unknown>)[field] = value;
      }
    } else {
      const value = raw.trim();
      if (field === "nama" && !value) return { error: "Nama tidak boleh kosong." };
      if (applicant[field] !== value) {
        changes.push(`${FIELD_LABEL[field]}: ${applicant[field] || "—"} → ${value || "—"}`);
        (applicant as Record<string, unknown>)[field] = value;
      }
    }
  }
  if (changes.length === 0) return { error: "Tidak ada yang berubah — koreksi tidak disimpan." };
  return { state: { applicant, steps: state.steps.map((s) => ({ ...s })) }, changes };
}

/**
 * Pengaman pembatalan:
 * - alasan wajib;
 * - hanya aksi keputusan/Tes WA/koreksi yang punya snapshot;
 * - anti dobel: aksi yang sudah dibatalkan tidak bisa dibatalkan lagi
 *   (di database juga dijaga unique index pada reversal_of);
 * - rantai utuh: hanya aksi terakhir yang belum batal yang boleh
 *   dibatalkan, supaya pembatalan tidak menimpa aksi sesudahnya.
 */
export function validateCancel(
  logs: LogEntry[],
  targetId: number,
  reason: string,
): { target: LogEntry; restore: PelamarState } | { error: string } {
  if (!reason.trim()) return { error: "Alasan pembatalan wajib diisi." };
  const target = logs.find((l) => l.id === targetId);
  if (!target) return { error: "Catatan yang akan dibatalkan tidak ditemukan." };
  if (!(REVERSIBLE_KINDS as readonly string[]).includes(target.kind)) {
    return { error: `"${target.action}" tidak bisa dibatalkan (bukan keputusan/koreksi ber-snapshot).` };
  }
  const already = logs.find((l) => l.reversalOf === targetId);
  if (already) {
    return {
      error: `"${target.action}" sudah dibatalkan sebelumnya (catatan pembalik #${already.id}). Pembatalan kedua ditolak.`,
    };
  }
  const laterActive = logs
    .filter(
      (l) =>
        l.applicantId === target.applicantId &&
        l.id > targetId &&
        (REVERSIBLE_KINDS as readonly string[]).includes(l.kind) &&
        !logs.some((r) => r.reversalOf === l.id),
    )
    .sort((a, b) => b.id - a.id)[0];
  if (laterActive) {
    return {
      error: `Masih ada aksi sesudahnya yang aktif ("${laterActive.action}" #${laterActive.id}). Batalkan aksi terakhir itu dulu, baru aksi ini.`,
    };
  }
  const restore = parseSnapshot(target.snapshot);
  if (!restore) {
    return { error: "Snapshot keadaan sebelum aksi tidak ada — pembatalan tidak aman, ditolak." };
  }
  return { target, restore };
}
