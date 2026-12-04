import type { ApplicantStatus } from "@/lib/data";
import { STATUS_LABEL } from "@/lib/data";

const STATUS_STYLE: Record<ApplicantStatus, string> = {
  baru: "bg-cream text-charcoal",
  layak: "bg-emerald-100 text-emerald-900",
  tes_wa: "bg-amber-100 text-amber-900",
  wawancara: "bg-sky-100 text-sky-900",
  percobaan: "bg-violet-100 text-violet-900",
  kontrak: "bg-emerald-700 text-white",
  dipilih: "bg-emerald-700 text-white",
  cadangan: "bg-amber-100 text-amber-900",
  gugur: "bg-red-100 text-red-900",
};

export function StatusBadge({ status }: { status: ApplicantStatus }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_STYLE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-sm text-muted">—</span>;
  const color = score >= 80 ? "text-emerald-700" : score >= 60 ? "text-amber-700" : "text-red-700";
  return <span className={`text-lg font-bold ${color}`}>{score}</span>;
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-5 shadow-sm ${className}`}>{children}</section>
  );
}

export function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-3">
      <h2 className="text-lg font-bold">{title}</h2>
      {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
    </div>
  );
}
