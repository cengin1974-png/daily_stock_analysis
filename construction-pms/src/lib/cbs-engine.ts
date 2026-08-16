// CBS (Cost Breakdown Structure) calculations with normalization

import { CBSItem, WBSItem } from '@/types';

export const DEFAULT_WEIGHTS = {
  low: 0.5,
  medium: 1.0,
  high: 1.5,
};

/**
 * Generate CBS items from WBS with default weights
 */
export function generateCBS(wbs: WBSItem[], totalBudget: number): CBSItem[] {
  const cbs: CBSItem[] = [];
  
  // Default weight assignments based on WBS level and type
  const weightMap: Record<string, 'low' | 'medium' | 'high'> = {
    '1': 'medium',   // تجهیز کارگاه
    '2': 'low',      // خاکبرداری
    '3': 'high',     // فونداسیون
    '4': 'high',     // ستون‌ها
    '5': 'medium',   // بناکاری
    '6': 'medium',   // نماکاری
    '7': 'high',     // نازک‌کاری
  };

  for (const item of wbs) {
    if (item.isDeleted) continue;

    // Determine weight type based on code or use medium as default
    let weightType: 'low' | 'medium' | 'high' = 'medium';
    
    const rootCode = item.code.split('-')[0];
    if (weightMap[rootCode]) {
      weightType = weightMap[rootCode];
    }

    cbs.push({
      wbsId: item.id,
      weightType,
      normalizedWeight: 0, // Will be calculated during normalization
      cost: 0, // Will be calculated during normalization
    });
  }

  return normalizeCBS(cbs, totalBudget);
}

/**
 * Update CBS weight for an item
 */
export function updateCBSWeight(
  cbs: CBSItem[],
  wbsId: string,
  weightType: 'low' | 'medium' | 'high' | 'custom',
  customWeight?: number
): CBSItem[] {
  return cbs.map(item => {
    if (item.wbsId === wbsId) {
      return {
        ...item,
        weightType,
        customWeight: weightType === 'custom' ? customWeight : undefined,
      };
    }
    return item;
  });
}

/**
 * Normalize CBS weights to sum to exactly 100%
 * Uses largest remainder method to eliminate rounding errors
 */
export function normalizeCBS(cbs: CBSItem[], totalBudget: number): CBSItem[] {
  if (cbs.length === 0) return cbs;

  // Calculate raw weights
  const rawWeights = cbs.map(item => {
    let weight: number;
    
    switch (item.weightType) {
      case 'low':
        weight = DEFAULT_WEIGHTS.low;
        break;
      case 'medium':
        weight = DEFAULT_WEIGHTS.medium;
        break;
      case 'high':
        weight = DEFAULT_WEIGHTS.high;
        break;
      case 'custom':
        weight = item.customWeight ?? DEFAULT_WEIGHTS.medium;
        break;
      default:
        weight = DEFAULT_WEIGHTS.medium;
    }
    
    return { item, weight };
  });

  // Calculate total weight
  const totalWeight = rawWeights.reduce((sum, rw) => sum + rw.weight, 0);

  // Calculate initial normalized weights (as percentages)
  const normalized = rawWeights.map(rw => ({
    item: rw.item,
    exactWeight: (rw.weight / totalWeight) * 100,
    floorWeight: Math.floor((rw.weight / totalWeight) * 10000) / 100, // 2 decimal places
    remainder: ((rw.weight / totalWeight) * 100) - Math.floor((rw.weight / totalWeight) * 10000) / 100,
  }));

  // Sum of floored weights
  const floorSum = normalized.reduce((sum, n) => sum + n.floorWeight, 0);
  
  // Difference to reach exactly 100
  const difference = 100 - floorSum;
  
  // Sort by remainder (largest first) and distribute the difference
  const sortedByRemainder = [...normalized].sort((a, b) => b.remainder - a.remainder);
  
  // Add 0.01 to items with largest remainders until we reach 100
  const itemsToAdd = Math.round(difference * 100); // Number of 0.01 increments needed
  
  for (let i = 0; i < itemsToAdd && i < sortedByRemainder.length; i++) {
    sortedByRemainder[i].floorWeight += 0.01;
  }

  // Map back to original order and calculate costs
  return cbs.map(item => {
    const norm = normalized.find(n => n.item.wbsId === item.wbsId)!;
    const normalizedWeight = norm.floorWeight;
    const cost = (normalizedWeight / 100) * totalBudget;
    
    return {
      ...item,
      normalizedWeight,
      cost: Math.round(cost * 1000) / 1000, // Round to 3 decimal places (thousands of tomans)
    };
  });
}

/**
 * Get total CBS cost
 */
export function getTotalCBSCost(cbs: CBSItem[]): number {
  return cbs.reduce((sum, item) => sum + item.cost, 0);
}

/**
 * Get CBS summary by weight type
 */
export function getCBSSummaryByWeightType(cbs: CBSItem[]): {
  low: { count: number; cost: number };
  medium: { count: number; cost: number };
  high: { count: number; cost: number };
  custom: { count: number; cost: number };
} {
  const summary = {
    low: { count: 0, cost: 0 },
    medium: { count: 0, cost: 0 },
    high: { count: 0, cost: 0 },
    custom: { count: 0, cost: 0 },
  };

  for (const item of cbs) {
    summary[item.weightType].count++;
    summary[item.weightType].cost += item.cost;
  }

  return summary;
}

/**
 * Validate CBS weights sum to 100%
 */
export function validateCBSNormalization(cbs: CBSItem[]): {
  isValid: boolean;
  totalWeight: number;
  difference: number;
} {
  const totalWeight = cbs.reduce((sum, item) => sum + item.normalizedWeight, 0);
  const difference = Math.abs(100 - totalWeight);
  
  return {
    isValid: difference < 0.01, // Allow small floating point error
    totalWeight,
    difference,
  };
}
