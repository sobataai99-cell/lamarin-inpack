import { connection } from "next/server";
import { campaign, loadApplicants } from "@/lib/data";
import PelamarFilter from "@/components/PelamarFilter";

export default async function PelamarPage() {
  await connection();
  const applicants = await loadApplicants();
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-blue-800">Menu 2 — Data Seluruh Pelamar</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0a0f38] md:text-3xl">Data Seluruh Pelamar</h1>
        <p className="mt-1 text-sm text-muted">
          Campaign {campaign.name} ({campaign.id}) • Klik kartu untuk melihat detail, checklist
          persyaratan, CV, dan keputusan lanjut atau tidak.
        </p>
      </div>
      <PelamarFilter applicants={applicants} />
    </div>
  );
}
