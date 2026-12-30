/**
 * Uji isian mati LamarIn: simpan -> muat ulang untuk SEMUA form,
 * tanpa menyentuh data live. Memakai fungsi inti yang sama dengan
 * Server Action + halaman (src/lib/reversal-core.ts, filter-pelamar),
 * dan mensimulasikan baris database lewat serialisasi JSON persis
 * kolomnya (stepToRowFields/rowToStep = yang dipakai persist/loadState
 * dan loadWaTests).
 * Jalankan: npx tsx scripts/test-form-isian.ts
 */
import assert from "node:assert";
import { getTableColumns } from "drizzle-orm";
import {
  applyCorrection,
  applyDecision,
  applyWaTest,
  CORRECTABLE_FIELDS,
  decisionFromStatus,
  initialWaForm,
  parseSavedDecision,
  parseWaDetail,
  rowToStep,
  snapshotOf,
  stepToRowFields,
  validateCancel,
  waDetailOf,
  waFormFromStep,
  type LogEntry,
  type PelamarState,
} from "../src/lib/reversal-core";
import { filterApplicants, posisiOptions } from "../src/lib/filter-pelamar";
import * as schema from "../src/db/schema";
import type { Applicant } from "../src/lib/data";

const base = (): PelamarState => ({
  applicant: {
    status: "layak", dropReason: "", dropStage: "", nama: "Uji Coba", email: "uji@contoh.id",
    noWa: "081200000000", domisili: "Surabaya", posisi: "Operator Mesin Sablon", usia: 25,
    simC: "YA", pengalamanSablon: "YA", gaji: "2,5 juta", formScore: 70, aiScore: 80,
  },
  steps: [{ stage: "berkas", status: "selesai", score: null, notes: "", checks: [], scores: {} }],
});

// --- 0) Kolom database untuk tiap isian benar-benar ada -------------------
const stepCols = Object.keys(getTableColumns(schema.screeningSteps));
for (const c of ["stage", "status", "score", "notes", "checks", "scores"]) {
  assert(stepCols.includes(c), `kolom screening_steps.${c} hilang`);
}
const appCols = Object.keys(getTableColumns(schema.applicants));
for (const c of ["status", "dropReason", "dropStage", ...CORRECTABLE_FIELDS]) {
  assert(appCols.includes(c), `kolom applicants.${c} hilang`);
}
const logCols = Object.keys(getTableColumns(schema.activityLog));
for (const c of ["actor", "action", "note", "kind", "snapshot", "reversalOf"]) {
  assert(logCols.includes(c), `kolom activity_log.${c} hilang`);
}
console.log("0. Kolom DB ada untuk semua isian (screening_steps checks/scores, applicants, activity_log) ✓");

// --- 1) Tes WA: centang + skor + catatan simpan -> baris DB -> isi kembali
{
  const checks = { motivasi: true, tugas: true, masalah: false, fleksibel: true, gaji: false };
  const scores = { motivasi: "5", tugas: "4", masalah: "3", fleksibel: "4", gaji: "2" };
  const note = "Siap mulai 1 Des | batas gaji: 2,5 juta";
  const r = applyWaTest(base(), scores, note, checks);
  assert(!("error" in r));
  assert.equal(r.avg, "3.6");
  const step = r.state.steps.find((s) => s.stage === "tes_wa")!;
  // Simpan: persis yang ditulis persist() ke screening_steps.
  const row = JSON.parse(JSON.stringify(stepToRowFields(step))) as ReturnType<typeof stepToRowFields>;
  assert.equal(row.checks, '["motivasi","tugas","fleksibel"]');
  assert.equal(row.scores, '{"motivasi":"5","tugas":"4","masalah":"3","fleksibel":"4","gaji":"2"}');
  assert.equal(row.notes, note);
  assert.equal(row.score, 72);
  // Muat ulang: persis loadWaTests() -> initialWaForm() di ScreeningClient.
  const refill = initialWaForm(waFormFromStep(rowToStep(row)), null);
  assert.deepEqual(refill, {
    checks: { motivasi: true, tugas: true, fleksibel: true },
    scores,
    note,
  });
  // Detail Audit Log tetap terbaca manusia.
  assert.equal(waDetailOf(rowToStep(row)), `Rata-rata 3.6/5 | motivasi: 5 | tugas: 4 | masalah: 3 | fleksibel: 4 | gaji: 2 | ${note}`);
  console.log("1. Tes WA simpan->muat ulang: centang [motivasi,tugas,fleksibel], 5 skor, catatan ber-\"|\" utuh kembali ✓");
}

