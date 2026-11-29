import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { fmtBogota } from "@/lib/inventory";
import { canManageTarget, PASSWORD_MIN, type ManagedRole } from "@/lib/users";

type Ctx = { supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: ManagedRole }) => PromiseLike<{ data: boolean | null; error: unknown }> }; userId: string };

async function requireAdmin(context: Ctx) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !data) throw new Error("Forbidden");
}

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

async function audit(actorId: string, action: string, result: "completed" | "rejected" | "error", details: string) {
  const db = await admin();
  const now = new Date();
  const log_line = `[LOG] ${fmtBogota(now)} America/Bogota | gestión de usuarios | ninguno | ${action}`;
  const { error } = await db.from("audit_log").insert({
    occurred_at: now.toISOString(), actor_id: actorId, intention: "gestión de usuarios",
    action, result, source_name: "panel de administración", details: details.slice(0, 4000), log_line,
  });
  if (error) throw new Error("No se pudo registrar la acción en la auditoría");
}

function guardTarget(actorId: string, targetId: string) {
  if (!canManageTarget(actorId, targetId)) throw new Error("No puedes modificar tu propia cuenta de administrador desde aquí.");
}

const roleSchema = z.enum(["vendor", "admin"]);
const passwordSchema = z.string().min(PASSWORD_MIN).max(128);

export const listAppUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context as unknown as Ctx);
    const db = await admin();
    const [{ data: list, error }, { data: roles, error: rolesError }] = await Promise.all([
      db.auth.admin.listUsers({ perPage: 200 }),
      db.from("user_roles").select("user_id, role"),
    ]);
    if (error || rolesError) throw new Error("No se pudo cargar la lista de usuarios");
    return list.users.map((u) => {
      const r = (roles ?? []).filter((x) => x.user_id === u.id).map((x) => x.role);
      const role: ManagedRole | null = r.includes("admin") ? "admin" : r.includes("vendor") ? "vendor" : null;
      return { id: u.id, email: u.email ?? "", role, createdAt: u.created_at, lastSignInAt: u.last_sign_in_at ?? null, isSelf: u.id === context.userId };
    }).sort((a, b) => a.email.localeCompare(b.email));
  });

export const createAppUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ email: z.string().trim().toLowerCase().email().max(255), password: passwordSchema, role: roleSchema }).parse(i))
  .handler(async ({ data, context }) => {
    await requireAdmin(context as unknown as Ctx);
    const db = await admin();
    const { data: created, error } = await db.auth.admin.createUser({ email: data.email, password: data.password, email_confirm: true });
    if (error || !created.user) {
      await audit(context.userId, `creación de usuario rechazada (${data.email})`, "rejected", error?.message ?? "sin detalle");
      return { ok: false as const, error: "No se pudo crear el usuario. Puede que el correo ya exista." };
    }
    const { error: roleError } = await db.from("user_roles").insert({ user_id: created.user.id, role: data.role });
    if (roleError) {
      await db.auth.admin.deleteUser(created.user.id);
      await audit(context.userId, `creación de usuario revertida (${data.email})`, "error", "no se pudo asignar el rol");
      return { ok: false as const, error: "No se pudo asignar el rol; la creación se revirtió." };
    }
    await audit(context.userId, `usuario creado ${data.email} con rol ${data.role}`, "completed", created.user.id);
    return { ok: true as const };
  });

export const setAppUserPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ userId: z.string().uuid(), password: passwordSchema }).parse(i))
  .handler(async ({ data, context }) => {
    await requireAdmin(context as unknown as Ctx);
    const db = await admin();
    const { data: u, error } = await db.auth.admin.updateUserById(data.userId, { password: data.password });
    if (error) return { ok: false as const, error: "No se pudo cambiar la contraseña." };
    await audit(context.userId, `contraseña cambiada para ${u.user.email ?? data.userId}`, "completed", data.userId);
    return { ok: true as const };
  });

export const setAppUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ userId: z.string().uuid(), role: roleSchema.nullable() }).parse(i))
  .handler(async ({ data, context }) => {
    await requireAdmin(context as unknown as Ctx);
    guardTarget(context.userId, data.userId);
    const db = await admin();
    const { error: delError } = await db.from("user_roles").delete().eq("user_id", data.userId);
    if (delError) return { ok: false as const, error: "No se pudo actualizar el rol." };
    if (data.role) {
      const { error } = await db.from("user_roles").insert({ user_id: data.userId, role: data.role });
      if (error) return { ok: false as const, error: "No se pudo asignar el rol." };
    }
    await audit(context.userId, data.role ? `rol cambiado a ${data.role} para ${data.userId}` : `acceso revocado para ${data.userId}`, "completed", data.userId);
    return { ok: true as const };
  });

export const deleteAppUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({ userId: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    await requireAdmin(context as unknown as Ctx);
    guardTarget(context.userId, data.userId);
    const db = await admin();
    const { error } = await db.auth.admin.deleteUser(data.userId);
    if (error) return { ok: false as const, error: "No se pudo eliminar el usuario." };
    await audit(context.userId, `usuario eliminado ${data.userId}`, "completed", data.userId);
    return { ok: true as const };
  });
