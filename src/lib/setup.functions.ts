import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PASSWORD_MIN } from "@/lib/users";

const input = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(PASSWORD_MIN).max(128),
  setupPassword: z.string().min(1).max(256),
});

async function db() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

/** Whether the app still needs its first administrator (no admin role exists). */
export const needsOwnerSetup = createServerFn({ method: "GET" }).handler(async () => {
  const { count, error } = await (await db()).from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", "admin");
  if (error) return false;
  return (count ?? 0) === 0;
});

/** One-time creation of the first administrator; only works while no admin exists and the setup password matches. */
export const createFirstOwner = createServerFn({ method: "POST" })
  .inputValidator((i) => input.parse(i))
  .handler(async ({ data }) => {
    const expected = process.env["APP_OWNER_SETUP_PASSWORD"];
    if (!expected || data.setupPassword !== expected) return { ok: false as const, error: "Clave de configuración incorrecta." };
    const admin = await db();
    const { count } = await admin.from("user_roles").select("user_id", { count: "exact", head: true }).eq("role", "admin");
    if ((count ?? 0) > 0) return { ok: false as const, error: "Ya existe un administrador. Inicia sesión normalmente." };
    const ownerId = process.env["APP_OWNER_USER_ID"];
    const attrs = { email: data.email, password: data.password, email_confirm: true, ...(ownerId && /^[0-9a-f-]{36}$/i.test(ownerId) ? { id: ownerId } : {}) };
    let { data: created, error } = await admin.auth.admin.createUser(attrs as Parameters<typeof admin.auth.admin.createUser>[0]);
    if (error && "id" in attrs) ({ data: created, error } = await admin.auth.admin.createUser({ email: data.email, password: data.password, email_confirm: true }));
    if (error || !created.user) return { ok: false as const, error: "No se pudo crear la cuenta. Puede que el correo ya exista." };
    const { error: roleError } = await admin.from("user_roles").insert({ user_id: created.user.id, role: "admin" });
    if (roleError) {
      await admin.auth.admin.deleteUser(created.user.id);
      return { ok: false as const, error: "No se pudo asignar el rol de administrador." };
    }
    return { ok: true as const };
  });