// --- 2) Tes WA parsial + butir tak dikenal + centang tak dikenal ----------
{
  const r = applyWaTest(base(), { motivasi: "5" }, "", { motivasi: true, ngawur: true });
  assert(!("error" in r));
  const step = r.state.steps.find((s) => s.stage === "tes_wa")!;
  assert.deepEqual(step.checks, ["motivasi"]); // id tak dikenal dibuang
  const refill = waFormFromStep(rowToStep(JSON.parse(JSON.stringify(stepToRowFields(step)))));
  assert.deepEqual(refill, { checks: { motivasi: true }, scores: { motivasi: "5" }, note: "" });
  assert("error" in applyWaTest(base(), { ngawur: "5" }, "", {}));
  assert("error" in applyWaTest(base(), {}, "catatan saja", { motivasi: true }));
  console.log("2. Tes WA parsial terisi kembali; butir tak dikenal ditolak; tanpa skor ditolak ✓");
}

// --- 3) Baris Tes WA lama (hanya teks detail) tetap terisi kembali --------
{
  const legacy = parseWaDetail("Rata-rata 4.6/5 | motivasi: 5 | tugas: 4 | Siap mulai | gaji nego");
  assert.deepEqual(legacy, {
    checks: {},
    scores: { motivasi: "5", tugas: "4" },
    note: "Siap mulai | gaji nego",
  });
  const fromStep = waFormFromStep({
    stage: "tes_wa", status: "selesai", score: 92,
    notes: "Rata-rata 4.6/5 | motivasi: 5 | tugas: 4 | Siap mulai",
  });
  assert.deepEqual(fromStep.scores, { motivasi: "5", tugas: "4" });
  assert.equal(fromStep.note, "Siap mulai");
  console.log("3. Hasil Tes WA lama (format teks) terisi kembali skor+catatannya ✓");
}

// --- 4) Cadangan localStorage Tes WA dibaca kembali; database menang -----
{
  const ls = JSON.stringify({
    checks: { gaji: true }, scores: { gaji: "3" }, note: "dari perangkat", savedAt: "x",
  });
  assert.deepEqual(initialWaForm(null, ls), {
    checks: { gaji: true }, scores: { gaji: "3" }, note: "dari perangkat",
  });
  assert.deepEqual(
    initialWaForm({ checks: { tugas: true }, scores: { tugas: "5" }, note: "db" }, ls),
    { checks: { tugas: true }, scores: { tugas: "5" }, note: "db" },
  );
  assert.deepEqual(initialWaForm(null, "{rusak"), { checks: {}, scores: {}, note: "" });
  console.log("4. localStorage Tes WA terisi kembali; data database mengalahkan cadangan ✓");
}

// --- 5) Keputusan HRD: 3 pilihan + alasan, simpan -> muat ulang ----------
for (const [decision, reason, status] of [
  ["lanjut", "", "tes_wa"],
  ["cadangan", "", "cadangan"],
  ["tidak", "Tidak memenuhi SIM C", "gugur"],
] as const) {
  const r = applyDecision(base(), decision, reason);
  assert(!("error" in r));
  // Baris applicants sesudah persist(); halaman memuat status+dropReason.
  const row = JSON.parse(JSON.stringify(r.state.applicant)) as PelamarState["applicant"];
  assert.equal(row.status, status);
  assert.equal(decisionFromStatus(row.status), decision);
  assert.equal(row.dropReason, decision === "tidak" ? reason : "");
}
assert("error" in applyDecision(base(), "tidak", "  "));
assert.deepEqual(parseSavedDecision('{"decision":"cadangan","reason":""}'), {
  decision: "cadangan", reason: "",
});
assert.equal(parseSavedDecision('{"decision":"ngawur","reason":"x"}'), null);
console.log("5. Keputusan lanjut/cadangan/tidak+alasan simpan->muat ulang terpilih kembali ✓");

