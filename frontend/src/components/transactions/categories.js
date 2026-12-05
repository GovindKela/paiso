// One entry per backend TransactionCategory: a label, a 24x24 stroke icon and chart colours.
// Chart colours are fixed per category (never by rank), so a category keeps its colour whatever
// range is selected. They are the 8 validated categorical slots (dataviz palette), each with its
// own dark-mode step validated against the dark surface. Income categories never appear in the
// spending chart, so they share a neutral grey.
export const CATEGORY_ICONS = {
  FOOD: { label: 'Food', color: '#f47230', darkColor: '#e76624', d: 'M7 3v7a2 2 0 0 0 2 2v9M5 3v5a2 2 0 0 0 2 2M9 3v5M17 21V3c-2 0-3.5 2.5-3.5 6s1.5 4 3.5 4' },
  GROCERIES: { label: 'Groceries', color: '#00b894', darkColor: '#00a888', d: 'M3 9h18l-2 11H5L3 9zM8 9l4-5 4 5M9 13v3M15 13v3' },
  TRAVEL: { label: 'Travel', color: '#257de0', darkColor: '#338ced', d: 'M6 3h12a2 2 0 0 1 2 2v11H4V5a2 2 0 0 1 2-2zM4 11h16M8 16l-2 4M16 16l2 4M8 13.5h.01M16 13.5h.01' },
  SHOPPING: { label: 'Shopping', color: '#ee7fac', darkColor: '#e24d8b', d: 'M5 8h14l-1 13H6L5 8zM9 8V6a3 3 0 0 1 6 0v2' },
  BILLS: { label: 'Bills', color: '#6a4ce2', darkColor: '#9887ef', d: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6M9 16h3' },
  ENTERTAINMENT: { label: 'Entertainment', color: '#f2a600', darkColor: '#d28e05', d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM10 8.5v7l6-3.5-6-3.5z' },
  HEALTH: { label: 'Health', color: '#ec4647', darkColor: '#eb6263', d: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z' },
  TRANSFER: { label: 'Transfer', color: '#008a17', darkColor: '#0aac23', d: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4' },
  OTHER: { label: 'Other', color: '#8a8a8a', darkColor: '#8a8a8a', d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12h.01M12 12h.01M16 12h.01' },
  SALARY: { label: 'Salary', color: '#8a8a8a', darkColor: '#8a8a8a', d: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 10v.01M18 14v.01' },
  POCKET_MONEY: { label: 'Pocket money', color: '#8a8a8a', darkColor: '#8a8a8a', d: 'M4 8h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4zM4 8V6a2 2 0 0 1 2-2h10M16 14h.01' },
  GIFT: { label: 'Gift', color: '#8a8a8a', darkColor: '#8a8a8a', d: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2 0-4-1-4-2.5S10 3 12 7c2-4 4-3 4-1.5S14 7 12 7z' },
  REFUND: { label: 'Refund', color: '#8a8a8a', darkColor: '#8a8a8a', d: 'M4 10h11a5 5 0 0 1 0 10h-3M4 10l4-4M4 10l4 4' },
  INCOME: { label: 'Other income', color: '#8a8a8a', darkColor: '#8a8a8a', d: 'M12 3v11M7.5 9.5 12 14l4.5-4.5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2' },
}

export const OTHER_COLOR = '#8a8a8a'

/** Categories offered in the form, by direction (mirrors TransactionCategory.allows on the server). */
export const MONEY_OUT_CATEGORIES = ['FOOD', 'GROCERIES', 'TRAVEL', 'SHOPPING', 'BILLS', 'ENTERTAINMENT', 'HEALTH', 'TRANSFER', 'OTHER']
export const MONEY_IN_CATEGORIES = ['SALARY', 'POCKET_MONEY', 'GIFT', 'REFUND', 'TRANSFER', 'INCOME', 'OTHER']

export function categoryInfo(category) {
  return CATEGORY_ICONS[category] ?? CATEGORY_ICONS.OTHER
}

export function categoryLabel(category) {
  return categoryInfo(category).label
}
