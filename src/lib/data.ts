import rawApplicants from "@/db/applicants.json";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { rowToStep, waFormFromStep, type WaForm } from "@/lib/reversal-core";

export const WA_BUSINESS_NUMBER = "6289671712020";
export const WA_GREETING = "Halo, Saya Ifa Admin dari Inpack Solution.";
export const DRIVE_FOLDER_ID = "1qQWLXg5KFiILNApjWedeRmpchPo0basQ";
export const SHEET_ID = "1hVlzQHxv76k6yPF1tvnn3uC7RvqXy-Eit9ezVoAeQw0";
export const FORM_ID = "1tNYhdPKBWyThXnmhrQ9wT0D3r00EUE6O5pRQahmKHls";

export type ApplicantStatus =
  | "baru"
  | "layak"
  | "tes_wa"
  | "wawancara"
  | "percobaan"
  | "kontrak"
  | "dipilih"
  | "cadangan"
  | "gugur";

export type Applicant = {
  id: string;
  timestamp: string;
  email: string;
  nama: string;
  noWa: string;
  domisili: string;
  posisi: string;
  posisiAsli: string;
  pengalamanSablon: string;
  tempatTanggalLahir: string;
  usia: number | null;
  usiaAsli: string;
  simC: string;
  kerjaTerakhir: string;
  sebabKeluar: string;
  gaji: string;
  cvLink: string;
  jobdesk: string;
  campaignId: string;
  source: string;
  status: ApplicantStatus;
  formScore: number | null;
  aiScore: number | null;
  aiRecommendation: string;
  aiNotes: string;
  dropReason: string;
  dropStage: string;
};

export const applicants = rawApplicants as Applicant[];

/**
 * Muat pelamar dari Neon bila DATABASE_URL terisi, kalau tidak pakai data
 * seed (applicants.json). Halaman memakai ini supaya keputusan HRD yang
 * tersimpan di database langsung terlihat di semua perangkat.
 * Bila database tidak bisa dijangkau, kembali ke data seed agar halaman
 * tetap tampil.
 */
export async function loadApplicants(): Promise<Applicant[]> {
  if (!db) return applicants;
  try {
    const rows = await db.select().from(schema.applicants);
    // Petakan eksplisit ke tipe Applicant (tanpa createdAt dari database,
    // supaya data bisa dikirim ke komponen client tanpa error serialisasi).
    const list: Applicant[] = rows.map((r) => ({
      id: r.id,
      timestamp: r.timestamp,
      email: r.email,
      nama: r.nama,
      noWa: r.noWa,
      domisili: r.domisili,
      posisi: r.posisi,
      posisiAsli: r.posisiAsli,
      pengalamanSablon: r.pengalamanSablon,
      tempatTanggalLahir: r.tempatTanggalLahir,
      usia: r.usia,
      usiaAsli: r.usiaAsli,
      simC: r.simC,
      kerjaTerakhir: r.kerjaTerakhir,
      sebabKeluar: r.sebabKeluar,
      gaji: r.gaji,
      cvLink: r.cvLink,
      jobdesk: r.jobdesk,
      campaignId: r.campaignId,
      source: r.source,
      status: r.status as ApplicantStatus,
      formScore: r.formScore,
      aiScore: r.aiScore,
      aiRecommendation: r.aiRecommendation,
      aiNotes: r.aiNotes,
      dropReason: r.dropReason,
      dropStage: r.dropStage,
    }));
    return list.length > 0 ? list : applicants;
  } catch {
    return applicants;
  }
}

export async function loadApplicant(id: string): Promise<Applicant | undefined> {
  const list = await loadApplicants();
  return list.find((a) => a.id === id);
}

/**
 * Hasil Tes WA tersimpan per pelamar, untuk mengisi kembali form
 * Screening (centang, skor per butir, catatan) sesudah muat ulang.
 * Sebelumnya screening_steps hanya ditulis, tidak pernah dibaca untuk
 * tampilan, jadi form selalu kosong lagi walau sudah tersimpan.
 */
