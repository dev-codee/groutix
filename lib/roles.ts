// Role model shared across edge middleware, Node route handlers, and client
// components. Keep this file dependency-free (no mongodb, no node:crypto) so it
// is safe to import from the edge runtime (middleware) and the browser.

export type Role = "intake" | "inspection" | "field" | "technician" | "finance" | "manager" | "super_admin";

export const ROLES: Role[] = ["intake", "inspection", "technician", "finance", "manager"];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (["intake", "inspection", "field", "technician", "finance", "manager", "super_admin"] as string[]).includes(value);
}

/** Human labels for the roles. */
export const ROLE_LABELS: Record<Role, string> = {
  intake: "Intake / Leads",
  inspection: "Inspection",
  field: "Inspection",
  technician: "Technician",
  finance: "Finance / Completion",
  manager: "Business Manager (BM)",
  super_admin: "Business Manager (BM)",
};

// ── Dashboard views (tabs inside /admin) each role may open ──────────────────
// View ids match the `currentView` union in app/admin/page.tsx.
// Each non-manager role sees ONLY the tabs for the stages it owns; the manager
// sees everything. Keep these in sync with the pipeline ownership in
// lib/pipeline.ts so a role's tabs always match the leads it can act on.
export const ROLE_VIEWS: Record<Role, string[]> = {
  // Operational roles share their focused views:
  // primary board ("jobs"), completed records archive ("completed"), etc.
  intake: ["jobs", "leads", "inbox", "dispatch", "schedule", "completed"],
  inspection: ["jobs", "completed", "zones"],
  field: ["jobs", "completed"],
  technician: ["jobs", "completed"],
  finance: ["jobs", "customers", "completed", "earnings"],
  manager: [
    "dashboard",
    "analytics",
    "applications",
    "leads",
    "inbox",
    "quotes",
    "completed",
    "dispatch",
    "schedule",
    "settings",
    "content",
    "customers",
    "team",
    "technicians",
    "materials",
    "earnings",
    "recyclebin",
  ],
  super_admin: [
    "dashboard",
    "analytics",
    "applications",
    "leads",
    "inbox",
    "quotes",
    "completed",
    "dispatch",
    "schedule",
    "settings",
    "content",
    "customers",
    "team",
    "technicians",
    "materials",
    "earnings",
    "recyclebin",
  ],
};

/** The tab a role should land on when it opens the dashboard. */
export const ROLE_DEFAULT_VIEW: Record<Role, string> = {
  intake: "jobs",
  inspection: "jobs",
  field: "jobs",
  technician: "jobs",
  finance: "jobs",
  manager: "dashboard",
  super_admin: "dashboard",
};

export function canView(role: Role, view: string): boolean {
  return ROLE_VIEWS[role]?.includes(view) ?? false;
}

// ── Sub-pages under /admin (separate routes) each role may open ──────────────
export const ROLE_PAGES: Record<Role, string[]> = {
  intake: [],
  inspection: [],
  field: [],
  technician: [],
  finance: [],
  manager: ["content", "applications"],
  super_admin: ["content", "applications"],
};

export function canOpenPage(role: Role, page: string): boolean {
  return ROLE_PAGES[role]?.includes(page) ?? false;
}

// ── API access control ───────────────────────────────────────────────────────
// Manager-only API surfaces. Everything else under /api/admin (submissions,
// tasks, export) is available to any authenticated role; the pipeline step
// tightens per-field write access later.
const MANAGER_ONLY_API = [
  "/api/admin/manager-notes",
  "/api/admin/materials",
  "/api/admin/users",
  "/api/admin/applications",
  "/api/admin/content",
  "/api/admin/stats",
  "/api/admin/recycle-bin",
];

export function canAccessApi(role: Role, pathname: string): boolean {
  if (pathname === "/api/admin/team-earnings" || pathname.startsWith("/api/admin/team-earnings/")) return canView(role, "earnings");
  if (role === "super_admin" || role === "manager") return true;
  if (role === "intake" && pathname === "/api/admin/manager-notes") return true;
  return !MANAGER_ONLY_API.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );
}
