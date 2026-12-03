export type PlanId = "starter" | "pro" | "team";

export type PlanConfig = {
  id: PlanId;
  name: string;
  price: string;
  priceInr: number;
  perKeyInr: number;
  perCharInr: number;
  maxKeys: number;
  maxBatchLanguages: number;
  cloudSync: boolean;
};

export const PLANS: Record<PlanId, PlanConfig> = {
  starter: {
    id: "starter",
    name: "Starter",
    price: "₹0",
    priceInr: 0,
    perKeyInr: 1,
    perCharInr: 0.02,
    maxKeys: 50,
    maxBatchLanguages: 2,
    cloudSync: false,
  },
  pro: {
    id: "pro",
    name: "Pro Studio",
    price: "₹999/mo",
    priceInr: 999,
    perKeyInr: 0.5,
    perCharInr: 0.01,
    maxKeys: 500,
    maxBatchLanguages: 15,
    cloudSync: true,
  },
  team: {
    id: "team",
    name: "Team",
    price: "₹2,999/mo",
    priceInr: 2999,
    perKeyInr: 0.25,
    perCharInr: 0.005,
    maxKeys: 5000,
    maxBatchLanguages: 50,
    cloudSync: true,
  },
};

export function getPlanConfig(plan?: string): PlanConfig {
  if (plan === "pro" || plan === "team") return PLANS[plan];
  return PLANS.starter;
}
