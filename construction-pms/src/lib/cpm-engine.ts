// CPM (Critical Path Method) scheduling engine

import { Activity, WBSItem } from '@/types';

export interface SchedulingOptions {
  workingHoursPerDay: number;
  workStartHour: number;
  workEndHour: number;
  weekends: number[]; // 0 = Sunday, 6 = Saturday
  exceptions: { date: string; isWorking: boolean }[];
}

const DEFAULT_OPTIONS: SchedulingOptions = {
  workingHoursPerDay: 8,
  workStartHour: 8,
  workEndHour: 17,
  weekends: [5], // Friday is weekend (5 in JS Date where 0=Sunday)
  exceptions: [],
};

/**
 * Generate activities from WBS with default durations and dependencies
 */
export function generateActivities(wbs: WBSItem[], startDate: { jy: number; jm: number; jd: number }): Activity[] {
  const activities: Activity[] = [];
  
  // Default durations (in days) based on the reference template
  const durationMap: Record<string, number> = {
    '1': 30,   // تجهیز کارگاه
    '2': 20,   // عملیات خاک
    '3': 20,   // فونداسیون
    '4-G': 20, // ستون همکف
    '4-13': 15, // بام
    '5': 90,   // بناکاری
    '5-1': 180, // تأسیسات مکانیکی
    '5-2': 180, // تأسیسات برقی
    '5-3': 60,  // آسانسور
    '5-4': 60,  // اعلام حریق
    '5-5': 60,  // اطفاء حریق
    '5-6': 90,  // تهویه
    '5-7': 45,  // چینی بهداشتی
    '5-8': 60,  // رادیاتور
    '5-9': 90,  // سیم‌کشی
    '5-10': 45, // کلید و پریز
    '5-11': 30, // تابلو برق
    '5-12': 60, // موتورخانه
    '6': 280,  // نماکاری
    '6-1': 280, // نما
    '6-2': 60,  // محوطه
    '7': 280,  // نازک‌کاری
    '7-1': 90,  // گچ‌کاری
    '7-2': 60,  // رنگ‌آمیزی
    '7-3': 45,  // کابینت
    '7-4': 45,  // در و پنجره
    '7-5': 30,  // نرده
    '7-6': 15,  // نظافت
  };

  // Default predecessors (FS relationships)
  const predecessorMap: Record<string, string[]> = {
    '1': [],
    '2': ['1'],
    '3': ['2'],
    '4-G': ['3'],
    '5': ['4-04'], // Start after 4th floor
    '5-1': ['5'],
    '5-2': ['5'],
    '5-3': ['5'],
    '5-4': ['5'],
    '5-5': ['5'],
    '5-6': ['5'],
    '5-7': ['5-1', '5-8'],
    '5-8': ['5-1'],
    '5-9': ['5-2'],
    '5-10': ['5-9'],
    '5-11': ['5-9'],
    '5-12': ['5-1'],
    '6': ['4-13'],
    '6-1': ['6'],
    '6-2': ['6-1'],
    '7': ['5', '6-1'],
    '7-1': ['7'],
    '7-2': ['7-1'],
    '7-3': ['7-2'],
    '7-4': ['7-2'],
    '7-5': ['7-3', '7-4'],
    '7-6': ['7-5'],
  };

  // Process each WBS item
  for (const item of wbs) {
    if (item.isDeleted) continue;

    const duration = durationMap[item.code] || 10;
    const predecessors = predecessorMap[item.code] || [];
    
    // Map predecessor codes to activity IDs
    const predIds = predecessors
      .map(code => wbs.find(w => w.code === code && !w.isDeleted))
      .filter((w): w is NonNullable<typeof w> => !!w)
      .map(w => `act-${w.id}`);

    activities.push({
      id: `act-${item.id}`,
      wbsId: item.id,
      name: item.name,
      duration,
      earlyStart: 0,
      earlyFinish: 0,
      lateStart: 0,
      lateFinish: 0,
      totalFloat: 0,
      freeFloat: 0,
      predecessors: predIds,
      successors: [],
      progressPercent: 0,
    });
  }

  // Add floor columns as sequential activities
  const floorColumns = wbs.filter(w => 
    w.parentId === 'wbs-4' && !w.isDeleted && w.level === 2
  );
  
  let prevFloorActId: string | null = null;
  for (const floor of floorColumns) {
    const duration = 25; // Each floor takes 25 days
    
    const predecessors = prevFloorActId ? [prevFloorActId] : ['act-wbs-3'];
    
    const activity: Activity = {
      id: `act-${floor.id}`,
      wbsId: floor.id,
      name: floor.name,
      duration,
      earlyStart: 0,
      earlyFinish: 0,
      lateStart: 0,
      lateFinish: 0,
      totalFloat: 0,
      freeFloat: 0,
      predecessors,
      successors: [],
      progressPercent: 0,
    };
    
    activities.push(activity);
    prevFloorActId = activity.id;
  }

  // Calculate CPM
  return calculateCPM(activities);
}

