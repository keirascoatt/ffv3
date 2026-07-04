"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Trash2, Loader2, Users, Shield, X, Pencil } from "lucide-react";
import {
  createApiClient,
  getTeamMembers,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
  getRoles,
  createRole,
  updateRole,
  deleteRole,
  getAllPermissions,
} from "@finsaint/core";
import type { TeamMember, Role, Permission } from "@finsaint/core";
import { useToken } from "@finsaint/auth/context";
import { cn } from "@/lib/utils";

// ─── Schemas ──────────────────────────────────────────────────────────────────

const memberSchema = z.object({
  first_name: z.string().min(1, "First name required"),
  last_name: z.string().min(1, "Last name required"),
  email: z.string().email("Invalid email"),
  phone_number: z.string().optional(),
  status: z.enum(["active", "inactive"]),
  role: z.string().min(1, "Role required"),
  password: z.string().min(8, "Min 8 characters").optional(),
});
type MemberFormValues = z.infer<typeof memberSchema>;

const roleSchema = z.object({
  name: z.string().min(1, "Name required"),
  permissions: z.array(z.number()).min(1, "Select at least one permission"),
});
type RoleFormValues = z.infer<typeof roleSchema>;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const inputClass = (hasError?: boolean) =>
  cn(
    "w-full h-11 px-3 text-sm border rounded-md bg-background",
    "focus:outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground",
    hasError ? "border-destructive" : "border-border",
  );

// ─── Confirm Delete ───────────────────────────────────────────────────────────

