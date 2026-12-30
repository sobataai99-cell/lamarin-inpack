import { connection } from "next/server";
import { loadApplicants, loadWaTests } from "@/lib/data";
import ScreeningClient from "@/components/ScreeningClient";

export default async function ScreeningPage() {
  await connection();
  const [applicants, waTests] = await Promise.all([loadApplicants(), loadWaTests()]);
  // Antrean: yang sudah masuk tahap berikutnya — Layak Dihubungi, Tes WA,
  // Wawancara — plus Cadangan dan Prioritas AI (skor >= 80) agar tidak terlewat.
  const queue = applicants.filter(
    (a) => ["layak", "tes_wa", "wawancara"].includes(a.status) || (a.aiScore ?? 0) >= 80,
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-blue-800">Menu 3 — Screening</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0a0f38] md:text-3xl">Screening Kandidat</h1>
        <p className="mt-1 text-sm text-muted">
          Tahapan: Berkas Lolos → Rekomendasi AI → Tes WA → Wawancara → Masa Percobaan / Training → Kontrak Kerja.
          Pilih kandidat di antrean, lakukan Tes WA, catat hasilnya, lalu lanjutkan ke Wawancara.
        </p>
      </div>
      <ScreeningClient queue={queue} waTests={waTests} />
    </div>
  );
}
