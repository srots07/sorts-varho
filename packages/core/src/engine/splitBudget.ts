export interface SplitBudgetInput {
  transport: number;
  stay: number;
  food: number;
  total: number;
  travelers?: number;
}

export interface SplitBudgetResult {
  travelers: number;
  transport: number;
  stay: number;
  food: number;
  total: number;
}

export function splitBudget(input: SplitBudgetInput): SplitBudgetResult {
  const count = Math.max(1, Math.floor(input.travelers ?? 1));
  const per = (n: number) => Math.round(Math.max(0, n) / count);
  return {
    travelers: count,
    transport: per(input.transport),
    stay: per(input.stay),
    food: per(input.food),
    total: per(input.total),
  };
}