function ConfirmDelete({
  label,
  onConfirm,
  onCancel,
  isPending,
}: {
  label: string;
  onConfirm: () => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/20" onClick={onCancel} />
      <div className="relative bg-background border border-border rounded-lg p-6 w-80 space-y-4">
        <h3 className="text-sm font-semibold">Delete?</h3>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{label}</span> will be permanently removed.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 h-9 border border-border rounded-md text-sm hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isPending}
            className="flex-1 h-9 bg-red-600 text-white rounded-md text-sm font-medium disabled:opacity-40 hover:opacity-90 flex items-center justify-center gap-2 transition-opacity"
          >
            {isPending && <Loader2 className="w-3 h-3 animate-spin" />}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Member Modal ─────────────────────────────────────────────────────────────

function MemberModal({
  member,
  onClose,
}: {
  member?: TeamMember;
  onClose: () => void;
}) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();
  const isEdit = !!member;

  const { data: rolesData } = useQuery({
    queryKey: ["roles"],
    queryFn: () => getRoles(api, { per_page: 50 }),
    enabled: !!token,
  });
  const roles = rolesData?.data?.data ?? [];

  const matchedRole = member
    ? roles.find((r: Role) => r.name.toLowerCase() === member.role.toLowerCase())
    : undefined;

  const memberValues = member
    ? {
        first_name: member.first_name,
        last_name: member.last_name,
        email: member.email,
        phone_number: member.phone_number,
        status: member.status,
        role: matchedRole ? String(matchedRole.id) : "",
      }
    : undefined;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<MemberFormValues>({
    resolver: zodResolver(memberSchema),
    defaultValues: memberValues ?? { status: "active" },
    ...(memberValues ? { values: memberValues } : {}),
  });

  const mutation = useMutation({
    mutationFn: (data: MemberFormValues) => {
      if (isEdit) {
        const updatePayload: Parameters<typeof updateTeamMember>[2] = {
          first_name: data.first_name,
          last_name: data.last_name,
          email: data.email,
          status: data.status,
          role: data.role,
        };
        if (data.phone_number) updatePayload.phone_number = data.phone_number;
        return updateTeamMember(api, member!.id, updatePayload);
      }
      const createPayload: Parameters<typeof createTeamMember>[1] = {
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        status: data.status,
        role: data.role,
        password: data.password ?? "",
      };
      if (data.phone_number) createPayload.phone_number = data.phone_number;
      return createTeamMember(api, createPayload);
    },
    onSuccess: () => {
      toast.success(isEdit ? "Member updated" : "Member invited");
      void qc.invalidateQueries({ queryKey: ["team-members"] });
      onClose();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Operation failed");
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end">
      <div className="absolute inset-0 bg-black/20" onClick={onClose} />
      <div className="relative h-full w-full max-w-md bg-background border-l border-border shadow-lg overflow-y-auto">
        <div className="sticky top-0 bg-background border-b border-border flex items-center justify-between px-6 py-4 z-10">
          <h2 className="text-sm font-semibold">
            {isEdit ? "Edit member" : "Invite member"}
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((data) => mutation.mutate(data))}
          className="p-6 space-y-4"
          noValidate
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">First name</label>
              <input {...register("first_name")} placeholder="John" className={inputClass(!!errors.first_name)} />
              {errors.first_name && <p className="text-xs text-destructive">{errors.first_name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Last name</label>
              <input {...register("last_name")} placeholder="Doe" className={inputClass(!!errors.last_name)} />
              {errors.last_name && <p className="text-xs text-destructive">{errors.last_name.message}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Email</label>
            <input {...register("email")} type="email" placeholder="john@company.com" className={inputClass(!!errors.email)} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Phone (optional)</label>
            <input {...register("phone_number")} type="tel" placeholder="+1 555 0100" className={inputClass()} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Role</label>
            <select {...register("role")} className={cn(inputClass(!!errors.role), "appearance-none")}>
              <option value="">Select role</option>
              {roles.map((r: Role) => (
                <option key={r.id} value={String(r.id)}>{r.name}</option>
              ))}
            </select>
            {errors.role && <p className="text-xs text-destructive">{errors.role.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Status</label>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <div className="flex gap-2">
                  {(["active", "inactive"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => field.onChange(s)}
                      className={cn(
                        "flex-1 h-9 rounded-md border text-xs font-medium capitalize transition-colors",
                        field.value === s
                          ? "border-black bg-black text-white"
                          : "border-border text-muted-foreground hover:border-black hover:text-black",
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            />
          </div>

          {!isEdit && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Password</label>
              <input {...register("password")} type="password" placeholder="••••••••" className={inputClass(!!errors.password)} />
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>
          )}

          <div className="pt-2 flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 h-11 border border-border rounded-md text-sm font-medium hover:bg-muted transition-colors">Cancel</button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className={cn(
                "flex-1 h-11 bg-black text-white rounded-md text-sm font-medium",
                "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
                "flex items-center justify-center gap-2",
              )}
            >
              {mutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEdit ? "Save" : "Invite"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Role Modal ───────────────────────────────────────────────────────────────

function RoleModal({ role, onClose }: { role?: Role; onClose: () => void }) {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();
  const isEdit = !!role;

  const { data: permsData } = useQuery({
    queryKey: ["all-permissions"],
    queryFn: () => getAllPermissions(api),
    enabled: !!token,
  });
  const grouped = permsData?.data ?? {};
  const flatPermissions = Object.values(grouped).flat();

  // The role list only gives us permission names (e.g. "transfer.view"), but the
  // backend requires numeric ids on create/update — resolve via the catalog.
  const initialPermissionIds = role
    ? flatPermissions.filter((p) => role.permissions.includes(p.name)).map((p) => p.id)
    : [];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      name: role?.name ?? "",
      permissions: initialPermissionIds,
    },
    ...(role
      ? { values: { name: role.name, permissions: initialPermissionIds } }
      : {}),
  });

  const watchedPerms = watch("permissions");

  const togglePerm = (id: number) => {
    const curr = watchedPerms ?? [];
    if (curr.includes(id)) {
      setValue("permissions", curr.filter((p) => p !== id));
    } else {
      setValue("permissions", [...curr, id]);
    }
  };

  const mutation = useMutation({
    mutationFn: (data: RoleFormValues) =>
      isEdit
        ? updateRole(api, role!.id, data)
        : createRole(api, data),
    onSuccess: () => {
      toast.success(isEdit ? "Role updated" : "Role created");
      void qc.invalidateQueries({ queryKey: ["roles"] });
      onClose();
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Operation failed");
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end">
      <div className="absolute inset-0 bg-black/20" onClick={onClose} />
      <div className="relative h-full w-full max-w-md bg-background border-l border-border shadow-lg overflow-y-auto">
        <div className="sticky top-0 bg-background border-b border-border flex items-center justify-between px-6 py-4 z-10">
          <h2 className="text-sm font-semibold">{isEdit ? "Edit role" : "Create role"}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((data) => mutation.mutate(data))}
          className="p-6 space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Role name</label>
            <input {...register("name")} placeholder="e.g. Accountant" className={inputClass(!!errors.name)} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium">Permissions</label>
            {errors.permissions && (
              <p className="text-xs text-destructive">{String(errors.permissions.message)}</p>
            )}
            {Object.entries(grouped).map(([category, perms]) => (
              <div key={category} className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground pt-2">
                  {category}
                </p>
                <div className="space-y-1">
                  {(perms as Permission[]).map((p) => (
                    <label
                      key={p.id}
                      className="flex items-center gap-2.5 py-1 cursor-pointer group"
                    >
                      <div
                        className={cn(
                          "w-4 h-4 rounded border flex items-center justify-center transition-colors",
                          watchedPerms?.includes(p.id)
                            ? "bg-black border-black"
                            : "border-border group-hover:border-black",
                        )}
                        onClick={() => togglePerm(p.id)}
                      >
                        {watchedPerms?.includes(p.id) && (
                          <span className="text-white text-[10px] leading-none">✓</span>
                        )}
                      </div>
                      <span className="text-xs text-foreground">{p.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 h-11 border border-border rounded-md text-sm font-medium hover:bg-muted transition-colors">Cancel</button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className={cn(
                "flex-1 h-11 bg-black text-white rounded-md text-sm font-medium",
                "transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed",
                "flex items-center justify-center gap-2",
              )}
            >
              {mutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEdit ? "Save" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Members Tab ──────────────────────────────────────────────────────────────

function MembersTab() {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [deleting, setDeleting] = useState<TeamMember | null>(null);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["team-members", page],
    queryFn: () => getTeamMembers(api, { page, per_page: 20 }),
    enabled: !!token,
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteTeamMember(api, deleting!.id),
    onSuccess: () => {
      toast.success("Member removed");
      void qc.invalidateQueries({ queryKey: ["team-members"] });
      setDeleting(null);
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    },
  });

  const members = data?.data?.data ?? [];
  const meta = data?.data;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 h-9 px-4 rounded-md bg-black text-white text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          Invite member
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 rounded-lg border border-border animate-shimmer bg-muted" />
          ))}
        </div>
      ) : members.length === 0 ? (
        <div className="text-center py-16 border border-border rounded-lg">
          <Users className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-medium">No team members yet</p>
          <p className="text-xs text-muted-foreground mt-1">Invite someone to get started.</p>
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Name</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Email</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Role</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Status</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {members.map((m: TeamMember) => (
                <tr key={m.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3 font-medium">{m.first_name} {m.last_name}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{m.email}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground capitalize">{m.role ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide",
                        m.status === "active"
                          ? "bg-black text-white"
                          : "border border-border text-muted-foreground",
                      )}
                    >
                      {m.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                    <button
                      onClick={() => setEditing(m)}
                      className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleting(m)}
                      className="p-1.5 text-muted-foreground hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Page {meta.current_page} of {meta.last_page}</span>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={meta.current_page === 1} className="px-3 py-1.5 border border-border rounded text-xs disabled:opacity-40 hover:bg-muted transition-colors">Previous</button>
            <button onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))} disabled={meta.current_page === meta.last_page} className="px-3 py-1.5 border border-border rounded text-xs disabled:opacity-40 hover:bg-muted transition-colors">Next</button>
          </div>
        </div>
      )}

      {showAdd && (
        <MemberModal
          onClose={() => { setShowAdd(false); setEditing(null); }}
        />
      )}
      {editing && (
        <MemberModal
          member={editing}
          onClose={() => { setShowAdd(false); setEditing(null); }}
        />
      )}

      {deleting && (
        <ConfirmDelete
          label={`${deleting.first_name} ${deleting.last_name}`}
          onConfirm={() => deleteMutation.mutate()}
          onCancel={() => setDeleting(null)}
          isPending={deleteMutation.isPending}
        />
      )}
    </div>
  );
}

// ─── Roles Tab ────────────────────────────────────────────────────────────────

function RolesTab() {
  const token = useToken();
  const api = createApiClient(token);
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["roles"],
    queryFn: () => getRoles(api, { per_page: 50 }),
    enabled: !!token,
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteRole(api, deleting!.id),
    onSuccess: () => {
      toast.success("Role deleted");
      void qc.invalidateQueries({ queryKey: ["roles"] });
      setDeleting(null);
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    },
  });

  const roles = data?.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 h-9 px-4 rounded-md bg-black text-white text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          Create role
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-16 rounded-lg border border-border animate-shimmer bg-muted" />
          ))}
        </div>
      ) : roles.length === 0 ? (
        <div className="text-center py-16 border border-border rounded-lg">
          <Shield className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-medium">No roles yet</p>
          <p className="text-xs text-muted-foreground mt-1">Create a role to assign permissions.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {roles.map((r: Role) => (
            <div
              key={r.id}
              className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/20 transition-colors"
            >
              <div>
                <p className="text-sm font-medium">{r.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {r.permissions_count ?? r.permissions?.length ?? 0} permissions
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditing(r)}
                  className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeleting(r)}
                  className="p-1.5 text-muted-foreground hover:text-red-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <RoleModal
          onClose={() => { setShowCreate(false); setEditing(null); }}
        />
      )}
      {editing && (
        <RoleModal
          role={editing}
          onClose={() => { setShowCreate(false); setEditing(null); }}
        />
      )}

      {deleting && (
        <ConfirmDelete
          label={deleting.name}
          onConfirm={() => deleteMutation.mutate()}
          onCancel={() => setDeleting(null)}
          isPending={deleteMutation.isPending}
        />
      )}
    </div>
  );
}

// ─── Main View ────────────────────────────────────────────────────────────────

export function TeamView() {
  const [tab, setTab] = useState<"members" | "roles">("members");

  return (
    <div className="space-y-6">
      <div className="flex gap-1 border-b border-border">
        {(["members", "roles"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium capitalize transition-colors border-b-2 -mb-px",
              tab === t
                ? "border-black text-black"
                : "border-transparent text-muted-foreground hover:text-black",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "members" ? <MembersTab /> : <RolesTab />}
    </div>
  );
}
