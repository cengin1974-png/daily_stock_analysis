// Earned Value Management (EVM) calculations

import { EVMMetrics, Activity, CBSItem, MonthlyBudget } from '@/types';

/**
 * Calculate EVM metrics for the project
 */
export function calculateEVM(
  activities: Activity[],
  cbs: CBSItem[],
  monthlyBudgets: MonthlyBudget[],
  statusDate: number, // day index from project start
  actualCostTotal: number
): EVMMetrics {
  // Calculate total budget (BAC)
  const bac = cbs.reduce((sum, item) => sum + item.cost, 0);
  
  // Calculate Planned Value (PV) - budgeted cost of work scheduled
  let pv = 0;
  for (const budget of monthlyBudgets) {
    // This is simplified - in reality would need to map months to days
    pv += budget.plannedCost;
  }
  
  // Calculate Earned Value (EV) - budgeted cost of work performed
  let ev = 0;
  const activityMap = new Map(activities.map(a => [a.id, a]));
  
  for (const cbsItem of cbs) {
    const activity = activityMap.get(`act-${cbsItem.wbsId}`);
    if (activity) {
      ev += (cbsItem.cost * activity.progressPercent) / 100;
    }
  }
  
  // Actual Cost (AC)
  const ac = actualCostTotal;
  
  // Schedule Variance (SV)
  const sv = ev - pv;
  
  // Cost Variance (CV)
  const cv = ev - ac;
  
  // Schedule Performance Index (SPI)
  const spi = pv > 0 ? ev / pv : 1;
  
  // Cost Performance Index (CPI)
  const cpi = ac > 0 ? ev / ac : 1;
  
  // Estimate at Completion (EAC)
  const eac = cpi > 0 ? bac / cpi : bac;
  
  // Estimate to Complete (ETC)
  const etc = eac - ac;
  
  return {
    pv,
    ev,
    ac,
    spi,
    cpi,
    eac,
    etc,
    bac,
    sv,
    cv,
  };
}

/**
 * Calculate S-curve data points
 */
export function calculateSCurve(
  monthlyBudgets: MonthlyBudget[],
  activities: Activity[],
  cbs: CBSItem[]
): {
  planned: { month: number; cumulative: number }[];
  actual: { month: number; cumulative: number }[];
} {
  const planned: { month: number; cumulative: number }[] = [];
  const actual: { month: number; cumulative: number }[] = [];
  
  let plannedCumulative = 0;
  let actualCumulative = 0;
  
  for (let i = 0; i < monthlyBudgets.length; i++) {
    const budget = monthlyBudgets[i];
    plannedCumulative += budget.plannedCost;
    actualCumulative += budget.actualCost;
    
    planned.push({
      month: i + 1,
      cumulative: plannedCumulative,
    });
    
    actual.push({
      month: i + 1,
      cumulative: actualCumulative,
    });
  }
  
  return { planned, actual };
}

/**
 * Calculate physical progress percentage
 */
export function calculatePhysicalProgress(activities: Activity[]): number {
  if (activities.length === 0) return 0;
  
  // Simple average - could be weighted by duration or cost
  const totalProgress = activities.reduce((sum, a) => sum + a.progressPercent, 0);
  return totalProgress / activities.length;
}

/**
 * Calculate cost performance metrics
 */
export function calculateCostMetrics(
  plannedCost: number,
  actualCost: number,
  earnedValue: number
): {
  costVariance: number;
  costVariancePercent: number;
  estimateAtCompletion: number;
  estimateToComplete: number;
  toCompletePerformanceIndex: number;
} {
  const costVariance = earnedValue - actualCost;
  const costVariancePercent = plannedCost > 0 ? (costVariance / plannedCost) * 100 : 0;
  
  const cpi = actualCost > 0 ? earnedValue / actualCost : 1;
  const bac = plannedCost; // Simplified assumption
  
  const eac = cpi > 0 ? bac / cpi : bac;
  const etc = eac - actualCost;
  const tcpi = (bac - earnedValue) / (bac - actualCost);
  
  return {
    costVariance,
    costVariancePercent,
    estimateAtCompletion: eac,
    estimateToComplete: etc,
    toCompletePerformanceIndex: isFinite(tcpi) ? tcpi : 1,
  };
}

/**
 * Forecast project completion based on current SPI
 */
export function forecastCompletion(
  originalDuration: number,
  elapsedDays: number,
  spi: number
): {
  estimatedDuration: number;
  estimatedDelay: number;
} {
  const estimatedDuration = spi > 0 ? originalDuration / spi : originalDuration * 1.5;
  const estimatedDelay = estimatedDuration - originalDuration;
  
  return {
    estimatedDuration: Math.round(estimatedDuration),
    estimatedDelay: Math.round(estimatedDelay),
  };
}
