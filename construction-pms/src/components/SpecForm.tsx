'use client';

import React, { useState } from 'react';
import { JalaaliDate, parseJalaaliDate, formatJalaaliDate } from '@/utils/jalaali';
import { ProjectSpec, VALIDATION_RULES } from '@/types';

interface SpecFormProps {
  onComplete: (spec: ProjectSpec) => void;
  initialData?: Partial<ProjectSpec>;
}

export default function SpecForm({ onComplete, initialData }: SpecFormProps) {
  const [formData, setFormData] = useState<Partial<ProjectSpec>>({
    client: initialData?.client || '',
    contractor: initialData?.contractor || '',
    projectName: initialData?.projectName || '',
    projectNumber: initialData?.projectNumber || '',
    company: initialData?.company || '',
    location: initialData?.location || '',
    initialBudget: initialData?.initialBudget || 2000,
    startDate: initialData?.startDate || { jy: 1402, jm: 5, jd: 1 },
    basementFloors: initialData?.basementFloors || 0,
    groundFloors: initialData?.groundFloors || 5,
    totalArea: initialData?.totalArea || 500,
    structureType: 'concrete',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [validationWarning, setValidationWarning] = useState<string | null>(null);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.client?.trim()) newErrors.client = 'نام کارفرما الزامی است';
    if (!formData.contractor?.trim()) newErrors.contractor = 'نام پیمانکار الزامی است';
    if (!formData.projectName?.trim()) newErrors.projectName = 'عنوان پروژه الزامی است';
    if (!formData.projectNumber?.trim()) newErrors.projectNumber = 'شماره پروژه الزامی است';
    if (!formData.company?.trim()) newErrors.company = 'نام شرکت الزامی است';
    if (!formData.location?.trim()) newErrors.location = 'محل پروژه الزامی است';

    if (!formData.initialBudget || formData.initialBudget <= 0) {
      newErrors.initialBudget = 'بودجه باید مثبت باشد';
    }

    if (!formData.startDate) {
      newErrors.startDate = 'تاریخ شروع الزامی است';
    }

    if (formData.basementFloors === undefined || formData.basementFloors < 0) {
      newErrors.basementFloors = 'تعداد طبقات زیرزمین نامعتبر است';
    }

    if (formData.groundFloors === undefined || formData.groundFloors < 1) {
      newErrors.groundFloors = 'تعداد طبقات روی زمین نامعتبر است';
    }

    if (!formData.totalArea || formData.totalArea <= 0) {
      newErrors.totalArea = 'مساحت کل باید مثبت باشد';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const checkDomainValidation = () => {
    let warning: string | null = null;

    if (formData.structureType !== 'concrete') {
      warning = 'خارج از دامنهٔ کاربرد الگو: این سیستم فقط برای اسکلت بتنی طراحی شده است.';
    } else if ((formData.basementFloors || 0) > VALIDATION_RULES.maxBasementFloors) {
      warning = `خارج از دامنهٔ کاربرد الگو: حداکثر ${VALIDATION_RULES.maxBasementFloors} طبقه زیرزمین پشتیبانی می‌شود.`;
    } else if ((formData.groundFloors || 0) > VALIDATION_RULES.maxGroundFloors) {
      warning = `خارج از دامنهٔ کاربرد الگو: حداکثر ${VALIDATION_RULES.maxGroundFloors} طبقه روی زمین پشتیبانی می‌شود.`;
    } else if ((formData.totalArea || 0) > VALIDATION_RULES.maxTotalArea) {
      warning = `خارج از دامنهٔ کاربرد الگو: حداکثر مساحت ${VALIDATION_RULES.maxTotalArea.toLocaleString('fa-IR')} متر مربع پشتیبانی می‌شود.`;
    }

    setValidationWarning(warning);
    return !warning;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    const isValidDomain = checkDomainValidation();
    
    // Even with domain warning, allow continuation but show warning
    if (formData.startDate) {
      onComplete({
        client: formData.client!,
        contractor: formData.contractor!,
        projectName: formData.projectName!,
        projectNumber: formData.projectNumber!,
        company: formData.company!,
        location: formData.location!,
        initialBudget: formData.initialBudget!,
        startDate: formData.startDate,
        basementFloors: formData.basementFloors!,
        groundFloors: formData.groundFloors!,
        totalArea: formData.totalArea!,
        structureType: formData.structureType!,
      });
    }
  };

  const handleDateChange = (field: keyof JalaaliDate, value: string) => {
    const numValue = parseInt(value, 10) || 0;
    setFormData(prev => ({
      ...prev,
      startDate: {
        ...(prev.startDate || { jy: 1402, jm: 5, jd: 1 }),
        [field]: numValue,
      },
    }));
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-md p-8 mb-6">
        <h2 className="text-2xl font-bold text-slate-800 mb-2">مرحله ۱: تکمیل مشخصات پروژه (Spec)</h2>
        <p className="text-slate-600 mb-6">
          لطفاً اطلاعات اولیه پروژه را وارد کنید. این اطلاعات مبنای برنامه‌ریزی و کنترل پروژه قرار خواهد گرفت.
        </p>

        {validationWarning && (
          <div className="bg-amber-50 border-r-4 border-amber-500 p-4 mb-6 rounded">
            <div className="flex items-start">
              <span className="text-amber-700 ml-2">⚠️</span>
              <div>
                <p className="text-amber-800 font-medium">هشدار</p>
                <p className="text-amber-700">{validationWarning}</p>
                <p className="text-amber-600 text-sm mt-2">
                  یادآوری: این الگو فقط مرحلهٔ «پس از طراحی و اخذ پروانهٔ ساخت» را پوشش می‌دهد.
                </p>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                کارفرما <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.client}
                onChange={(e) => setFormData({ ...formData, client: e.target.value })}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.client ? 'border-red-500' : 'border-slate-300'
                }`}
                dir="rtl"
              />
              {errors.client && <p className="text-red-500 text-xs mt-1">{errors.client}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                پیمانکار <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.contractor}
                onChange={(e) => setFormData({ ...formData, contractor: e.target.value })}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.contractor ? 'border-red-500' : 'border-slate-300'
                }`}
                dir="rtl"
              />
              {errors.contractor && <p className="text-red-500 text-xs mt-1">{errors.contractor}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                عنوان پروژه <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.projectName}
                onChange={(e) => setFormData({ ...formData, projectName: e.target.value })}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.projectName ? 'border-red-500' : 'border-slate-300'
                }`}
                dir="rtl"
              />
              {errors.projectName && <p className="text-red-500 text-xs mt-1">{errors.projectName}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                شماره پروژه <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.projectNumber}
                onChange={(e) => setFormData({ ...formData, projectNumber: e.target.value })}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.projectNumber ? 'border-red-500' : 'border-slate-300'
                }`}
                dir="rtl"
              />
              {errors.projectNumber && <p className="text-red-500 text-xs mt-1">{errors.projectNumber}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                شرکت <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.company ? 'border-red-500' : 'border-slate-300'
                }`}
                dir="rtl"
              />
              {errors.company && <p className="text-red-500 text-xs mt-1">{errors.company}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                محل پروژه <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.location ? 'border-red-500' : 'border-slate-300'
                }`}
                dir="rtl"
              />
              {errors.location && <p className="text-red-500 text-xs mt-1">{errors.location}</p>}
            </div>
          </div>

          {/* Budget and Area */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                بودجه اولیه (میلیون تومان) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.initialBudget}
                onChange={(e) => setFormData({ ...formData, initialBudget: parseFloat(e.target.value) || 0 })}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.initialBudget ? 'border-red-500' : 'border-slate-300'
                }`}
                dir="ltr"
                min="0"
                step="100"
              />
              {errors.initialBudget && <p className="text-red-500 text-xs mt-1">{errors.initialBudget}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                مساحت کل (م²) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.totalArea}
                onChange={(e) => setFormData({ ...formData, totalArea: parseFloat(e.target.value) || 0 })}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.totalArea ? 'border-red-500' : 'border-slate-300'
                }`}
                dir="ltr"
                min="0"
                step="10"
              />
              {errors.totalArea && <p className="text-red-500 text-xs mt-1">{errors.totalArea}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                نوع اسکلت
              </label>
              <select
                value={formData.structureType}
                onChange={(e) => setFormData({ ...formData, structureType: e.target.value as any })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                dir="rtl"
              >
                <option value="concrete">بتنی</option>
                <option value="steel">فلزی</option>
                <option value="other">سایر</option>
              </select>
            </div>
          </div>

          {/* Floors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                تعداد طبقه زیرزمین <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.basementFloors}
                onChange={(e) => setFormData({ ...formData, basementFloors: parseInt(e.target.value) || 0 })}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.basementFloors ? 'border-red-500' : 'border-slate-300'
                }`}
                dir="ltr"
                min="0"
                max="3"
              />
              {errors.basementFloors && <p className="text-red-500 text-xs mt-1">{errors.basementFloors}</p>}
              <p className="text-xs text-slate-500 mt-1">حداکثر ۳ طبقه</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                تعداد طبقه روی زمین (همکف + طبقات) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={formData.groundFloors}
                onChange={(e) => setFormData({ ...formData, groundFloors: parseInt(e.target.value) || 1 })}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.groundFloors ? 'border-red-500' : 'border-slate-300'
                }`}
                dir="ltr"
                min="1"
                max="13"
              />
              {errors.groundFloors && <p className="text-red-500 text-xs mt-1">{errors.groundFloors}</p>}
              <p className="text-xs text-slate-500 mt-1">حداکثر ۱۳ طبقه (همکف + ۱۲)</p>
            </div>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              تاریخ شروع پروژه <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                placeholder="سال"
                value={formData.startDate?.jy || ''}
                onChange={(e) => handleDateChange('jy', e.target.value)}
                className="w-24 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                dir="ltr"
                min="1400"
                max="1450"
              />
              <span className="text-slate-500">/</span>
              <input
                type="number"
                placeholder="ماه"
                value={formData.startDate?.jm || ''}
                onChange={(e) => handleDateChange('jm', e.target.value)}
                className="w-20 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                dir="ltr"
                min="1"
                max="12"
              />
              <span className="text-slate-500">/</span>
              <input
                type="number"
                placeholder="روز"
                value={formData.startDate?.jd || ''}
                onChange={(e) => handleDateChange('jd', e.target.value)}
                className="w-20 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
                dir="ltr"
                min="1"
                max="31"
              />
            </div>
            {errors.startDate && <p className="text-red-500 text-xs mt-1">{errors.startDate}</p>}
          </div>

          {/* Submit Button */}
          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              className="px-8 py-3 bg-gradient-to-l from-blue-600 to-blue-700 text-white font-medium rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all shadow-md hover:shadow-lg"
            >
              تأیید و ادامه →
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
