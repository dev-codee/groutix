"use client";

import { createContext, useContext } from "react";
import type { TechnicianJSON } from "@/lib/technicians";
import type { Lead } from "./types";
import type { StaffMember } from "./types";
import type { Role } from "@/lib/roles";
import type { InspectionCompletionMethod } from "@/lib/inspectionCompletion";

export interface AdminPageCtxType {
  // Identity
  role: Role;
  username: string;

  // Core data shared by row components
  staff: StaffMember[];
  assignableTechnicians: (TechnicianJSON & { role?: string })[];
  inspectionStaff: StaffMember[];
  scopedLeads: Lead[];
  inboxLeads: Lead[];
  jobWorkflowLeads: Lead[];
  jobBookingsSaving: Record<string, boolean>;
  updateJobBooking: (lead: Lead, updates: Pick<Partial<Lead>, "status" | "jobTotalDays" | "jobDaysDone">) => Promise<void | boolean>;
  counts: Record<string, number>;

  // Row UI state
  onTheWayLoading: string | null;
  openDetails: Record<string, boolean>;
  setOpenDetails: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  unreadReplyCount: number;
  locationTrackingActive?: boolean;
  liveGpsCoords?: { lat: number; lng: number; accuracy?: number; time: string } | null;

  // Lead CRUD
  upsertLead: (lead: Lead) => void;
  updateLeadField: (id: string, updates: Partial<Lead>) => Promise<void | boolean>;
  chooseInspectionCompletion: () => Promise<InspectionCompletionMethod | null>;
  handleDeleteLead: (id: string) => Promise<void | boolean>;
  setEditingLead: React.Dispatch<React.SetStateAction<Partial<Lead> | null>>;
  setLeadModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setStartJobPrompt: React.Dispatch<React.SetStateAction<{ lead: Lead } | null>>;
  setStartJobDays: React.Dispatch<React.SetStateAction<number>>;
  statusFilter: string;
  setStatusFilter: React.Dispatch<React.SetStateAction<string>>;
  setPage: React.Dispatch<React.SetStateAction<number>>;

  // Communication
  callCustomer: (l: Lead) => void;
  openMessagesModal: (l: Lead, channel?: "email" | "sms") => Promise<void>;

  // Modal openers
  openGpsModal: (l: Lead) => void;
  openInspectionModal: (l: Lead) => void;
  openPhotosModal: (l: Lead) => Promise<void>;
  openQuoteModal: (l: Lead) => void;
  openWarrantyModal: (l: Lead) => void;
  openInvoiceModal: (l: Lead) => void;

  // On-the-way
  handleOnTheWay: (l: Lead, eventType: "en_route" | "arrived", phase?: "inspection" | "job") => Promise<void>;

  // Assignee helpers
  rowAssigneeOptions: (current?: string, status?: string) => string[];
  isTechnicianName: (name?: string) => boolean;

  // Navigation (used by manager dashboard)
  setCurrentView: (view: any) => void;
  openLeadsFiltered: (statuses: string[]) => void;
  openDispatch: (tab?: "all" | "leads" | "inspections" | "jobs", techFilter?: string) => void;
  openSchedule: (leadId?: string, type?: "inspection" | "job") => void;
  openInbox: () => void;
  startNewLead: () => void;
  /** Open the read-only client job card for a lead (no edit form). */
  openJobCard: (lead: Lead) => void;

  // Manager dashboard extras
  staffLocations: any[];
  leads: Lead[];
  loading: boolean;
  filteredLeads: Lead[];

  // Shared pagination + filter state (used by view components)
  page: number;
  globalSearch: string;
  setGlobalSearch: React.Dispatch<React.SetStateAction<string>>;
  quoteLeads: Lead[];
  jobLeads: Lead[];
  completedLeads: Lead[];
  onlyUnread: boolean;
  setOnlyUnread: React.Dispatch<React.SetStateAction<boolean>>;
  setPriorityFilter: React.Dispatch<React.SetStateAction<string>>;
}

const AdminPageContext = createContext<AdminPageCtxType | null>(null);

export const AdminPageProvider = AdminPageContext.Provider;

export function useAdminPageCtx(): AdminPageCtxType {
  const ctx = useContext(AdminPageContext);
  if (!ctx) throw new Error("useAdminPageCtx must be used inside AdminPageProvider");
  return ctx;
}
