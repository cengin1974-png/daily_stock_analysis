// Budget distribution and monthly planning engine

import { MonthlyBudget, Activity, CBSItem } from '@/types';
import { toGregorian, addJalaaliMonths, getJalaaliMonthName } from '@/utils/jalaali';

/**
 * Distribute activity cost across months based on duration
 */
export function distributeActivityCost(
  activity: Activity,
  cost: number,
  startDate: { jy: number; jm: number; jd: number }
): { year: number; month: number; cost: number }[] {
  const distribution: { year: number; month: number; cost: number }[] = [];
  
  if (activity.duration <= 0 || cost <= 0) return distribution;
  
  // Calculate start and end months
  const startMonthIndex = 0;
  const endMonthIndex = Math.ceil(activity.duration / 30);
  
  const monthlyCost = cost / (endMonthIndex - startMonthIndex + 1);
  
  for (let i = startMonthIndex; i <= endMonthIndex; i++) {
    const date = addJalaaliMonths(startDate.jy, startDate.jm, startDate.jd, i);
    distribution.push({
      year: date.jy,
      month: date.jm,
      cost: monthlyCost,
    });
  }
  
  return distribution;
}

/**
 * Generate monthly budget from activities and CBS
 */
export function generateMonthlyBudget(
  activities: Activity[],
  cbs: CBSItem[],
  startDate: { jy: number; jm: number; jd: number }
): MonthlyBudget[] {
  const budgetMap = new Map<string, { plannedCost: number; actualCost: number }>();
  
  // Create cost lookup by WBS ID
  const costByWBS = new Map(cbs.map(c => [c.wbsId, c.cost]));
  
  // Distribute each activity's cost
  for (const activity of activities) {
    const cost = costByWBS.get(activity.wbsId) || 0;
    if (cost === 0) continue;
    
    const distribution = distributeActivityCost(activity, cost, startDate);
    
    for (const dist of distribution) {
      const key = `${dist.year}-${dist.month.toString().padStart(2, '0')}`;
      
      if (!budgetMap.has(key)) {
        budgetMap.set(key, { plannedCost: 0, actualCost: 0 });
      }
      
      const existing = budgetMap.get(key)!;
      existing.plannedCost += dist.cost;
    }
  }
  
  // Convert map to array
  const budgets: MonthlyBudget[] = [];
  
  for (const [key, value] of budgetMap.entries()) {
    const [year, month] = key.split('-').map(Number);
    budgets.push({
      jalaaliYear: year,
      jalaaliMonth: month,
      plannedCost: Math.round(value.plannedCost * 1000) / 1000,
      actualCost: 0,
    });
  }
  
  // Sort by date
  budgets.sort((a, b) => {
    if (a.jalaaliYear !== b.jalaaliYear) return a.jalaaliYear - b.jalaaliYear;
    return a.jalaaliMonth - b.jalaaliMonth;
  });
  
  return budgets;
}

/**
 * Update monthly budget with actual costs
 */
export function updateMonthlyBudget(
  budgets: MonthlyBudget[],
  year: number,
  month: number,
  actualCost: number
): MonthlyBudget[] {
  return budgets.map(budget => {
    if (budget.jalaaliYear === year && budget.jalaaliMonth === month) {
      return {
        ...budget,
        actualCost,
      };
    }
    return budget;
  });
}

/**
 * Get cumulative budget values
 */
export function getCumulativeBudget(budgets: MonthlyBudget[]): {
  planned: number[];
  actual: number[];
} {
  const planned: number[] = [];
  const actual: number[] = [];
  
  let plannedCum = 0;
  let actualCum = 0;
  
  for (const budget of budgets) {
    plannedCum += budget.plannedCost;
    actualCum += budget.actualCost;
    
    planned.push(plannedCum);
    actual.push(actualCum);
  }
  
  return { planned, actual };
}

/**
 * Format budget for display
 */
export function formatBudgetAmount(amount: number): string {
  return amount.toLocaleString('fa-IR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

/**
 * Get budget summary
 */
export function getBudgetSummary(budgets: MonthlyBudget[]): {
  totalPlanned: number;
  totalActual: number;
  variance: number;
  variancePercent: number;
  monthsCount: number;
} {
  const totalPlanned = budgets.reduce((sum, b) => sum + b.plannedCost, 0);
  const totalActual = budgets.reduce((sum, b) => sum + b.actualCost, 0);
  const variance = totalActual - totalPlanned;
  const variancePercent = totalPlanned > 0 ? (variance / totalPlanned) * 100 : 0;
  
  return {
    totalPlanned,
    totalActual,
    variance,
    variancePercent,
    monthsCount: budgets.length,
  };
}

/**
 * Get budget data for chart
 */
export function getBudgetChartData(budgets: MonthlyBudget[]): {
  labels: string[];
  planned: number[];
  actual: number[];
} {
  return {
    labels: budgets.map(b => `${getJalaaliMonthName(b.jalaaliMonth)} ${b.jalaaliYear.toString().slice(-2)}`),
    planned: budgets.map(b => b.plannedCost),
    actual: budgets.map(b => b.actualCost),
  };
}
