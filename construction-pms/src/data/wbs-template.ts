// Standard WBS template for concrete structure buildings

import { WBSItem } from '@/types';

export function generateStandardWBS(basementFloors: number, groundFloors: number): WBSItem[] {
  const wbs: WBSItem[] = [];
  let order = 0;

  // Level 1 items
  const level1Items = [
    { code: '1', name: 'تجهیز کارگاه' },
    { code: '2', name: 'عملیات خاک و خاکبرداری' },
    { code: '3', name: 'فونداسیون' },
    { code: '4', name: 'ستون‌ها' },
    { code: '5', name: 'بناکاری' },
    { code: '6', name: 'نماکاری' },
    { code: '7', name: 'نازک‌کاری' },
  ];

  for (const item of level1Items) {
    wbs.push({
      id: `wbs-${item.code}`,
      code: item.code,
      name: item.name,
      parentId: null,
      level: 1,
      order: ++order,
    });
  }

  // Underground floors (if any)
  if (basementFloors > 0) {
    for (let i = basementFloors; i >= 1; i--) {
      const floorName = i === 1 ? 'زیرزمین' : `زیرزمین ${i}`;
      wbs.push({
        id: `wbs-4-B${i}`,
        code: `4-B${i}`,
        name: `ستون ${floorName}`,
        parentId: 'wbs-4',
        level: 2,
        order: ++order,
      });
    }
  }

  // Ground floor column
  wbs.push({
    id: 'wbs-4-G',
    code: '4-G',
    name: 'ستون همکف',
    parentId: 'wbs-4',
    level: 2,
    order: ++order,
  });

  // Upper floors (1 to groundFloors-1, since ground floor is included)
  const actualGroundFloors = groundFloors - 1; // Exclude ground floor which is already added
  for (let i = 1; i <= actualGroundFloors && i <= 12; i++) {
    wbs.push({
      id: `wbs-4-F${i}`,
      code: `4-${i.toString().padStart(2, '0')}`,
      name: `ستون طبقه ${i}`,
      parentId: 'wbs-4',
      level: 2,
      order: ++order,
    });
  }

  // Roof
  wbs.push({
    id: 'wbs-4-R',
    code: '4-13',
    name: 'بام',
    parentId: 'wbs-4',
    level: 2,
    order: ++order,
  });

  // Building works (level 2)
  const buildingWorks = [
    { code: '5-1', name: 'تأسیسات مکانیکی' },
    { code: '5-2', name: 'تأسیسات برقی' },
    { code: '5-3', name: 'آسانسور' },
    { code: '5-4', name: 'اعلام حریق' },
    { code: '5-5', name: 'اطفاء حریق' },
    { code: '5-6', name: 'تهویه و سرمایش' },
    { code: '5-7', name: 'چینی بهداشتی و شیرآلات' },
    { code: '5-8', name: 'رادیاتور و لوله‌کشی' },
    { code: '5-9', name: 'سیم‌کشی برق' },
    { code: '5-10', name: 'کلید و پریز و روشنایی' },
    { code: '5-11', name: 'تابلو برق و جریان ضعیف' },
    { code: '5-12', name: 'موتورخانه' },
  ];

  for (const item of buildingWorks) {
    wbs.push({
      id: `wbs-${item.code}`,
      code: item.code,
      name: item.name,
      parentId: 'wbs-5',
      level: 2,
      order: ++order,
    });
  }

  // Facade works (level 2)
  const facadeWorks = [
    { code: '6-1', name: 'نما' },
    { code: '6-2', name: 'کف‌سازی و محوطه' },
  ];

  for (const item of facadeWorks) {
    wbs.push({
      id: `wbs-${item.code}`,
      code: item.code,
      name: item.name,
      parentId: 'wbs-6',
      level: 2,
      order: ++order,
    });
  }

  // Finishing works (level 2)
  const finishingWorks = [
    { code: '7-1', name: 'گچ‌کاری' },
    { code: '7-2', name: 'رنگ‌آمیزی' },
    { code: '7-3', name: 'کابینت و MDF' },
    { code: '7-4', name: 'در و پنجره' },
    { code: '7-5', name: 'نرده و حفاظ' },
    { code: '7-6', name: 'نظافت و تحویل' },
  ];

  for (const item of finishingWorks) {
    wbs.push({
      id: `wbs-${item.code}`,
      code: item.code,
      name: item.name,
      parentId: 'wbs-7',
      level: 2,
      order: ++order,
    });
  }

  return renumberWBS(wbs);
}

/**
 * Renumber WBS codes after deletions
 */
export function renumberWBS(wbs: WBSItem[]): WBSItem[] {
  const activeWbs = wbs.filter(item => !item.isDeleted);
  const reordered: WBSItem[] = [];
  
  // Group by parent
  const byParent = new Map<string | null, WBSItem[]>();
  for (const item of activeWbs) {
    const key = item.parentId;
    if (!byParent.has(key)) {
      byParent.set(key, []);
    }
    byParent.get(key)!.push(item);
  }

  // Sort and renumber each group
  let globalOrder = 0;
  
  // Level 1 items first
  const level1Items = byParent.get(null) || [];
  level1Items.sort((a, b) => a.order - b.order).forEach((item, idx) => {
    reordered.push({
      ...item,
      code: `${idx + 1}`,
      order: ++globalOrder,
    });
    
    // Process children
    const children = byParent.get(item.id) || [];
    children.sort((a, b) => a.order - b.order).forEach((child, childIdx) => {
      reordered.push({
        ...child,
        code: `${idx + 1}-${childIdx + 1}`,
        order: ++globalOrder,
      });
    });
  });

  return reordered;
}

/**
 * Delete a WBS item (soft delete)
 */
export function deleteWBSItem(wbs: WBSItem[], itemId: string): WBSItem[] {
  return wbs.map(item => 
    item.id === itemId ? { ...item, isDeleted: true } : item
  );
}

/**
 * Get active (non-deleted) WBS items
 */
export function getActiveWBS(wbs: WBSItem[]): WBSItem[] {
  return wbs.filter(item => !item.isDeleted);
}