export async function loadWaTests(): Promise<Record<string, WaForm>> {
  if (!db) return {};
  try {
    const { eq } = await import("drizzle-orm");
    const rows = await db
      .select()
      .from(schema.screeningSteps)
      .where(eq(schema.screeningSteps.stage, "tes_wa"));
    const map: Record<string, WaForm> = {};
    for (const r of rows) {
      if (r.status === "selesai") map[r.applicantId] = waFormFromStep(rowToStep(r));
    }
    return map;
  } catch {
    return {};
  }
}

export const campaign = {
  id: "CMP-202611-001",
  name: "Sablon & Gudang Batch Nov 2026",
  positions: "Operator Mesin Sablon, Gudang & Pengiriman",
  sources: ["Instagram", "TikTok", "Glints", "JobStreet", "Referensi", "Spanduk", "Google Form"],
  status: "Aktif",
  targetHires: 6,
  created: "25 Nov 2026",
};

/** Angka corong resmi dari tab Dashboard Rekrutmen di Sheet. */
export const sheetFunnel = {
  masuk: 29,
  layakDihubungi: 6,
  infoWaTerkirim: 4,
  kandidatLanjut: 2,
  tesWaSelesai: 2,
  tesTulisSelesai: 0,
  hadirWawancara: 0,
  diterima: 0,
  offeringDiterima: 0,
  mulaiKerja: 0,
  gugur: 8,
};

export const STAGES = [
  { id: "berkas", label: "Berkas Lolos" },
  { id: "rekomendasi_ai", label: "Rekomendasi AI" },
  { id: "tes_wa", label: "Tes WA" },
  { id: "wawancara", label: "Wawancara" },
  { id: "percobaan", label: "Masa Percobaan / Training" },
  { id: "kontrak", label: "Kontrak Kerja" },
] as const;

export const STATUS_LABEL: Record<ApplicantStatus, string> = {
  baru: "Baru",
  layak: "Layak Dihubungi",
  tes_wa: "Tes WA",
  wawancara: "Wawancara",
  percobaan: "Masa Percobaan",
  kontrak: "Kontrak Kerja",
  dipilih: "Dipilih",
  cadangan: "Cadangan",
  gugur: "Tidak Dilanjutkan",
};

export function getApplicant(id: string, list: Applicant[] = applicants) {
  return list.find((a) => a.id === id);
}

/** Umur: pakai kolom USIA; kalau kosong, hitung dari tanggal lahir. */
export function ageOf(a: Applicant): number | null {
  if (a.usia) return a.usia;
  const m = a.tempatTanggalLahir.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (!m) return null;
  const born = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  const now = new Date();
  let age = now.getFullYear() - born.getFullYear();
  if (now < new Date(now.getFullYear(), born.getMonth(), born.getDate())) age--;
  return age;
}

export function waNumber(a: Applicant): string {
  const digits = a.noWa.replace(/\D/g, "");
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  return "62" + digits;
}

/** Link wa.me ke nomor pelamar, sapaan Ifa terisi otomatis. */
export function waChatLink(a: Applicant, extra = "") {
  const msg = `${WA_GREETING} ${a.nama}, terima kasih sudah melamar di Inpack Solution untuk posisi ${a.posisi}. ${extra}`.trim();
  return `https://wa.me/${waNumber(a)}?text=${encodeURIComponent(msg)}`;
}

