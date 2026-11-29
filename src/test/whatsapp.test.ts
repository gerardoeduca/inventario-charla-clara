import { describe, expect, it } from "vitest";
import { whatsappLink } from "@/lib/whatsapp";

describe("whatsappLink", () => {
  it("usa el número de las sucursales sin símbolos", () => {
    expect(whatsappLink("+573151108121")).toBe("https://wa.me/573151108121");
  });
  it("adjunta el mensaje codificado cuando se pasa", () => {
    expect(whatsappLink("+573151108121", "Hola, ¿me lo apartan?")).toBe(
      "https://wa.me/573151108121?text=Hola%2C%20%C2%BFme%20lo%20apartan%3F",
    );
  });
  it("no devuelve enlace si el número es inválido", () => {
    expect(whatsappLink("315 110")).toBeNull();
  });
});
