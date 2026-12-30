"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Applicant } from "@/lib/data";
import { STAGES, WA_GREETING, waBusinessLink, waChatLink } from "@/lib/data";
import { ScoreBadge, StatusBadge } from "@/components/ui";
import { saveWaTest } from "@/app/actions";
import { initialWaForm, type WaForm } from "@/lib/reversal-core";

const WA_TESTS = [
  { id: "motivasi", label: "Motivasi & komitmen bekerja (1–5)" },
  { id: "tugas", label: "Kesiapan tugas & mulai kerja (1–5)" },
  { id: "masalah", label: "Respons saat ada masalah / teguran (1–5)" },
  { id: "fleksibel", label: "Kerja sama & fleksibilitas lintas bagian (1–5)" },
  { id: "gaji", label: "Ekspektasi & kesiapan gaji (1–5)" },
];

const WA_TEMPLATE = `${WA_GREETING} Terima kasih sudah melamar di Inpack Solution. Saya Ifa, admin rekrutmen. Boleh saya lanjutkan dengan Tes WA singkat? Ada 5 pertanyaan, mohon dijawab sejujur-jujurnya ya.`;

export default function ScreeningClient({
  queue,
  waTests,
}: {
  queue: Applicant[];
  /** Hasil Tes WA tersimpan di database per pelamar, untuk isi kembali form. */
  waTests: Record<string, WaForm>;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState(queue[0]?.id ?? "");
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [scores, setScores] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);

  const selected = queue.find((a) => a.id === selectedId) ?? queue[0];

  // Isi kembali form dari hasil tersimpan setiap ganti kandidat / muat
  // ulang: database menang, cadangan localStorage bila database belum
  // terhubung. Ref supaya refresh sesudah simpan tidak menimpa ketikan.
  const waTestsRef = useRef(waTests);
  useEffect(() => {
    waTestsRef.current = waTests;
  }, [waTests]);
  const shownId = selected?.id ?? "";
  useEffect(() => {
    let localRaw: string | null = null;
    try {
      localRaw = localStorage.getItem(`supertim-teswa-${shownId}`);
    } catch {
      /* abaikan */
    }
    const form = initialWaForm(waTestsRef.current[shownId], localRaw);
    setChecks(form.checks);
    setScores(form.scores);
    setNote(form.note);
    setSaved("");
  }, [shownId]);

  if (!selected) {
    return <p className="py-8 text-center text-sm text-muted">Belum ada kandidat di antrean Screening. Lanjutkan pelamar dari menu Data Pelamar.</p>;
  }

  const doneCount = WA_TESTS.filter((t) => checks[t.id]).length;
  const avgScore =
    WA_TESTS.map((t) => Number(scores[t.id] ?? 0)).filter((n) => n > 0).length > 0
      ? (
          WA_TESTS.reduce((s, t) => s + (Number(scores[t.id]) || 0), 0) /
          Math.max(1, WA_TESTS.filter((t) => scores[t.id]).length)
        ).toFixed(1)
      : "—";

  async function saveResult() {
    setBusy(true);
    const res = await saveWaTest(selected.id, { checks, scores, note });
    setBusy(false);
    if (res.ok) {
      try {
        localStorage.removeItem(`supertim-teswa-${selected.id}`);
      } catch {
        /* abaikan */
      }
      setSaved(`Hasil Tes WA ${selected.nama} tersimpan di database (rata-rata ${res.avg ?? avgScore}/5), terlihat di semua perangkat. Salah isi? Simpan ulang sebagai koreksi, atau batalkan dari Riwayat di detail pelamar / menu Audit Log.`);
      router.refresh();
      return;
    }
    if (res.error && res.error !== "Database belum terhubung") {
      setSaved(res.error);
      return;
    }
    try {
      localStorage.setItem(
        `supertim-teswa-${selected.id}`,
        JSON.stringify({ checks, scores, note, savedAt: new Date().toISOString() }),
      );
    } catch {
      /* abaikan */
    }
    setSaved(`Database belum terhubung — hasil Tes WA ${selected.nama} tersimpan di perangkat ini saja (rata-rata ${avgScore}/5) dan terisi kembali di perangkat ini, belum terlihat di perangkat lain.`);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-2 lg:col-span-1">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted">Antrean Screening ({queue.length})</h2>
        {queue.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setSelectedId(a.id)}
            className={`w-full rounded-2xl border p-4 text-left shadow-sm ${a.id === selected.id ? "border-blue-800 bg-white" : "border-line bg-white/70"}`}
          >
            <span className="flex items-center justify-between gap-2">
              <strong className="text-sm">{a.nama}</strong>
              <ScoreBadge score={a.aiScore} />
            </span>
            <span className="mt-1 block text-xs text-muted">{a.posisi} • {a.timestamp}</span>
            <span className="mt-2 block"><StatusBadge status={a.status} /></span>
          </button>
        ))}
      </div>

      <div className="space-y-4 lg:col-span-2">
        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{selected.nama}</h2>
              <p className="text-sm text-muted">{selected.id} • {selected.posisi} • {selected.domisili} • Umur {selected.usia ?? "—"} tahun</p>
            </div>
            <Link href={`/pelamar/${selected.id}`} className="rounded-full border border-line px-3 py-1 text-xs font-bold">Lihat Detail →</Link>
          </div>
          <ol className="mt-4 flex flex-wrap gap-1.5">
            {STAGES.map((s, i) => (
              <li key={s.id} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${i <= 2 ? "bg-blue-800 text-white" : "bg-cream"}`}>
                {i + 1}. {s.label}
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={waChatLink(selected, "Saya lanjutkan dengan Tes WA singkat ya. Mohon dijawab sejujur-jujurnya.")} target="_blank" rel="noreferrer" className="rounded-full bg-charcoal px-4 py-2 text-sm font-bold text-white">
              Chat WhatsApp Pelamar
            </a>
            <a href={waBusinessLink(WA_TEMPLATE)} target="_blank" rel="noreferrer" className="rounded-xl border border-blue-800 px-4 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-100">
              Chat via WA Bisnis (+62 896-7171-2020)
            </a>
            <a href={selected.cvLink} target="_blank" rel="noreferrer" className="rounded-xl bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900">Buka CV</a>
            <a href="https://drive.google.com/drive/folders/1qQWLXg5KFiILNApjWedeRmpchPo0basQ" target="_blank" rel="noreferrer" className="rounded-full border border-line bg-white px-4 py-2 text-sm font-bold">Buka Surat Lamaran</a>
          </div>
          <p className="mt-3 rounded-xl bg-ivory p-3 text-xs leading-relaxed text-muted">
            Template WA Bisnis: “{WA_TEMPLATE}” — tombol di atas membuka wa.me/6289671712020
            dengan pesan terisi otomatis. Kirim massal otomatis tidak termasuk versi pertama;
            pengiriman dilakukan dari perangkat HRD.
          </p>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
          <h3 className="font-bold">Rangkaian Tes WA — {doneCount} dari {WA_TESTS.length} selesai</h3>
          <p className="mt-0.5 text-sm text-muted">Nilai setiap jawaban 1–5. Rata-rata saat ini: {avgScore} / 5.</p>
          {waTests[selected.id] && (
            <p className="mt-1 text-xs font-semibold text-emerald-700">
              Hasil tersimpan sebelumnya terisi kembali di bawah ini — mengubah lalu menyimpan lagi tercatat sebagai koreksi.
            </p>
          )}
          <ul className="mt-4 space-y-3">
            {WA_TESTS.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-ivory px-3 py-2">
                <label className="flex flex-1 items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={Boolean(checks[t.id])} onChange={(e) => setChecks((c) => ({ ...c, [t.id]: e.target.checked }))} />
                  {t.label}
                </label>
                <select
                  value={scores[t.id] ?? ""}
                  onChange={(e) => setScores((s) => ({ ...s, [t.id]: e.target.value }))}
                  aria-label={`Skor ${t.label}`}
                  className="rounded-lg border border-line bg-white px-2 py-1 text-sm"
                >
                  <option value="">Skor</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
          <label className="mt-4 block text-sm font-semibold">
            Catat Hasil Tes
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Contoh: Motivasi kuat, siap mulai 1 Des, batas gaji minimum 2,5 juta…"
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal"
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={saveResult} className="rounded-xl bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50">Simpan Hasil Tes WA</button>
            <span className="text-xs text-muted self-center">Keputusan lanjut / cadangan / tidak dilanjutkan diatur dari detail pelamar di menu Data Pelamar.</span>
          </div>
          {saved && <p className="mt-3 text-sm font-semibold text-emerald-700">{saved}</p>}
        </section>
      </div>
    </div>
  );
}
