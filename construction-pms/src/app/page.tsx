'use client';

import React, { useState, useEffect } from 'react';
import { ProjectSpec, ProjectState, JalaaliDate } from '@/types';
import { generateStandardWBS } from '@/data/wbs-template';
import { generateActivities, calculateCPM } from '@/lib/cpm-engine';
import { generateCBS, normalizeCBS } from '@/lib/cbs-engine';
import { generateMonthlyBudget } from '@/lib/budget-engine';
import { getCurrentJalaaliDate } from '@/utils/jalaali';
import SpecForm from '@/components/SpecForm';

type WizardStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export default function Home() {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [projectState, setProjectState] = useState<ProjectState | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Step 1: Complete Spec
  const handleSpecComplete = (spec: ProjectSpec) => {
    // Generate WBS based on spec
    const wbs = generateStandardWBS(spec.basementFloors, spec.groundFloors);
    
    // Generate CBS based on WBS and budget
    const cbs = generateCBS(wbs, spec.initialBudget);
    
    // Generate activities from WBS
    const activities = generateActivities(wbs, spec.startDate);
    
    // Generate monthly budget
    const monthlyBudgets = generateMonthlyBudget(activities, cbs, spec.startDate);
    
    setProjectState({
      spec,
      wbs,
      cbs,
      activities,
      baseline: null,
      monthlyBudgets,
      progressEntries: [],
      currentReportNumber: 1,
      lastUpdated: getCurrentJalaaliDate(),
      versions: [],
    });
    
    setCurrentStep(2);
  };

  // Auto-save functionality
  useEffect(() => {
    if (projectState && !isSaving) {
      const saveTimeout = setTimeout(() => {
        setIsSaving(true);
        try {
          localStorage.setItem('construction-pms-state', JSON.stringify(projectState));
        } catch (e) {
          console.error('Failed to save state:', e);
        } finally {
          setIsSaving(false);
        }
      }, 1000);
      
      return () => clearTimeout(saveTimeout);
    }
  }, [projectState]);

  // Load saved state on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('construction-pms-state');
      if (saved) {
        const parsed = JSON.parse(saved);
        setProjectState(parsed);
        setCurrentStep(2); // Start from step 2 if data exists
      }
    } catch (e) {
      console.error('Failed to load saved state:', e);
    }
  }, []);

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <SpecForm onComplete={handleSpecComplete} initialData={projectState?.spec} />;
      
      case 2:
        return (
          <div className="max-w-6xl mx-auto p-6">
            <div className="bg-white rounded-lg shadow-md p-8 mb-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">مرحله ۲: تولید برنامه زمان‌بندی</h2>
              <p className="text-slate-600 mb-6">
                برنامه زمان‌بندی پروژه به‌صورت خودکار بر اساس WBS و روابط پیش‌نیاز تولید شده است.
              </p>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="px-4 py-2 text-right">کد</th>
                      <th className="px-4 py-2 text-right">فعالیت</th>
                      <th className="px-4 py-2 text-center">مدت (روز)</th>
                      <th className="px-4 py-2 text-center">شروع زودهنگام</th>
                      <th className="px-4 py-2 text-center">پایان زودهنگام</th>
                      <th className="px-4 py-2 text-center">شناوری کل</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projectState?.activities.slice(0, 20).map((activity) => (
                      <tr key={activity.id} className="border-b hover:bg-slate-50">
                        <td className="px-4 py-2 text-right" dir="ltr">{activity.wbsId.replace('wbs-', '')}</td>
                        <td className="px-4 py-2 text-right">{activity.name}</td>
                        <td className="px-4 py-2 text-center" dir="ltr">{activity.duration}</td>
                        <td className="px-4 py-2 text-center" dir="ltr">{activity.earlyStart}</td>
                        <td className="px-4 py-2 text-center" dir="ltr">{activity.earlyFinish}</td>
                        <td className="px-4 py-2 text-center" dir="ltr">{activity.totalFloat}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              <div className="mt-6 flex justify-between">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="px-6 py-2 bg-slate-200 text-slate-700 rounded-md hover:bg-slate-300 transition"
                >
                  ← بازگشت
                </button>
                <button
                  onClick={() => setCurrentStep(3)}
                  className="px-8 py-3 bg-gradient-to-l from-blue-600 to-blue-700 text-white font-medium rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all shadow-md"
                >
                  ادامه →
                </button>
              </div>
            </div>
          </div>
        );
      
      case 3:
        return (
          <div className="max-w-6xl mx-auto p-6">
            <div className="bg-white rounded-lg shadow-md p-8 mb-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">مرحله ۳: ساختار شکست هزینه (CBS)</h2>
              <p className="text-slate-600 mb-6">
                وزن هر قلم را از منوی کشویی انتخاب کنید یا وزن پیشنهادی وارد نمایید. مجموع وزن‌ها به‌صورت خودکار به ۱۰۰٪ نرمال می‌شود.
              </p>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="px-4 py-2 text-right">کد</th>
                      <th className="px-4 py-2 text-right">عنوان</th>
                      <th className="px-4 py-2 text-center">وزن (%)</th>
                      <th className="px-4 py-2 text-left">هزینه (میلیون تومان)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projectState?.cbs.map((item) => {
                      const wbsItem = projectState.wbs.find(w => w.id === item.wbsId);
                      return (
                        <tr key={item.wbsId} className="border-b hover:bg-slate-50">
                          <td className="px-4 py-2 text-right" dir="ltr">{wbsItem?.code || ''}</td>
                          <td className="px-4 py-2 text-right">{wbsItem?.name || ''}</td>
                          <td className="px-4 py-2 text-center" dir="ltr">{item.normalizedWeight.toFixed(2)}</td>
                          <td className="px-4 py-2 text-left" dir="ltr">{item.cost.toLocaleString('fa-IR')}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-100 font-bold">
                    <tr>
                      <td colSpan={2} className="px-4 py-2 text-right">مجموع</td>
                      <td className="px-4 py-2 text-center" dir="ltr">
                        {projectState?.cbs.reduce((sum, i) => sum + i.normalizedWeight, 0).toFixed(2)}
                      </td>
                      <td className="px-4 py-2 text-left" dir="ltr">
                        {projectState?.cbs.reduce((sum, i) => sum + i.cost, 0).toLocaleString('fa-IR')}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              
              <div className="mt-6 flex justify-between">
                <button
                  onClick={() => setCurrentStep(2)}
                  className="px-6 py-2 bg-slate-200 text-slate-700 rounded-md hover:bg-slate-300 transition"
                >
                  ← بازگشت
                </button>
                <button
                  onClick={() => setCurrentStep(4)}
                  className="px-8 py-3 bg-gradient-to-l from-blue-600 to-blue-700 text-white font-medium rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all shadow-md"
                >
                  ذخیره Baseline و ادامه →
                </button>
              </div>
            </div>
          </div>
        );
      
      case 4:
        const totalBudget = projectState?.monthlyBudgets.reduce((sum, b) => sum + b.plannedCost, 0) || 0;
        return (
          <div className="max-w-6xl mx-auto p-6">
            <div className="bg-white rounded-lg shadow-md p-8 mb-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">مرحله ۴: بودجه‌بندی ماهیانه</h2>
              <p className="text-slate-600 mb-6">
                بودجه مصرفی ماهیانه بر اساس توزیع هزینه فعالیت‌ها محاسبه شده است.
              </p>
              
              <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-slate-600">کل بودجه پروژه</p>
                    <p className="text-xl font-bold text-blue-700" dir="ltr">
                      {totalBudget.toLocaleString('fa-IR')} میلیون تومان
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">مدت پروژه</p>
                    <p className="text-xl font-bold text-blue-700" dir="ltr">
                      {Math.max(...(projectState?.activities.map(a => a.earlyFinish) || [0]))} روز
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="px-4 py-2 text-right">ماه/سال</th>
                      <th className="px-4 py-2 text-left">بودجه مصوب (میلیون تومان)</th>
                      <th className="px-4 py-2 text-left">بودجه تجمعی (میلیون تومان)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projectState?.monthlyBudgets.slice(0, 12).map((budget, idx) => {
                      const cumulative = projectState.monthlyBudgets.slice(0, idx + 1).reduce((sum, b) => sum + b.plannedCost, 0);
                      return (
                        <tr key={`${budget.jalaaliYear}-${budget.jalaaliMonth}`} className="border-b hover:bg-slate-50">
                          <td className="px-4 py-2 text-right">
                            {budget.jalaaliMonth.toString().padStart(2, '0')}/{budget.jalaaliYear.toString().slice(-2)}
                          </td>
                          <td className="px-4 py-2 text-left" dir="ltr">{budget.plannedCost.toLocaleString('fa-IR')}</td>
                          <td className="px-4 py-2 text-left" dir="ltr">{cumulative.toLocaleString('fa-IR')}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              
              <div className="mt-6 flex justify-between">
                <button
                  onClick={() => setCurrentStep(3)}
                  className="px-6 py-2 bg-slate-200 text-slate-700 rounded-md hover:bg-slate-300 transition"
                >
                  ← بازگشت
                </button>
                <button
                  onClick={() => setCurrentStep(5)}
                  className="px-8 py-3 bg-gradient-to-l from-green-600 to-green-700 text-white font-medium rounded-lg hover:from-green-700 hover:to-green-800 transition-all shadow-md"
                >
                  شروع کنترل پروژه →
                </button>
              </div>
            </div>
          </div>
        );
      
      case 5:
      case 6:
      case 7:
      case 8:
        return (
          <div className="max-w-6xl mx-auto p-6">
            <div className="bg-white rounded-lg shadow-md p-8 mb-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">مرحله {currentStep}: {
                currentStep === 5 ? 'ورود پیشرفت ماهیانه' :
                currentStep === 6 ? 'انتقال خلاصه پیشرفت' :
                currentStep === 7 ? 'ثبت هزینه واقعی' :
                'گزارش داشبورد ماهیانه'
              }</h2>
              <p className="text-slate-600 mb-6">
                این بخش در حال توسعه است...
              </p>
              
              <div className="flex justify-between">
                <button
                  onClick={() => setCurrentStep((currentStep - 1) as WizardStep)}
                  className="px-6 py-2 bg-slate-200 text-slate-700 rounded-md hover:bg-slate-300 transition"
                >
                  ← بازگشت
                </button>
                {currentStep < 8 && (
                  <button
                    onClick={() => setCurrentStep((currentStep + 1) as WizardStep)}
                    className="px-8 py-3 bg-gradient-to-l from-blue-600 to-blue-700 text-white font-medium rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all shadow-md"
                  >
                    ادامه →
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100" dir="rtl">
      {/* Header */}
      <header className="bg-gradient-to-l from-slate-800 to-slate-900 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">سیستم مدیریت پروژه‌های ساختمانی</h1>
              <p className="text-sm text-slate-300 mt-1">الگوی برنامه‌ریزی و کنترل پروژه با اسکلت بتنی</p>
            </div>
            <div className="text-left">
              {projectState?.spec && (
                <div>
                  <p className="text-sm">{projectState.spec.projectName}</p>
                  <p className="text-xs text-slate-400" dir="ltr">{projectState.spec.projectNumber}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="bg-white shadow-md">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((step) => (
              <React.Fragment key={step}>
                <div className="flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      step <= currentStep
                        ? 'bg-gradient-to-l from-blue-600 to-blue-700 text-white'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {step < currentStep ? '✓' : step}
                  </div>
                  <span className={`text-xs mt-1 ${step <= currentStep ? 'text-blue-700' : 'text-slate-400'}`}>
                    {step === 1 ? 'Spec' :
                     step === 2 ? 'زمان‌بندی' :
                     step === 3 ? 'CBS' :
                     step === 4 ? 'Budget' :
                     step === 5 ? 'Progress' :
                     step === 6 ? 'انتقال' :
                     step === 7 ? 'هزینه' :
                     'گزارش'}
                  </span>
                </div>
                {step < 8 && (
                  <div className={`flex-1 h-0.5 mx-2 ${step < currentStep ? 'bg-blue-600' : 'bg-slate-200'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {renderStep()}
      </main>

      {/* Footer */}
      <footer className="bg-slate-800 text-slate-300 py-6 mt-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm">
            سیستم مدیریت پروژه‌های ساختمانی - نسخه ۱.۰
          </p>
          <p className="text-xs text-slate-400 mt-2">
            طراحی شده برای پروژه‌های با اسکلت بتنی
          </p>
          {isSaving && <p className="text-xs text-amber-400 mt-2">در حال ذخیره‌سازی...</p>}
        </div>
      </footer>
    </div>
  );
}
