import Link from "next/link";
import { formatWib, type ActivityEntry } from "@/lib/data";
import { CancelActionButton } from "@/components/ReversalUi";

const REVERSIBLE = ["keputusan", "tes_wa", "koreksi"];

/**
 * Riwayat/audit terbaca: siapa, kapan (WIB), aksi, catatan/alasan.
 * Catatan yang sudah dibatalkan berlabel BATAL dan tetap terbaca;
 * tombol Batalkan hanya pada aksi yang masih aktif.
 */
export default function HistoryList({
  entries,
  showApplicant = false,
}: {
  entries: ActivityEntry[];
  showApplicant?: boolean;
}) {
  if (entries.length === 0) {
    return (
      <p className="py-4 text-center text-sm text-muted">
        Belum ada catatan. Keputusan HRD, hasil Tes WA, koreksi, dan pembatalan akan tercatat di sini.
      </p>
    );
  }
  // Aksi aktif terakhir per pelamar = satu-satunya yang boleh dibatalkan
  // (rantai utuh); yang lebih lama tombolnya disembunyikan, server tetap menolak.
  const latestActive = new Map<string, number>();
  for (const e of entries) {
    if (REVERSIBLE.includes(e.kind) && !e.cancelled) {
      latestActive.set(e.applicantId, Math.max(latestActive.get(e.applicantId) ?? 0, e.id));
    }
  }
  return (
    <ul className="divide-y divide-slate-100">
      {entries.map((e) => (
        <li key={e.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
          <div className="min-w-0 text-sm">
            <p className="font-semibold">
              {e.action}{" "}
              {e.cancelled && (
                <span className="ml-1 rounded-full bg-red-700 px-2 py-0.5 text-[11px] font-bold text-white">
                  BATAL
                </span>
              )}
              {e.kind === "batal" && (
                <span className="ml-1 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-900">
                  PEMBALIK #{e.reversalOf}
                </span>
              )}
            </p>
            <p className="text-xs text-muted">
              #{e.id} • {formatWib(e.createdAt)} • oleh {e.actor}
              {showApplicant && (
                <>
                  {" • "}
                  <Link href={`/pelamar/${e.applicantId}`} className="font-bold text-blue-800 hover:underline">
                    {e.applicantName}
                  </Link>
                </>
              )}
            </p>
            {e.note && <p className="mt-0.5 text-xs text-slate-600">{e.note}</p>}
          </div>
          {REVERSIBLE.includes(e.kind) && !e.cancelled && latestActive.get(e.applicantId) === e.id && (
            <CancelActionButton applicantId={e.applicantId} logId={e.id} actionLabel={e.action} />
          )}
        </li>
      ))}
    </ul>
  );
}
