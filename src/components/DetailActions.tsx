"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Applicant } from "@/lib/data";
import { waChatLink } from "@/lib/data";
import { saveDecision } from "@/app/actions";
import { decisionFromStatus, parseSavedDecision } from "@/lib/reversal-core";

/**
 * Keputusan HRD tersimpan di database Neon (Server Action) supaya Ifa dan
 * Amir melihat keputusan yang sama di semua perangkat. Bila database belum
 * terhubung, keputusan disimpan di localStorage perangkat ini saja.
 */
export default function DetailActions({ applicant }: { applicant: Applicant }) {
  const router = useRouter();
  const [decision, setDecision] = useState<string>(() => decisionFromStatus(applicant.status));
  const [reason, setReason] = useState(applicant.dropReason ?? "");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Cadangan bila belum ada keputusan di database: baca localStorage lama.
    if (decision) return;
    try {
      const d = parseSavedDecision(localStorage.getItem(`supertim-decision-${applicant.id}`));
      if (d) {
        setDecision(d.decision);
        setReason(d.reason);
      }
    } catch {
      /* abaikan */
    }
  }, [applicant.id, decision]);

  async function save(next: string) {
    // "Tidak Dilanjutkan" wajib beralasan: klik pertama hanya membuka
    // isian alasan, keputusan tersimpan lewat tombol Simpan Keputusan.
    if (next === "tidak" && !reason.trim()) {
      setDecision("tidak");
      setSaved("Isi alasan dulu, lalu klik Simpan Keputusan.");
      return;
    }
    setDecision(next);
    setBusy(true);
    const res = await saveDecision(
      applicant.id,
      next as "lanjut" | "cadangan" | "tidak",
      next === "tidak" ? reason : "",
    );
    setBusy(false);
    if (res.ok) {
      try {
        localStorage.removeItem(`supertim-decision-${applicant.id}`);
      } catch {
        /* abaikan */
      }
      setSaved(
        next === "lanjut"
          ? "Keputusan tersimpan di database — kandidat masuk antrean Screening, terlihat di semua perangkat."
          : next === "cadangan"
            ? "Keputusan tersimpan di database — kandidat masuk daftar Cadangan, terlihat di semua perangkat."
            : "Keputusan tersimpan di database — kandidat ditandai Tidak Dilanjutkan, terlihat di semua perangkat.",
      );
      router.refresh();
      return;
    }
    if (res.error && res.error !== "Database belum terhubung") {
      setSaved(res.error);
      return;
    }
    try {
      localStorage.setItem(
        `supertim-decision-${applicant.id}`,
        JSON.stringify({ decision: next, reason }),
      );
    } catch {
      /* abaikan */
    }
    setSaved(
      "Database belum terhubung — keputusan tersimpan di perangkat ini saja dan terisi kembali di halaman ini, tetapi status pelamar dan antrean Screening belum berubah sampai database terhubung.",
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-bold">Keputusan HRD</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => save("lanjut")} className={`rounded-full px-4 py-2 text-sm font-bold ${decision === "lanjut" ? "bg-emerald-700 text-white" : "border border-line bg-white"}`}>
          Lanjut ke Screening
        </button>
        <button type="button" disabled={busy} onClick={() => save("cadangan")} className={`rounded-full px-4 py-2 text-sm font-bold ${decision === "cadangan" ? "bg-amber-600 text-white" : "border border-line bg-white"}`}>
          Cadangan
        </button>
        <button type="button" disabled={busy} onClick={() => save("tidak")} className={`rounded-full px-4 py-2 text-sm font-bold ${decision === "tidak" ? "bg-red-700 text-white" : "border border-line bg-white"}`}>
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
          <button
            type="button"
            disabled={busy || !reason.trim()}
            onClick={() => save("tidak")}
            className="mt-2 rounded-full bg-red-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            Simpan Keputusan
          </button>
        </label>
      )}
      {saved && (
        <p className="text-sm font-semibold text-emerald-700">{saved}</p>
      )}
      {busy && <p className="text-sm text-muted">Menyimpan…</p>}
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
