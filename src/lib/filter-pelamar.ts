import type { Applicant } from "@/lib/data";

/**
 * Filter menu Data Pelamar (pencarian + posisi + status).
 * Murni supaya bisa diuji simpan-muat ulang logikanya tanpa browser.
 * Opsi posisi diturunkan dari data (bukan daftar mati), jadi posisi
 * hasil Koreksi Data tetap bisa difilter; opsi status memakai semua
 * status yang dikenal aplikasi.
 */
export function filterApplicants(
  applicants: Applicant[],
  q: string,
  posisi: string,
  status: string,
): Applicant[] {
  const needle = q.trim().toLowerCase();
  return applicants.filter((a) => {
    if (posisi !== "Semua" && a.posisi !== posisi) return false;
    if (status !== "Semua" && a.status !== status) return false;
    if (!needle) return true;
    return [a.nama, a.domisili, a.posisi, a.id].some((v) => v.toLowerCase().includes(needle));
  });
}

export function posisiOptions(applicants: Applicant[]): string[] {
  return [...new Set(applicants.map((a) => a.posisi).filter(Boolean))].sort((x, y) =>
    x.localeCompare(y, "id"),
  );
}
