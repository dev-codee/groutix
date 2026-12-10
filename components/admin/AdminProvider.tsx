"use client";

import { createContext, useContext } from "react";
import type { Role } from "@/lib/roles";

// Carries the (configurable) admin base path and the signed-in user's role from
// the server layout down to client components so links, redirects, and
// role-gated UI all use the right values.
type AdminContextValue = {
  basePath: string;
  role: Role;
  username: string;
  workspaceName: string;
  otherWorkspaceUrl?: string;
};

const AdminContext = createContext<AdminContextValue>({
  basePath: "/admin",
  role: "manager",
  username: "",
  workspaceName: "Groutix",
});

export function AdminProvider({
  basePath,
  role,
  username,
  workspaceName,
  otherWorkspaceUrl,
  children,
}: {
  basePath: string;
  role: Role;
  username: string;
  workspaceName: string;
  otherWorkspaceUrl?: string;
  children: React.ReactNode;
}) {
  return (
    <AdminContext.Provider value={{ basePath, role, username, workspaceName, otherWorkspaceUrl }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdminBasePath(): string {
  return useContext(AdminContext).basePath;
}

export function useAdminRole(): Role {
  return useContext(AdminContext).role;
}

export function useAdminUsername(): string {
  return useContext(AdminContext).username;
}

export function useAdminWorkspace() {
  const { workspaceName, otherWorkspaceUrl } = useContext(AdminContext);
  return { workspaceName, otherWorkspaceUrl };
}
