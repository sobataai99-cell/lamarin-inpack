"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import type { Applicant } from "@/lib/data";
import { cancelAction, correctApplicant } from "@/app/actions";
import { CORRECTABLE_FIELDS, FIELD_LABEL, type CorrectableField } from "@/lib/reversal-core";

/**
 * Pop-up konfirmasi gaya ERP: di tengah halaman (portal ke body),
 * kepala gradien biru, tombol Batal/Proses menempel di bawah, tidak
 * tertutup klik luar, gagal validasi pop-up tetap terbuka dengan pesan
 * dan isian dipertahankan, tombol nonaktif selama proses (anti dobel klik).
 */
function ErpPopup({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-stretch justify-center bg-[#0a0f38]/60 sm:items-center sm:p-4">
      <div className="flex max-h-[100dvh] w-full max-w-lg flex-col bg-white shadow-xl sm:max-h-[90vh] sm:rounded-xl">
        <div className="flex items-center justify-between rounded-t-none bg-gradient-to-r from-[#172554] to-[#1e3a8a] px-4 py-3 sm:rounded-t-xl">
          <h3 className="text-sm font-bold text-white">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg px-2 py-1 text-sm font-bold text-white hover:bg-white/20">
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3">{children}</div>
        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-200 bg-white px-4 py-3">
          {footer}
        </div>
      </div>
    </div>,
    document.body,
  );
}

const btnCancel =
  "rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-blue-100 disabled:opacity-50";
const btnDanger =
  "rounded-xl bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-50";
const btnPrimary =
  "rounded-xl bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50";

/** Tombol Batalkan satu aksi di riwayat/audit, dengan pop-up alasan wajib. */
export function CancelActionButton({
  applicantId,
  logId,
  actionLabel,
}: {
  applicantId: string;
  logId: number;
  actionLabel: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!reason.trim()) {
      setError("Alasan pembatalan wajib diisi.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await cancelAction(applicantId, logId, reason);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Gagal membatalkan.");
      return;
    }
    setOpen(false);
    setReason("");
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full border border-red-300 bg-white px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-50"
      >
        Batalkan
      </button>
      {open && (
        <ErpPopup
          title="Batalkan Aksi"
          onClose={() => !busy && setOpen(false)}
          footer={
            <>
              <button type="button" disabled={busy} onClick={() => setOpen(false)} className={btnCancel}>
                Batal
              </button>
              <button type="button" disabled={busy} onClick={submit} className={btnDanger}>
                {busy ? "Memproses…" : "Proses Pembatalan"}
              </button>
            </>
          }
        >
          <p className="text-sm">
            Membatalkan <strong>“{actionLabel}”</strong> (catatan #{logId}).
          </p>
          <p className="mt-2 rounded-xl bg-ivory p-3 text-xs leading-relaxed text-muted">
            Yang berbalik dalam satu aksi: status pelamar, tahap/antrean Screening, skor Tes WA,
            alasan gugur, dan data pelamar — kembali persis seperti sebelum aksi itu. Catatan asal
            tidak dihapus, tetap terbaca di riwayat berlabel <strong>BATAL</strong>, dan pembatalan
            ini tercatat dengan pelaku + alasan.
          </p>
          <label className="mt-3 block text-sm font-semibold">
            Alasan pembatalan (wajib)
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="Contoh: Salah klik, kandidat sebenarnya lanjut"
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal"
            />
          </label>
          {error && <p className="mt-2 text-sm font-semibold text-red-700">{error}</p>}
        </ErpPopup>
      )}
    </>
  );
}

/** Tombol Koreksi Data pelamar: pop-up isian terisi nilai sekarang, berlog lama→baru. */
export function CorrectDataButton({ applicant }: { applicant: Applicant }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Partial<Record<CorrectableField, string>>>({});
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function openPopup() {
    const initial: Partial<Record<CorrectableField, string>> = {};
    for (const f of CORRECTABLE_FIELDS) {
      const v = applicant[f as keyof Applicant];
      initial[f] = v === null || v === undefined ? "" : String(v);
    }
    setValues(initial);
    setReason("");
    setError("");
    setOpen(true);
  }

  async function submit() {
    if (!reason.trim()) {
      setError("Alasan koreksi wajib diisi.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await correctApplicant(applicant.id, values, reason);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Gagal mengoreksi.");
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={openPopup}
        className="rounded-full border border-blue-800 bg-white px-4 py-2 text-sm font-bold text-blue-800 hover:bg-blue-100"
      >
        Koreksi Data
      </button>
      {open && (
        <ErpPopup
          title={`Koreksi Data — ${applicant.nama}`}
          onClose={() => !busy && setOpen(false)}
          footer={
            <>
              <button type="button" disabled={busy} onClick={() => setOpen(false)} className={btnCancel}>
                Batal
              </button>
              <button type="button" disabled={busy} onClick={submit} className={btnPrimary}>
                {busy ? "Menyimpan…" : "Simpan Koreksi"}
              </button>
            </>
          }
        >
          <p className="rounded-xl bg-ivory p-3 text-xs leading-relaxed text-muted">
            Ubah hanya yang salah. Perubahan tercatat lama → baru di Audit Log dan bisa dibatalkan
            dari riwayat. Skor berbatas 0–100, usia 15–70.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {CORRECTABLE_FIELDS.map((f) => (
              <label key={f} className="block text-xs font-bold uppercase tracking-wide text-muted">
                {FIELD_LABEL[f]}
                <input
                  value={values[f] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [f]: e.target.value }))}
                  inputMode={f === "usia" || f === "formScore" || f === "aiScore" ? "numeric" : undefined}
                  className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900"
                />
              </label>
            ))}
          </div>
          <label className="mt-3 block text-sm font-semibold">
            Alasan koreksi (wajib)
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              placeholder="Contoh: No WA salah ketik dari form"
              className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal"
            />
          </label>
          {error && <p className="mt-2 text-sm font-semibold text-red-700">{error}</p>}
        </ErpPopup>
      )}
    </>
  );
}
