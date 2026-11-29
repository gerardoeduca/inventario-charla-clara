export type ManagedRole = "vendor" | "admin";

export const PASSWORD_MIN = 10;

export function validateNewUser(input: { email: string; password: string; role: string }): string[] {
  const errors: string[] = [];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) errors.push("Correo inválido.");
  errors.push(...validatePassword(input.password));
  if (input.role !== "vendor" && input.role !== "admin") errors.push("Rol inválido.");
  return errors;
}

export function validatePassword(password: string): string[] {
  return password.length < PASSWORD_MIN ? [`La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`] : [];
}

/** Un administrador no puede quitarse su propio rol, cambiarlo ni eliminarse (evita quedar sin administrador). */
export function canManageTarget(actorId: string, targetId: string): boolean {
  return actorId !== targetId;
}

export const roleLabel = (role: ManagedRole | null) =>
  role === "admin" ? "Administrador" : role === "vendor" ? "Vendedor" : "Sin acceso";
