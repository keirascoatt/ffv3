export interface TeamMember {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  status: "active" | "inactive";
  department?: string | null;
  /** Role name/slug, e.g. "maker" — not a full Role object */
  role: string;
  created_at: string;
}

export interface CreateTeamMemberRequest {
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  status: "active" | "inactive";
  role: number | string; // role ID
  password: string;
}

export type UpdateTeamMemberRequest = Partial<
  Omit<CreateTeamMemberRequest, "password">
>;

export interface Permission {
  id: number;
  name: string;
}

/** Real API envelope: { success: true, data: Record<string, Permission[]> } */
export interface PermissionsResponse {
  success: boolean;
  data: Record<string, Permission[]>; // grouped by category
}

export interface Role {
  id: number;
  name: string;
  /** Permission names assigned to this role, e.g. "transfer.view" */
  permissions: string[];
  permissions_count?: number;
  created_at: string;
}

export interface CreateRoleRequest {
  name: string;
  /** Permission IDs. Despite the published API docs saying names/strings,
   * the live backend validates this as an array of integers (422s otherwise). */
  permissions: number[];
}

export interface PaginationParams {
  page?: number;
  per_page?: number; // 1-50, default 10
}

/** Laravel paginator shape for team members (nested inside API envelope) */
export interface TeamMembersPaginator {
  data: TeamMember[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

/** Real API envelope: { success: true, data: { data: [...], current_page, ... } } */
export interface TeamMembersListResponse {
  success: boolean;
  data: TeamMembersPaginator;
}

/** Laravel paginator shape for roles (nested inside API envelope) */
export interface RolesPaginator {
  data: Role[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

/** Real API envelope: { success: true, data: { data: [...], current_page, ... } } */
export interface RolesListResponse {
  success: boolean;
  data: RolesPaginator;
}