/** Link wa.me ke WA Bisnis Inpack (nomor admin) — dipakai di menu Screening. */
export function waBusinessLink(text: string) {
  return `https://wa.me/${WA_BUSINESS_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function parseDate(ts: string): Date | null {
  const m = ts.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!m) return null;
  return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
}

export function dayKey(ts: string): string {
  const d = parseDate(ts);
  if (!d) return "Tidak diketahui";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

/** Checklist persyaratan sesuai kriteria MasterCampaign. */
export function requirementChecklist(a: Applicant) {
  const usia = ageOf(a);
  const isGudang = a.posisi.includes("Gudang");
  return [
    {
      label: "Usia 18–35 tahun (Sablon) / 18–40 tahun (Gudang)",
      ok: usia !== null && usia >= 18 && usia <= (isGudang ? 40 : 35),
      detail: usia ? `${usia} tahun` : "Usia tidak tercatat",
    },
    {
      label: "SIM C aktif (wajib untuk Gudang & Pengiriman)",
      ok: a.simC.toUpperCase() === "YA",
      detail: a.simC || "-",
    },
    {
      label: "Pengalaman sablon / percetakan / produksi",
      ok: a.pengalamanSablon.toUpperCase() === "YA",
      detail: a.pengalamanSablon || "-",
    },
    {
      label: "CV terlampir (link Drive)",
      ok: Boolean(a.cvLink),
      detail: a.cvLink ? "Ada link CV" : "Belum ada",
    },
    {
      label: "Domisili Surabaya / Sidoarjo / Gresik",
      ok: /surabaya|sidoarjo|gresik/i.test(a.domisili),
      detail: a.domisili || "-",
    },
    {
      label: "Ekspektasi gaji wajar (2–3 juta)",
      ok: /2|3/.test(a.gaji),
      detail: a.gaji || "-",
    },
  ];
}

export function dashboardStats(list: Applicant[] = applicants) {
  const byDay = new Map<string, number>();
  for (const a of list) {
    const k = dayKey(a.timestamp);
    byDay.set(k, (byDay.get(k) ?? 0) + 1);
  }
  const perDay = [...byDay.entries()]
    .map(([day, count]) => ({ day, count }))
    .sort((x, y) => {
      const dx = list.find((a) => dayKey(a.timestamp) === x.day);
      const dy = list.find((a) => dayKey(a.timestamp) === y.day);
      return (parseDate(dx?.timestamp ?? "")?.getTime() ?? 0) - (parseDate(dy?.timestamp ?? "")?.getTime() ?? 0);
    });
  const cadangan = list.filter((a) => a.aiRecommendation.includes("CADANGAN")).length;
  const prioritas = list.filter((a) => a.aiRecommendation.includes("PRIORITAS")).length;
  const gugur = list.filter((a) => a.status === "gugur");
  // Menunggu terlalu lama: status masih Baru dan masuk sebelum 21 Nov 2026.
  const waiting = list.filter((a) => {
    const d = parseDate(a.timestamp);
    return a.status === "baru" && d !== null && d < new Date(2026, 10, 21);
  });
  return { perDay, cadangan, prioritas, gugur, waiting, total: list.length };
}

export type ActivityEntry = {
  id: number;
  applicantId: string;
  applicantName: string;
  actor: string;
  action: string;
  note: string;
  kind: string;
  reversalOf: number | null;
  /** true bila catatan ini sudah dibatalkan (berlabel BATAL). */
  cancelled: boolean;
  createdAt: string;
};

/**
 * Audit log untuk ditampilkan (menu Audit Log + riwayat di detail
 * pelamar). Sebelumnya activity_log hanya ditulis, tidak pernah dibaca.
 */
export async function loadActivityLog(applicantId?: string, limit = 200): Promise<ActivityEntry[]> {
  if (!db) return [];
  try {
    const { desc, eq } = await import("drizzle-orm");
    const query = db.select().from(schema.activityLog);
    const rows = applicantId
      ? await query
          .where(eq(schema.activityLog.applicantId, applicantId))
          .orderBy(desc(schema.activityLog.id))
          .limit(limit)
      : await query.orderBy(desc(schema.activityLog.id)).limit(limit);
    const cancelledIds = new Set(rows.map((r) => r.reversalOf).filter((v) => v !== null));
    // Untuk riwayat per pelamar semua barisnya termuat; untuk audit global
    // label BATAL dihitung dari baris pembalik yang ikut termuat.
    const names = new Map((await loadApplicants()).map((a) => [a.id, a.nama]));
    return rows.map((r) => ({
      id: r.id,
      applicantId: r.applicantId,
      applicantName: names.get(r.applicantId) ?? r.applicantId,
      actor: r.actor,
      action: r.action,
      note: r.note,
      kind: r.kind,
      reversalOf: r.reversalOf,
      cancelled: cancelledIds.has(r.id),
      createdAt: r.createdAt.toISOString(),
    }));
  } catch {
    return [];
  }
}

export function formatWib(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " WIB";
}