/**
 * Calculate Critical Path Method (forward and backward pass)
 */
export function calculateCPM(activities: Activity[]): Activity[] {
  const activityMap = new Map(activities.map(a => [a.id, a]));
  
  // Build successor list
  for (const activity of activities) {
    for (const predId of activity.predecessors) {
      const pred = activityMap.get(predId);
      if (pred) {
        pred.successors = [...new Set([...pred.successors, activity.id])];
      }
    }
  }

  // Forward pass (calculate ES and EF)
  const visited = new Set<string>();
  
  function forwardPass(activityId: string) {
    if (visited.has(activityId)) return;
    
    const activity = activityMap.get(activityId);
    if (!activity) return;
    
    // Visit all predecessors first
    for (const predId of activity.predecessors) {
      forwardPass(predId);
    }
    
    // Calculate ES
    let es = 0;
    for (const predId of activity.predecessors) {
      const pred = activityMap.get(predId);
      if (pred) {
        es = Math.max(es, pred.earlyFinish);
      }
    }
    
    activity.earlyStart = es;
    activity.earlyFinish = es + activity.duration;
    
    visited.add(activityId);
  }
  
  // Find end activities (no successors)
  const endActivities = activities.filter(a => a.successors.length === 0);
  
  // Run forward pass for all activities
  for (const activity of activities) {
    forwardPass(activity.id);
  }
  
  // Find project end time
  const projectEnd = Math.max(...activities.map(a => a.earlyFinish));
  
  // Backward pass (calculate LS and LF)
  visited.clear();
  
  function backwardPass(activityId: string) {
    if (visited.has(activityId)) return;
    
    const activity = activityMap.get(activityId);
    if (!activity) return;
    
    // Visit all successors first
    for (const succId of activity.successors) {
      backwardPass(succId);
    }
    
    // Calculate LF
    let lf = projectEnd;
    for (const succId of activity.successors) {
      const succ = activityMap.get(succId);
      if (succ) {
        lf = Math.min(lf, succ.lateStart);
      }
    }
    
    activity.lateFinish = lf;
    activity.lateStart = lf - activity.duration;
    
    // Calculate floats
    activity.totalFloat = activity.lateStart - activity.earlyStart;
    
    // Calculate free float
    let ff = activity.totalFloat;
    for (const succId of activity.successors) {
      const succ = activityMap.get(succId);
      if (succ) {
        ff = Math.min(ff, succ.earlyStart - activity.earlyFinish);
      }
    }
    activity.freeFloat = Math.max(0, ff);
    
    visited.add(activityId);
  }
  
  // Run backward pass from end activities
  for (const activity of endActivities) {
    backwardPass(activity.id);
  }
  
  // Ensure all activities are processed
  for (const activity of activities) {
    backwardPass(activity.id);
  }
  
  return activities;
}

/**
 * Update activity progress
 */
export function updateActivityProgress(
  activities: Activity[],
  progressUpdates: { activityId: string; progressPercent: number; actualStart?: number; actualFinish?: number }[]
): Activity[] {
  return activities.map(activity => {
    const update = progressUpdates.find(u => u.activityId === activity.id);
    if (!update) return activity;
    
    return {
      ...activity,
      progressPercent: Math.min(100, Math.max(0, update.progressPercent)),
      actualStart: update.actualStart ?? activity.actualStart,
      actualFinish: update.actualFinish ?? activity.actualFinish,
    };
  });
}

/**
 * Get critical path activities
 */
export function getCriticalPath(activities: Activity[]): Activity[] {
  return activities.filter(a => a.totalFloat === 0);
}

/**
 * Get project duration in days
 */
export function getProjectDuration(activities: Activity[]): number {
  if (activities.length === 0) return 0;
  return Math.max(...activities.map(a => a.earlyFinish));
}
