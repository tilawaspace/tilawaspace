import { describe, expect, it } from "vitest";
import { camelsZakat, cattleZakat, cropsZakat, moneyZakat, sheepZakat } from "./zakat";

describe("zakat", () => {
  it("money: 2.5% above the gold nisab, nothing below", () => {
    const base = { cash: 0, bank: 0, receivables: 0, stocks: 0, other: 0, gold24: 0, gold21: 0, gold18: 0, silver: 0, debts: 0, goldPrice: 100, silverPrice: 1, basis: "gold" as const };
    expect(moneyZakat({ ...base, cash: 8000 }).due).toBe(false); // nisab 8500
    expect(moneyZakat({ ...base, cash: 10000 }).zakat).toBe(250);
    expect(moneyZakat({ ...base, cash: 10000, debts: 2000 }).due).toBe(false);
    expect(moneyZakat({ ...base, gold21: 100 }).goldValue).toBeCloseTo(8750);
  });
  it("livestock tables", () => {
    expect(camelsZakat(4)).toEqual([]);
    expect(camelsZakat(12)).toEqual([[2, "sheep"]]);
    expect(camelsZakat(30)).toEqual([[1, "bintMakhad"]]);
    expect(camelsZakat(130)).toEqual([[2, "bintLabun"], [1, "hiqqah"]]);
    expect(cattleZakat(70)).toEqual([[1, "tabi"], [1, "musinnah"]]);
    expect(cattleZakat(120)).toEqual([[3, "musinnah"]]);
    expect(sheepZakat(121)).toEqual([[2, "sheep"]]);
    expect(sheepZakat(500)).toEqual([[5, "sheep"]]);
  });
  it("crops", () => {
    expect(cropsZakat(600, "rain").due).toBe(false);
    expect(cropsZakat(1000, "irrigated").zakatKg).toBe(50);
  });
});
