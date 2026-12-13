import type { LeadBrand } from "@/lib/leadBrand";

export function LeadBrandBadge({ brand }: { brand?: LeadBrand }) {
  if (brand !== "groutncaulk") return null;
  return <span className="ml-1 inline-block rounded bg-emerald-100 px-1.5 py-0.5 align-middle text-xs font-semibold text-emerald-900" title="Lead from the Grout & Caulk website">Grout &amp; Caulk</span>;
}
