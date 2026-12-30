import { connection } from "next/server";
import { loadActivityLog } from "@/lib/data";
import { Card, SectionTitle } from "@/components/ui";
import HistoryList from "@/components/HistoryList";

export default async function AuditPage() {
  await connection();
  const entries = await loadActivityLog(undefined, 200);
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-blue-800">Menu 4 — Audit Log</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0a0f38] md:text-3xl">Audit Log</h1>
        <p className="mt-1 text-sm text-muted">
          Semua keputusan HRD, hasil Tes WA, koreksi data, dan pembatalan tercatat di sini —
          siapa, kapan, dan alasannya. Catatan yang dibatalkan tetap terbaca berlabel BATAL;
          tombol Batalkan membalik status, tahap, dan skor pelamar ke keadaan sebelum aksi itu.
        </p>
      </div>
      <Card>
        <SectionTitle title={`Catatan Terbaru (${entries.length})`} sub="Terbaru di atas, waktu WIB." />
        <HistoryList entries={entries} showApplicant />
      </Card>
    </div>
  );
}
