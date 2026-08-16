// Jalaali (Persian/Shamsi) date utilities

import { toGregorian as jalaliToGregorian, toJalaali as gregorianToJalali } from 'jalaali-js';

export interface JalaaliDate {
  jy: number; // Jalaali year
  jm: number; // Jalaali month
  jd: number; // Jalaali day
}

export interface GregorianDate {
  gy: number; // Gregorian year
  gm: number; // Gregorian month
  gd: number; // Gregorian day
}

/**
 * Convert Jalaali date to Gregorian
 */
export function toGregorian(jy: number, jm: number, jd: number): GregorianDate {
  const result = jalaliToGregorian(jy, jm, jd);
  return {
    gy: result.gy,
    gm: result.gm,
    gd: result.gd,
  };
}

/**
 * Convert Gregorian date to Jalaali
 */
export function toJalaali(gy: number, gm: number, gd: number): JalaaliDate {
  const result = gregorianToJalali(gy, gm, gd);
  return {
    jy: result.jy,
    jm: result.jm,
    jd: result.jd,
  };
}

/**
 * Format Jalaali date as string (YYYY/MM/DD)
 */
export function formatJalaaliDate(jy: number, jm: number, jd: number): string {
  const month = jm.toString().padStart(2, '0');
  const day = jd.toString().padStart(2, '0');
  return `${jy}/${month}/${day}`;
}

/**
 * Get Jalaali month name
 */
export function getJalaaliMonthName(month: number): string {
  const months = [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
  ];
  return months[month - 1] || '';
}

/**
 * Get Jalaali month short name
 */
export function getJalaaliMonthShortName(month: number): string {
  const months = [
    'فر', 'ار', 'خر', 'تی', 'مر', 'شه',
    'مه', 'آب', 'آذ', 'دی', 'به', 'اس'
  ];
  return months[month - 1] || '';
}

/**
 * Add months to a Jalaali date
 */
export function addJalaaliMonths(jy: number, jm: number, jd: number, months: number): JalaaliDate {
  const totalMonths = (jy * 12) + (jm - 1) + months;
  const newYear = Math.floor(totalMonths / 12);
  const newMonth = (totalMonths % 12) + 1;
  
  // Handle day overflow
  const daysInMonth = getJalaaliDaysInMonth(newYear, newMonth);
  const newDay = Math.min(jd, daysInMonth);
  
  return { jy: newYear, jm: newMonth, jd: newDay };
}

/**
 * Get number of days in a Jalaali month
 */
export function getJalaaliDaysInMonth(year: number, month: number): number {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  
  // Check if leap year for Esfand
  const isLeap = isJalaaliLeapYear(year);
  return isLeap ? 30 : 29;
}

/**
 * Check if a Jalaali year is a leap year
 */
export function isJalaaliLeapYear(year: number): boolean {
  const remainder = year % 33;
  return [1, 5, 9, 13, 17, 22, 26, 30].includes(remainder);
}

/**
 * Parse Jalaali date string (YYYY/MM/DD or YYYY-MM-DD)
 */
export function parseJalaaliDate(dateStr: string): JalaaliDate | null {
  const match = dateStr.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!match) return null;
  
  const jy = parseInt(match[1], 10);
  const jm = parseInt(match[2], 10);
  const jd = parseInt(match[3], 10);
  
  if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
  
  return { jy, jm, jd };
}

/**
 * Get difference in months between two Jalaali dates
 */
export function jalaaliMonthDiff(date1: JalaaliDate, date2: JalaaliDate): number {
  return (date1.jy - date2.jy) * 12 + (date1.jm - date2.jm);
}

/**
 * Compare two Jalaali dates
 */
export function compareJalaaliDates(d1: JalaaliDate, d2: JalaaliDate): number {
  if (d1.jy !== d2.jy) return d1.jy - d2.jy;
  if (d1.jm !== d2.jm) return d1.jm - d2.jm;
  return d1.jd - d2.jd;
}

/**
 * Create a Date object from Jalaali date
 */
export function jalaaliToDateObject(jy: number, jm: number, jd: number): Date {
  const greg = toGregorian(jy, jm, jd);
  return new Date(greg.gy, greg.gm - 1, greg.gd);
}

/**
 * Get current Jalaali date
 */
export function getCurrentJalaaliDate(): JalaaliDate {
  const now = new Date();
  return toJalaali(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
