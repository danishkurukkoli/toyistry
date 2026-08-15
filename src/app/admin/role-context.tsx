"use client";

import { createContext, useContext } from "react";

export type AdminRole = "owner" | "worker";

const AdminRoleContext = createContext<AdminRole>("worker");

export function AdminRoleProvider({
  role,
  children,
}: {
  role: AdminRole;
  children: React.ReactNode;
}) {
  return <AdminRoleContext.Provider value={role}>{children}</AdminRoleContext.Provider>;
}

export function useAdminRole(): AdminRole {
  return useContext(AdminRoleContext);
}

// Convenience: owner sees financial/income figures; worker does not.
export function useIsOwner(): boolean {
  return useAdminRole() === "owner";
}
