import { describe, expect, it } from "vitest";
import { computeRoi } from "@/lib/roi";

describe("computeRoi", () => {
  it("usa los valores predeterminados: 4 prendas de $85.000", () => {
    expect(computeRoi(85000, 4)).toEqual({ recovered: 340000, planCost: 120000, net: 220000, breakEvenItems: 2 });
  });
  it("da balance negativo si lo recuperado no cubre el plan", () => {
    expect(computeRoi(50000, 1).net).toBe(-70000);
  });
  it("sin precio no hay punto de equilibrio", () => {
    expect(computeRoi(0, 5).breakEvenItems).toBeNull();
  });
});