// --- 6) Koreksi Data: semua 11 isian + alasan, simpan -> muat ulang ------
{
  const fields = {
    nama: "Uji Koreksi", email: "baru@contoh.id", noWa: "081299999999",
    domisili: "Sidoarjo", posisi: "Gudang & Pengiriman", usia: "31",
    simC: "TIDAK", pengalamanSablon: "TIDAK", gaji: "3 juta",
    formScore: "55", aiScore: "61",
  };
  const r = applyCorrection(base(), fields, "Data form salah ketik");
  assert(!("error" in r));
  assert.equal(r.changes.length, 11);
  const row = JSON.parse(JSON.stringify(r.state.applicant)) as Record<string, unknown>;
  // Pop-up Koreksi mengisi kembali dari applicant[f] untuk tiap field.
  for (const f of CORRECTABLE_FIELDS) {
    assert.equal(String(row[f]), fields[f], `koreksi ${f} tidak kembali`);
  }
  assert("error" in applyCorrection(base(), { nama: "X" }, ""));
  console.log(`6. Koreksi 11 isian simpan->muat ulang utuh; log: ${r.changes.join("; ")} ✓`);
}

// --- 7) Batalkan aksi: alasan wajib, keadaan (termasuk Tes WA) pulih -----
{
  let state = base();
  const before = structuredClone(state);
  const w = applyWaTest(state, { motivasi: "5", gaji: "1" }, "catatan", { motivasi: true });
  assert(!("error" in w));
  state = w.state;
  const logs: LogEntry[] = [{
    id: 1, applicantId: "APP-UJI", kind: "tes_wa", action: "Tes WA selesai",
    reversalOf: null, snapshot: snapshotOf(before),
  }];
  assert("error" in validateCancel(logs, 1, "  "));
  const verdict = validateCancel(logs, 1, "Salah isi skor");
  assert(!("error" in verdict));
  assert.deepEqual(verdict.restore, before);
  console.log("7. Batal Tes WA wajib alasan; status/tahap/skor/centang pulih persis ✓");
}

// --- 8) Filter Data Pelamar: cari + posisi (dari data) + semua status ----
{
  const mk = (id: string, nama: string, posisi: string, status: Applicant["status"], domisili = "Surabaya") =>
    ({ id, nama, posisi, status, domisili }) as Applicant;
  const list = [
    mk("APP-1", "Andi", "Operator Mesin Sablon", "baru"),
    mk("APP-2", "Budi", "Gudang & Pengiriman", "wawancara"),
    mk("APP-3", "Citra", "Posisi Hasil Koreksi", "dipilih", "Gresik"),
    mk("APP-4", "Dodi", "Bersedia keduanya", "kontrak"),
  ];
  assert.deepEqual(filterApplicants(list, "citra", "Semua", "Semua").map((a) => a.id), ["APP-3"]);
  assert.deepEqual(filterApplicants(list, "", "Posisi Hasil Koreksi", "Semua").map((a) => a.id), ["APP-3"]);
  assert.deepEqual(filterApplicants(list, "", "Semua", "wawancara").map((a) => a.id), ["APP-2"]);
  assert.deepEqual(filterApplicants(list, "", "Semua", "dipilih").map((a) => a.id), ["APP-3"]);
  assert.deepEqual(filterApplicants(list, "gresik", "Semua", "kontrak"), []);
  assert.deepEqual(posisiOptions(list), [
    "Bersedia keduanya", "Gudang & Pengiriman", "Operator Mesin Sablon", "Posisi Hasil Koreksi",
  ]);
  console.log("8. Filter cari/posisi/status (termasuk wawancara, dipilih, kontrak, posisi koreksi) bekerja ✓");
}

console.log("\nSEMUA UJI ISIAN LAMARIN LULUS");
