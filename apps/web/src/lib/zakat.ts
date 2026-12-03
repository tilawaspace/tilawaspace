/**
 * Zakat calculations (shared rules, used by the website; the mobile app has the same rules in
 * apps/mobile/.../data/Zakat.kt). Figures follow the common majority positions:
 *  - Money, gold, silver, trade goods, shares: 2.5% once a full lunar year has passed and the
 *    total reaches the nisab (85 g of gold or 595 g of silver).
 *  - Crops and fruits: 10% (rain-fed), 5% (irrigated at cost), 7.5% (both); nisab 5 awsuq ≈ 653 kg.
 *  - Livestock: the prophetic tables for camels, cattle and sheep/goats.
 *  - Rikaz (buried treasure): 20%; minerals: 2.5% when they reach the nisab.
 *  - Zakat al-Fitr: one saa' (≈ 2.5 kg of staple food) per person, or its value where accepted.
 */
export const GOLD_NISAB_G = 85;
export const SILVER_NISAB_G = 595;
export const CROPS_NISAB_KG = 653;
export const FITR_KG = 2.5;

export const goldPure = (grams24: number, grams21: number, grams18: number) => grams24 + (grams21 * 21) / 24 + (grams18 * 18) / 24;

export interface MoneyInput {
  cash: number; bank: number; receivables: number; stocks: number; other: number;
  gold24: number; gold21: number; gold18: number; silver: number;
  debts: number; goldPrice: number; silverPrice: number; basis: "gold" | "silver";
}

export function moneyZakat(i: MoneyInput) {
  const goldValue = goldPure(i.gold24, i.gold21, i.gold18) * i.goldPrice;
  const silverValue = i.silver * i.silverPrice;
  const total = i.cash + i.bank + i.receivables + i.stocks + i.other + goldValue + silverValue;
  const net = Math.max(0, total - i.debts);
  const nisab = i.basis === "gold" ? GOLD_NISAB_G * i.goldPrice : SILVER_NISAB_G * i.silverPrice;
  const due = nisab > 0 && net >= nisab;
  return { goldValue, silverValue, total, net, nisab, due, zakat: due ? net * 0.025 : 0 };
}

export interface TradeInput { inventory: number; cash: number; receivables: number; liabilities: number; goldPrice: number }
export function tradeZakat(i: TradeInput) {
  const net = Math.max(0, i.inventory + i.cash + i.receivables - i.liabilities);
  const nisab = GOLD_NISAB_G * i.goldPrice;
  const due = nisab > 0 && net >= nisab;
  return { net, nisab, due, zakat: due ? net * 0.025 : 0 };
}

/** Shares: traded shares by market value; long-term shares by their zakatable assets (ratio %, default 25%). */
export function sharesZakat(tradingValue: number, longTermValue: number, zakatableRatio: number, goldPrice: number) {
  const base = tradingValue + longTermValue * (zakatableRatio / 100);
  const nisab = GOLD_NISAB_G * goldPrice;
  const due = nisab > 0 && base >= nisab;
  return { base, nisab, due, zakat: due ? base * 0.025 : 0 };
}

export type Irrigation = "rain" | "irrigated" | "mixed";
export function cropsZakat(kg: number, irrigation: Irrigation) {
  const rate = irrigation === "rain" ? 0.1 : irrigation === "irrigated" ? 0.05 : 0.075;
  const due = kg >= CROPS_NISAB_KG;
  return { rate, due, zakatKg: due ? kg * rate : 0 };
}

/** What is owed for a number of animals: list of [count, animal key]. */
export type Due = Array<[number, string]>;

export function camelsZakat(n: number): Due {
  if (n < 5) return [];
  if (n < 25) return [[Math.floor(n / 5), "sheep"]];
  if (n <= 35) return [[1, "bintMakhad"]];
  if (n <= 45) return [[1, "bintLabun"]];
  if (n <= 60) return [[1, "hiqqah"]];
  if (n <= 75) return [[1, "jadhaah"]];
  if (n <= 90) return [[2, "bintLabun"]];
  if (n <= 120) return [[2, "hiqqah"]];
  // Above 120: a bint labun for every 40 and a hiqqah for every 50.
  const m = n - (n % 10);
  for (let h = Math.floor(m / 50); h >= 0; h--) {
    const rest = m - h * 50;
    if (rest % 40 === 0) return ([[rest / 40, "bintLabun"], [h, "hiqqah"]] as Due).filter(([c]) => c > 0);
  }
  return [];
}

export function cattleZakat(n: number): Due {
  if (n < 30) return [];
  if (n < 40) return [[1, "tabi"]];
  if (n < 60) return [[1, "musinnah"]];
  // From 60: a tabi' for every 30 and a musinnah for every 40.
  const m = n - (n % 10);
  for (let b = Math.floor(m / 40); b >= 0; b--) {
    const rest = m - b * 40;
    if (rest % 30 === 0) return ([[rest / 30, "tabi"], [b, "musinnah"]] as Due).filter(([c]) => c > 0);
  }
  return [];
}

export function sheepZakat(n: number): Due {
  if (n < 40) return [];
  if (n <= 120) return [[1, "sheep"]];
  if (n <= 200) return [[2, "sheep"]];
  if (n <= 399) return [[3, "sheep"]];
  return [[Math.floor(n / 100), "sheep"]];
}

export function rikazZakat(treasure: number, minerals: number, goldPrice: number) {
  const nisab = GOLD_NISAB_G * goldPrice;
  const mineralsDue = nisab > 0 && minerals >= nisab;
  return { treasureZakat: treasure * 0.2, mineralsDue, mineralsZakat: mineralsDue ? minerals * 0.025 : 0 };
}

export function fitrZakat(persons: number, pricePerSaa: number) {
  return { kg: persons * FITR_KG, value: persons * pricePerSaa };
}
