// Type definitions for Construction Project Management System

export interface JalaaliDate {
  jy: number; // Jalaali year
  jm: number; // Jalaali month
  jd: number; // Jalaali day
}

export interface ProjectSpec {
  client: string; // کارفرما
  contractor: string; // پیمانکار
  projectName: string; // عنوان پروژه
  projectNumber: string; // شماره پروژه
  company: string; // شرکت
  location: string; // محل پروژه
  initialBudget: number; // بودجه اولیه (میلیون تومان)
  startDate: JalaaliDate; // تاریخ شروع
  basementFloors: number; // تعداد طبقه زیرزمین
  groundFloors: number; // تعداد طبقه روی زمین
  totalArea: number; // مساحت کل (م²)
  structureType: 'concrete' | 'steel' | 'other'; // نوع اسکلت
}

export interface WBSItem {
  id: string;
  code: string;
  name: string;
  parentId: string | null;
  level: number;
  isDeleted?: boolean;
  order: number;
}

export interface CBSItem {
  wbsId: string;
  weightType: 'low' | 'medium' | 'high' | 'custom';
  customWeight?: number;
  normalizedWeight: number;
  cost: number;
}

export interface Activity {
  id: string;
  wbsId: string;
  name: string;
  duration: number; // days
  earlyStart: number; // day index from project start
  earlyFinish: number;
  lateStart: number;
  lateFinish: number;
  totalFloat: number;
  freeFloat: number;
  predecessors: string[];
  successors: string[];
  actualStart?: number;
  actualFinish?: number;
  progressPercent: number;
  baselineStart?: number;
  baselineFinish?: number;
}

export interface MonthlyBudget {
  jalaaliYear: number;
  jalaaliMonth: number;
  plannedCost: number;
  actualCost: number;
}

export interface ProgressEntry {
  activityId: string;
  progressPercent: number;
  actualStart?: number;
  actualFinish?: number;
  statusDate: JalaaliDate;
}

export interface EVMMetrics {
  pv: number; // Planned Value
  ev: number; // Earned Value
  ac: number; // Actual Cost
  spi: number; // Schedule Performance Index
  cpi: number; // Cost Performance Index
  eac: number; // Estimate at Completion
  etc: number; // Estimate to Complete
  bac: number; // Budget at Completion
  sv: number; // Schedule Variance
  cv: number; // Cost Variance
}

export interface ProjectBaseline {
  id: string;
  name: string;
  createdDate: JalaaliDate;
  startDate: JalaaliDate;
  activities: Activity[];
  budget: MonthlyBudget[];
  totalCost: number;
}

export interface ProjectState {
  spec: ProjectSpec;
  wbs: WBSItem[];
  cbs: CBSItem[];
  activities: Activity[];
  baseline: ProjectBaseline | null;
  monthlyBudgets: MonthlyBudget[];
  progressEntries: ProgressEntry[];
  currentReportNumber: number;
  lastUpdated: JalaaliDate;
  versions: ProjectBaseline[];
}

export const DEFAULT_WEIGHTS = {
  low: 0.5,
  medium: 1.0,
  high: 1.5,
};

export const VALIDATION_RULES = {
  maxBasementFloors: 3,
  maxGroundFloors: 13,
  maxTotalArea: 10000,
  allowedStructureTypes: ['concrete'] as const,
};
