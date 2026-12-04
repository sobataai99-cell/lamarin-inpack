import Link from "next/link";
import { applicants, campaign, dashboardStats, sheetFunnel } from "@/lib/data";
import { Card, SectionTitle } from "@/components/ui";


function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export default function DashboardPage() {
  const stats = dashboardStats();
  const maxDay = Math.max(...stats.perDay.map((d) => d.count), 1);
  const funnel = [
    { label: "Pelamar Masuk", value: sheetFunnel.masuk },
    { label: "Layak Dihubungi", value: sheetFunnel.layakDihubungi },
    { label: "Info WA Terkirim", value: sheetFunnel.infoWaTerkirim },
    { label: "Kandidat Lanjut", value: sheetFunnel.kandidatLanjut },
    { label: "Tes WA Selesai", value: sheetFunnel.tesWaSelesai },
    { label: "Dipilih", value: sheetFunnel.diterima },
    { label: "Cadangan", value: stats.cadangan },
    { label: "Gugur", value: sheetFunnel.gugur },
  ];
  const conversion = sheetFunnel.masuk ? Math.round((sheetFunnel.tesWaSelesai / sheetFunnel.masuk) * 100) : 0;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-gold-light bg-white p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-widest text-gold">Campaign Terbaru</p>
        <h1 className="mt-1 text-2xl font-bold md:text-3xl">{campaign.name}</h1>
        <p className="mt-1 text-sm text-muted">
          {campaign.id} • {campaign.positions} • Dibuat {campaign.created} • Status: {campaign.status}
        </p>
        <p className="mt-3 text-sm leading-relaxed">
          Total seluruh data dalam 1 campaign ini, dari semua platform:{" "}
          <strong>{applicants.length} pelamar</strong>. Sumber: {campaign.sources.join(", ")}.
          Perlu dicatat: Form lamaran tidak mencatat sumber per pelamar, jadi peringkat
          platform per pelamar belum bisa dihitung — tambahkan pertanyaan “Dari mana Anda
          tahu lowongan ini?” di Form agar peringkatnya akurat.
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total Pelamar" value={applicants.length} sub="Semua platform, campaign terbaru" />
        <Stat label="Pelamar Baru Hari Ini" value={stats.perDay.at(-1)?.count ?? 0} sub={stats.perDay.at(-1)?.day ?? ""} />
        <Stat label="Sudah Lanjut Tahap Berikutnya" value={sheetFunnel.kandidatLanjut} sub="Kandidat lanjut ke Tes WA / Wawancara" />
        <Stat label="Dipilih / Cadangan" value={`${sheetFunnel.diterima} / ${stats.cadangan}`} sub="Target terisi 0 dari 6 orang" />
      </div>

      <Card>
        <SectionTitle title="Corong Rekrutmen" sub={`Angka resmi dari tab Dashboard Rekrutmen di Sheet. Konversi Masuk → Tes WA Selesai: ${conversion}%.`} />
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {funnel.map((f) => (
            <li key={f.label} className="rounded-xl bg-ivory px-4 py-3">
              <p className="text-xs font-semibold text-muted">{f.label}</p>
              <p className="text-2xl font-bold">{f.value}</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream">
                <div className="h-full rounded-full bg-gold" style={{ width: `${sheetFunnel.masuk ? Math.round((f.value / sheetFunnel.masuk) * 100) : 0}%` }} />
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-muted">
          Catatan: status per pelamar di Sheet memberi 19 Baru, 1 Layak Dihubungi, 2 Tes WA Selesai,
          dan 7 Gugur — angka “Layak Dihubungi 6” di Dashboard Sheet mencakup kandidat yang sudah
          dihubungi lewat WA di bagian bawah tab Screening. Gunakan angka corong di atas untuk
          rapat, dan kartu pelamar untuk tindak lanjut per orang.
        </p>
      </Card>

      <Card>
        <SectionTitle title="Pelamar Baru Harian" sub="Jumlah pelamar per hari berdasarkan Timestamp Form." />
        <div className="flex items-end gap-2" role="img" aria-label="Grafik pelamar baru harian">
          {stats.perDay.map((d) => (
            <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-xs font-bold">{d.count}</span>
              <div className="w-full rounded-t bg-gold" style={{ height: `${Math.max(8, (d.count / maxDay) * 120)}px` }} />
              <span className="text-center text-[11px] leading-tight text-muted">{d.day}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Menunggu Terlalu Lama" sub={`${stats.waiting.length} pelamar masih berstatus Baru dan masuk sebelum 21 Nov 2026 — segera hubungi atau putuskan.`} />
          {stats.waiting.length === 0 ? (
            <p className="text-sm text-muted">Tidak ada yang menunggu terlalu lama.</p>
          ) : (
            <ul className="divide-y divide-line">
              {stats.waiting.slice(0, 8).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                  <div>
                    <Link href={`/pelamar/${a.id}`} className="text-sm font-semibold hover:text-gold">{a.nama}</Link>
                    <p className="text-xs text-muted">{a.timestamp} • {a.posisi} • Skor {a.aiScore ?? "—"}</p>
                  </div>
                  <Link href={`/pelamar/${a.id}`} className="shrink-0 rounded-full border border-line px-3 py-1 text-xs font-bold">Proses →</Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted">
            Saran HRD: kandidat yang menunggu lebih dari 3 hari tanpa kabar cenderung menerima
            tawaran lain. Prioritaskan skor AI 80+ dulu.
          </p>
        </Card>

        <div className="space-y-4">
          <Card>
            <SectionTitle title="Target vs Terisi" sub="Target campaign: 6 orang (3 Operator Sablon, 3 Gudang & Pengiriman)." />
            <p className="text-sm"><strong>0 dari 6</strong> terisi — belum ada yang Dipilih, belum ada yang mulai kerja.</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream">
              <div className="h-full bg-gold" style={{ width: "0%" }} />
            </div>
            <p className="mt-2 text-xs text-muted">
              Prioritas {stats.prioritas} pelamar (skor AI 80+) dan Cadangan {stats.cadangan} pelamar siap diproses ke Tes WA.
            </p>
          </Card>
          <Card>
            <SectionTitle title="Platform & Alasan Gugur" sub="Sumber campaign dan titik gugur terbanyak." />
            <p className="text-sm leading-relaxed">
              <strong>Platform campaign:</strong> {campaign.sources.join(", ")}.
            </p>
            <p className="mt-2 text-sm leading-relaxed">
              <strong>Gugur terbanyak:</strong> Screening Awal — {stats.gugur.length} pelamar.
              Penyebab yang tercatat: skor form di bawah 50, tidak memenuhi syarat wajib
              (SIM C untuk Gudang), dan rekomendasi “TIDAK LOLOS”. Perbaiki dengan menulis
              syarat SIM C dan usia di iklan lowongan sejak awal.
            </p>
            <p className="mt-2 text-sm">
              <strong>Rekomendasi AI:</strong> Prioritas {stats.prioritas} • Cadangan {stats.cadangan} • Review manual 9 • Tidak lolos 6.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
