import type { ApiClient } from "../client";
import type {
  TeamMember,
  TeamMembersListResponse,
  CreateTeamMemberRequest,
  UpdateTeamMemberRequest,
  Role,
  RolesListResponse,
  CreateRoleRequest,
  PermissionsResponse,
  PaginationParams,
} from "../../types/team";

// ─── Team Members ────────────────────────────────────────────────────────────

export const getTeamMembers = (api: ApiClient, params?: PaginationParams) =>
  api.get<TeamMembersListResponse>(
    "/team-members",
    params as Record<string, string | number | boolean | undefined>,
  );

export const getTeamMember = (api: ApiClient, id: string | number) =>
  api.get<{ success: boolean; data: TeamMember }>(`/team-members/${id}`);

export const createTeamMember = (
  api: ApiClient,
  body: CreateTeamMemberRequest,
) =>
  api.post<{ success: boolean; data: TeamMember; message: string }>("/team-members", body);

export const updateTeamMember = (
  api: ApiClient,
  id: string | number,
  body: UpdateTeamMemberRequest,
) =>
  api.put<{ success: boolean; data: TeamMember; message: string }>(`/team-members/${id}`, body);

export const deleteTeamMember = (api: ApiClient, id: string | number) =>
  api.delete<{ success: boolean; message: string }>(`/team-members/${id}`);

// ─── Roles & Permissions ─────────────────────────────────────────────────────

export const getAllPermissions = (api: ApiClient) =>
  api.get<PermissionsResponse>("/roles/permissions");

export const getRoles = (api: ApiClient, params?: PaginationParams) =>
  api.get<RolesListResponse>(
    "/roles",
    params as Record<string, string | number | boolean | undefined>,
  );

export const getRole = (api: ApiClient, id: string | number) =>
  api.get<{ success: boolean; data: Role }>(`/roles/${id}`);

export const createRole = (api: ApiClient, body: CreateRoleRequest) =>
  api.post<{ success: boolean; data: Role; message: string }>("/roles", body);

export const updateRole = (
  api: ApiClient,
  id: string | number,
  body: CreateRoleRequest,
) => api.put<{ success: boolean; data: Role; message: string }>(`/roles/${id}`, body);

export const deleteRole = (api: ApiClient, id: string | number) =>
  api.delete<{ success: boolean; message: string }>(`/roles/${id}`);
