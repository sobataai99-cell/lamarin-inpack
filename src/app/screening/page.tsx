import { applicants } from "@/lib/data";
import ScreeningClient from "@/components/ScreeningClient";


export default function ScreeningPage() {
  // Antrean: yang sudah masuk tahap berikutnya — Layak Dihubungi, Tes WA,
  // Wawancara — plus Cadangan dan Prioritas AI (skor >= 80) agar tidak terlewat.
  const queue = applicants.filter(
    (a) => ["layak", "tes_wa", "wawancara"].includes(a.status) || (a.aiScore ?? 0) >= 80,
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-gold">Menu 3 — Screening</p>
        <h1 className="mt-1 text-2xl font-bold md:text-3xl">Screening Kandidat</h1>
        <p className="mt-1 text-sm text-muted">
          Tahapan: Berkas Lolos → Rekomendasi AI → Tes WA → Wawancara → Masa Percobaan / Training → Kontrak Kerja.
          Pilih kandidat di antrean, lakukan Tes WA, catat hasilnya, lalu lanjutkan ke Wawancara.
        </p>
      </div>
      <ScreeningClient queue={queue} />
    </div>
  );
}
