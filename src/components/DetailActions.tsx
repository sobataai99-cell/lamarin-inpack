"use client";

import { useEffect, useState } from "react";
import type { Applicant } from "@/lib/data";
import { waChatLink } from "@/lib/data";

/**
 * Keputusan HRD disimpan di localStorage (mode seed / tanpa Neon).
 * Di deploy dengan Neon, ganti dengan Server Action yang menulis
 * ke tabel applicants + activity_log (lihat README).
 */
export default function DetailActions({ applicant }: { applicant: Applicant }) {
  const [decision, setDecision] = useState<string>("");
  const [reason, setReason] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`supertim-decision-${applicant.id}`);
      if (raw) {
        const d = JSON.parse(raw) as { decision: string; reason: string };
        setDecision(d.decision);
        setReason(d.reason);
      }
    } catch {
      /* abaikan */
    }
  }, [applicant.id]);

  function save(next: string) {
    setDecision(next);
    try {
      localStorage.setItem(
        `supertim-decision-${applicant.id}`,
        JSON.stringify({ decision: next, reason }),
      );
    } catch {
      /* abaikan */
    }
    setSaved(true);
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-bold">Keputusan HRD</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => save("lanjut")} className={`rounded-full px-4 py-2 text-sm font-bold ${decision === "lanjut" ? "bg-emerald-700 text-white" : "border border-line bg-white"}`}>
          Lanjut ke Screening
        </button>
        <button type="button" onClick={() => save("cadangan")} className={`rounded-full px-4 py-2 text-sm font-bold ${decision === "cadangan" ? "bg-amber-600 text-white" : "border border-line bg-white"}`}>
          Cadangan
        </button>
        <button type="button" onClick={() => save("tidak")} className={`rounded-full px-4 py-2 text-sm font-bold ${decision === "tidak" ? "bg-red-700 text-white" : "border border-line bg-white"}`}>
          Tidak Dilanjutkan
        </button>
      </div>
      {decision === "tidak" && (
        <label className="block text-sm font-semibold">
          Alasan tidak dilanjutkan (wajib)
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Contoh: Tidak memenuhi SIM C untuk Gudang"
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal"
          />
        </label>
      )}
      {saved && (
        <p className="text-sm font-semibold text-emerald-700">
          Keputusan tersimpan di perangkat ini{decision === "lanjut" ? " — kandidat masuk antrean Screening." : decision === "cadangan" ? " — kandidat masuk daftar Cadangan." : " — kandidat ditandai Tidak Dilanjutkan."}
        </p>
      )}
      <a
        href={waChatLink(applicant, "Apakah Anda masih berminat dan bisa hadir untuk tahap berikutnya?")}
        target="_blank"
        rel="noreferrer"
        className="inline-block rounded-full bg-charcoal px-4 py-2 text-sm font-bold text-white"
      >
        Chat WhatsApp Pelamar
      </a>
    </div>
  );
}
