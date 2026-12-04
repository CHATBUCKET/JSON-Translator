export type PlanId = "starter" | "pro" | "team";

export type PlanConfig = {
  id: PlanId;
  name: string;
  price: string;
  priceInr: number;
  monthlyCharLimit: number;
  maxKeys: number;
  maxBatchLanguages: number;
  maxMemoryEntries: number;
  maxSavedProjects: number;
  ocrAndUrlEnabled: boolean;
  tmAutoMatch: boolean;
};

export const PLANS: Record<PlanId, PlanConfig> = {
  starter: {
    id: "starter",
    name: "Starter",
    price: "₹0/mo",
    priceInr: 0,
    monthlyCharLimit: 20_000,
    maxKeys: 100,
    maxBatchLanguages: 2,
    maxMemoryEntries: 50,
    maxSavedProjects: 3,
    ocrAndUrlEnabled: false,
    tmAutoMatch: false,
  },
  pro: {
    id: "pro",
    name: "Pro Studio",
    price: "₹999/mo",
    priceInr: 999,
    monthlyCharLimit: 500_000,
    maxKeys: 1_000,
    maxBatchLanguages: 15,
    maxMemoryEntries: 5_000,
    maxSavedProjects: 50,
    ocrAndUrlEnabled: true,
    tmAutoMatch: true,
  },
  team: {
    id: "team",
    name: "Team",
    price: "₹2,999/mo",
    priceInr: 2999,
    monthlyCharLimit: 5_000_000,
    maxKeys: 10_000,
    maxBatchLanguages: 50,
    maxMemoryEntries: 1_000_000,
    maxSavedProjects: 1_000_000,
    ocrAndUrlEnabled: true,
    tmAutoMatch: true,
  },
};

export function getPlanConfig(plan?: string): PlanConfig {
  if (plan === "pro" || plan === "team") return PLANS[plan];
  return PLANS.starter;
}

export function getNextMonthResetDate(from = new Date()): Date {
  return new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1, 0, 0, 0));
}
