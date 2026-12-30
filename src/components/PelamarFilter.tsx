"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Applicant } from "@/lib/data";
import { ageOf, STATUS_LABEL, type ApplicantStatus } from "@/lib/data";
import { filterApplicants, posisiOptions } from "@/lib/filter-pelamar";
import { ScoreBadge, StatusBadge } from "@/components/ui";

export default function PelamarFilter({ applicants }: { applicants: Applicant[] }) {
  const [q, setQ] = useState("");
  const [posisi, setPosisi] = useState("Semua");
  const [status, setStatus] = useState("Semua");

  const filtered = useMemo(
    () => filterApplicants(applicants, q, posisi, status),
    [q, posisi, status, applicants],
  );
  const posisiList = useMemo(() => posisiOptions(applicants), [applicants]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari nama, domisili, atau ID…"
          aria-label="Cari pelamar"
          className="min-w-56 flex-1 rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-200"
        />
        <select value={posisi} onChange={(e) => setPosisi(e.target.value)} aria-label="Filter posisi" className="rounded-full border border-line bg-white px-3 py-2 text-sm">
          <option>Semua</option>
          {posisiList.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status" className="rounded-full border border-line bg-white px-3 py-2 text-sm">
          <option value="Semua">Semua status</option>
          {(Object.keys(STATUS_LABEL) as ApplicantStatus[]).map((st) => (
            <option key={st} value={st}>{STATUS_LABEL[st]}</option>
          ))}
        </select>
      </div>
      <p className="mb-4 text-sm text-muted">Menampilkan {filtered.length} dari {applicants.length} pelamar • Campaign CMP-202611-001</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((a) => (
          <Link key={a.id} href={`/pelamar/${a.id}`} className="rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:border-blue-500">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold leading-snug">{a.nama}</h3>
                <p className="mt-0.5 text-xs text-muted">{a.id} • {a.timestamp}</p>
              </div>
              <ScoreBadge score={a.aiScore} />
            </div>
            <p className="mt-3 text-sm">{a.posisi}</p>
            <p className="text-sm text-muted">{a.domisili}</p>
            <p className="mt-1 text-xs text-muted">
              Umur {ageOf(a) ?? "—"} tahun • SIM C: {a.simC} • Gaji: {a.gaji}
            </p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <StatusBadge status={a.status} />
              <span className="text-xs font-semibold text-blue-800">Lihat CV &amp; Detail →</span>
            </div>
          </Link>
        ))}
      </div>
      {filtered.length === 0 && <p className="py-8 text-center text-sm text-muted">Tidak ada pelamar yang cocok dengan filter.</p>}
    </div>
  );
}
