import { describe, expect, it } from "vitest";
import { canManageTarget, validateNewUser, validatePassword } from "@/lib/users";
import { isCoherentAlternative, type Row } from "@/lib/inventory";

const base: Row = { id_registro: "INV-1", sku: "PRD-1-M", producto: "Tenis deportivos", talla: "M", color: "Azul", sucursal: "Cali Centro", unidades: 0, fecha: "", ts: 0, estado: "agotado" };

describe("gestión de usuarios", () => {
  it("rechaza contraseñas de menos de 10 caracteres", () => {
    expect(validatePassword("123456789")).toHaveLength(1);
    expect(validatePassword("1234567890")).toHaveLength(0);
  });
  it("rechaza roles distintos de vendedor o administrador", () => {
    expect(validateNewUser({ email: "a@b.co", password: "1234567890", role: "superadmin" })).toContain("Rol inválido.");
  });
  it("un administrador no puede modificarse a sí mismo", () => {
    expect(canManageTarget("u1", "u1")).toBe(false);
    expect(canManageTarget("u1", "u2")).toBe(true);
  });
});

describe("alternativas coherentes", () => {
  it("acepta mismo producto con un solo cambio", () => {
    expect(isCoherentAlternative(base, { ...base, sucursal: "Norte Bogotá" })).toBe(true);
  });
  it("rechaza cambios en dos atributos", () => {
    expect(isCoherentAlternative(base, { ...base, talla: "L", color: "Rojo" })).toBe(false);
  });
  it("rechaza otro producto", () => {
    expect(isCoherentAlternative(base, { ...base, producto: "Mochila viajera" })).toBe(false);
  });
});
