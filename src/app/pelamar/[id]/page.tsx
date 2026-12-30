import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ageOf, loadActivityLog, loadApplicant, requirementChecklist, STAGES } from "@/lib/data";
import { Card, ScoreBadge, SectionTitle, StatusBadge } from "@/components/ui";
import DetailActions from "@/components/DetailActions";
import HistoryList from "@/components/HistoryList";
import { CorrectDataButton } from "@/components/ReversalUi";


export default async function PelamarDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await connection();
  const a = await loadApplicant(id);
  if (!a) notFound();
  const history = await loadActivityLog(id);
  const checklist = requirementChecklist(a);
  const passed = checklist.filter((c) => c.ok).length;

  return (
    <div className="space-y-6">
      <Link href="/pelamar" className="text-sm font-semibold text-blue-800 hover:underline">← Kembali ke Data Pelamar</Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">{a.nama}</h1>
          <p className="mt-1 text-sm text-muted">
            {a.id} • Campaign {a.campaignId} • Masuk {a.timestamp} • Sumber: {a.source}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={a.status} />
          <span className="text-sm text-muted">Skor AI</span>
          <ScoreBadge score={a.aiScore} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Detail Pelamar" />
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted">Umur</dt><dd className="font-semibold">{ageOf(a) ?? "—"} tahun{ageOf(a) ? ` (${a.tempatTanggalLahir || a.usiaAsli})` : ""}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Alamat / Domisili</dt><dd className="text-right font-semibold">{a.domisili}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Posisi dilamar</dt><dd className="text-right font-semibold">{a.posisi}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Pengalaman sablon</dt><dd className="font-semibold">{a.pengalamanSablon}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">SIM C aktif</dt><dd className="font-semibold">{a.simC}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Kerja terakhir</dt><dd className="text-right font-semibold">{a.kerjaTerakhir}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Sebab keluar</dt><dd className="text-right">{a.sebabKeluar}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Kisaran gaji</dt><dd className="font-semibold">{a.gaji}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">No WA</dt><dd className="font-semibold">{a.noWa}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">Email</dt><dd className="font-semibold">{a.email}</dd></div>
          </dl>
          <p className="mt-4 text-sm leading-relaxed"><strong>Jobdesk sebelumnya:</strong> {a.jobdesk || "—"}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={a.cvLink} target="_blank" rel="noreferrer" className="rounded-xl bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900">Buka CV (Drive)</a>
            <a href="https://drive.google.com/drive/folders/1qQWLXg5KFiILNApjWedeRmpchPo0basQ" target="_blank" rel="noreferrer" className="rounded-full border border-line bg-white px-4 py-2 text-sm font-bold">Buka Folder Lamaran</a>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <SectionTitle title={`Checklist Persyaratan — ${passed} dari ${checklist.length} terpenuhi`} sub="Sesuai kriteria MasterCampaign CMP-202611-001." />
            <ul className="space-y-2">
              {checklist.map((c) => (
                <li key={c.label} className="flex items-start gap-2 text-sm">
                  <span aria-hidden>{c.ok ? "✓" : "✕"}</span>
                  <span><strong>{c.label}</strong><br /><span className="text-muted">{c.detail}</span></span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <SectionTitle title="Rekomendasi AI" sub="Skor dari jawaban Form + kualitas / prestasi CV (sesuai tab Screening di Sheet)." />
            <p className="text-sm"><strong>Skor Form:</strong> {a.formScore ?? "—"} / 100 • <strong>Rekomendasi:</strong> {a.aiRecommendation || "—"}</p>
            <p className="mt-1 text-sm text-muted">Kesesuaian posisi: {a.aiNotes || "—"}</p>
            {a.status === "gugur" && (
              <p className="mt-2 text-sm text-red-700"><strong>Alasan gugur:</strong> {a.dropReason || a.dropStage || "—"}</p>
            )}
            <ol className="mt-3 flex flex-wrap gap-1.5">
              {STAGES.map((s, i) => (
                <li key={s.id} className="rounded-full bg-cream px-2.5 py-1 text-xs font-semibold">{i + 1}. {s.label}</li>
              ))}
            </ol>
          </Card>
          <Card>
            <DetailActions applicant={a} />
            <div className="mt-3 border-t border-slate-100 pt-3">
              <CorrectDataButton applicant={a} />
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <SectionTitle
          title="Riwayat & Audit Pelamar"
          sub="Keputusan, Tes WA, koreksi, dan pembatalan — catatan asal tetap terbaca berlabel BATAL. Batalkan membalik status, tahap/antrean, dan skor ke keadaan sebelum aksi."
        />
        <HistoryList entries={history} />
      </Card>
    </div>
  );
}
