import type { DispatchMapItem } from "@/components/admin/DispatchMap";
import type { Lead } from "@/components/admin/types";
import { dispatchLeadStage } from "./dispatchLeads";

export const ROUTE_LEAD_STAGES = {
  new: { label: "New", pin: "N", color: "#7c3aed" },
  "waiting-info": { label: "Waiting for Info", pin: "W", color: "#b45309" },
  contacted: { label: "Contacted", pin: "C", color: "#0e7490" },
} as const;
export type RouteLeadStage = keyof typeof ROUTE_LEAD_STAGES;
export type RouteLeadFilter = "all-leads" | RouteLeadStage;

export function routeLeadMapItems(leads: Lead[], filter: RouteLeadFilter): DispatchMapItem[] {
  return leads.flatMap((lead): DispatchMapItem[] => {
    const stage = dispatchLeadStage(lead.status)?.id;
    if (stage !== "new" && stage !== "waiting-info" && stage !== "contacted") return [];
    if (filter !== "all-leads" && stage !== filter) return [];
    const address = lead.address?.trim();
    const city = lead.city?.trim();
    return address || city ? [{ lead: { ...lead, address, city }, type: "lead", leadStage: stage, time: "" }] : [];
  });
}
