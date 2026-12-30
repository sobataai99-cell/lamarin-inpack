/**
 * Uji standar pembalikan LamarIn tanpa menyentuh data live:
 * mensimulasikan persis alur Server Action (snapshot → aksi → batal →
 * pulih) memakai fungsi inti yang sama (src/lib/reversal-core.ts).
 * Jalankan: npx tsx scripts/test-pembalikan.ts
 */
import assert from "node:assert";
import {
  applyCorrection,
  applyDecision,
  applyWaTest,
  snapshotOf,
  validateCancel,
  type LogEntry,
  type PelamarState,
} from "../src/lib/reversal-core";

let state: PelamarState = {
  applicant: {
    status: "layak", dropReason: "", dropStage: "", nama: "Uji Coba", email: "uji@contoh.id",
    noWa: "081200000000", domisili: "Surabaya", posisi: "Operator Mesin Sablon", usia: 25,
    simC: "YA", pengalamanSablon: "YA", gaji: "2,5 juta", formScore: 70, aiScore: 80,
  },
  steps: [{ stage: "berkas", status: "selesai", score: null, notes: "" }],
};
const awal = structuredClone(state);
const logs: LogEntry[] = [];
let nextId = 1;
function catat(kind: string, action: string, before: PelamarState, reversalOf: number | null = null) {
  const entry: LogEntry = {
    id: nextId++, applicantId: "APP-UJI", kind, action, reversalOf,
    snapshot: snapshotOf(before),
  };
  logs.push(entry);
  return entry;
}
function batalkan(id: number, reason: string) {
  const verdict = validateCancel(logs, id, reason);
  if ("error" in verdict) return verdict;
  const before = state;
  state = structuredClone(verdict.restore);
  catat("batal", `BATAL: ${verdict.target.action}`, before, id);
  return { ok: true as const };
}

// 1) Keputusan lanjut → status tes_wa + tahap/antrean tes_wa "sedang"
let before = structuredClone(state);
let r = applyDecision(state, "lanjut", "");
assert(!("error" in r));
state = r.state;
const logKeputusan = catat("keputusan", r.label, before);
assert.equal(state.applicant.status, "tes_wa");
assert.equal(state.steps.find((s) => s.stage === "tes_wa")?.status, "sedang");
console.log("1. Keputusan lanjut: status=tes_wa, tahap tes_wa=sedang (masuk antrean Screening) ✓");

// 2) Tes WA skor 5,4,5,4,5 → rata-rata 4.6, skor tahap 92
before = structuredClone(state);
const w = applyWaTest(state, { motivasi: "5", tugas: "4", masalah: "5", fleksibel: "4", gaji: "5" }, "Siap mulai");
assert(!("error" in w));
state = w.state;
const logTes = catat("tes_wa", "Tes WA selesai", before);
assert.equal(w.avg, "4.6");
assert.equal(state.steps.find((s) => s.stage === "tes_wa")?.score, 92);
console.log("2. Tes WA: rata-rata 4.6/5, skor tahap 92 ✓");

// Skor di luar batas ditolak (batas kumulatif)
const wBad = applyWaTest(state, { motivasi: "9" }, "");
assert("error" in wBad);
console.log(`3. Skor 9 ditolak: "${wBad.error}" ✓`);

// 4) Batalkan keputusan padahal Tes WA sesudahnya masih aktif → ditolak (rantai)
const tolakRantai = batalkan(logKeputusan.id, "salah klik");
assert("error" in tolakRantai);
console.log(`4. Batal keputusan sebelum Tes WA dibatalkan ditolak: "${tolakRantai.error}" ✓`);

// 5) Batalkan Tes WA → skor/tahap kembali "sedang" tanpa skor, status tetap tes_wa
const b1 = batalkan(logTes.id, "Salah isi skor");
assert(!("error" in b1));
assert.equal(state.applicant.status, "tes_wa");
assert.deepEqual(state.steps.find((s) => s.stage === "tes_wa"),
  { stage: "tes_wa", status: "sedang", score: null, notes: "" });
console.log("5. Batal Tes WA: skor hilang, tahap kembali sedang, status tetap tes_wa ✓");

// 6) Undo kedua atas catatan yang sama → ditolak jelas
const b2 = batalkan(logTes.id, "klik lagi");
assert("error" in b2 && /sudah dibatalkan/.test(b2.error));
console.log(`6. Undo kedua ditolak: "${b2.error}" ✓`);

// 7) Batalkan keputusan → keadaan persis seperti sebelum keputusan
const b3 = batalkan(logKeputusan.id, "Salah klik, kandidat belum diputuskan");
assert(!("error" in b3));
assert.deepEqual(state, awal);
console.log("7. Batal keputusan: status/tahap/skor persis keadaan awal (layak, tanpa tahap tes_wa) ✓");

// 8) Keputusan tidak tanpa alasan ditolak; dengan alasan tersimpan; batal memulihkan
assert("error" in applyDecision(state, "tidak", "  "));
before = structuredClone(state);
r = applyDecision(state, "tidak", "Tidak memenuhi SIM C");
assert(!("error" in r));
state = r.state;
const logGugur = catat("keputusan", r.label, before);
assert.equal(state.applicant.status, "gugur");
assert.equal(state.applicant.dropReason, "Tidak memenuhi SIM C");
assert(!("error" in batalkan(logGugur.id, "Ternyata SIM C ada")));
assert.deepEqual(state, awal);
console.log("8. Tidak Dilanjutkan wajib alasan; batal memulihkan status + menghapus alasan gugur ✓");

// 9) Koreksi data berlog lama→baru, berbatas, bisa dibatalkan
before = structuredClone(state);
const c = applyCorrection(state, { noWa: "081299999999", aiScore: "85" }, "No WA salah ketik; skor AI hasil cek ulang CV");
assert(!("error" in c));
state = c.state;
const logKoreksi = catat("koreksi", "Koreksi Data Pelamar", before);
assert.deepEqual(c.changes, ["No WA: 081200000000 → 081299999999", "Skor AI: 80 → 85"]);
assert("error" in applyCorrection(state, { aiScore: "150" }, "coba"));
assert("error" in applyCorrection(state, { usia: "9" }, "coba"));
assert("error" in applyCorrection(state, { nama: "X" }, ""));
console.log(`9. Koreksi berlog: ${c.changes.join("; ")}; skor 150 & usia 9 & tanpa alasan ditolak ✓`);
assert(!("error" in batalkan(logKoreksi.id, "Koreksi keliru")));
assert.deepEqual(state, awal);
console.log("10. Batal koreksi: data kembali persis awal ✓");

// 11) History utuh: asal tetap ada, pembalik terhubung
const batal = logs.filter((l) => l.kind === "batal");
assert.equal(batal.length, 4);
assert(batal.every((l) => l.reversalOf !== null));
console.log(`11. History: ${logs.length} catatan, ${batal.length} pembalik terhubung ke asal, tidak ada yang dihapus ✓`);

console.log("\nSEMUA UJI PEMBALIKAN LAMARIN LULUS");
