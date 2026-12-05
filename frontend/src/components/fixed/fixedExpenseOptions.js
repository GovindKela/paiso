// Fixed monthly expenses: categories (backend FixedExpenseCategory), age-based quick picks, and
// which transaction category a payment of each one gets.

export const FIXED_CATEGORIES = {
  HOUSING: { label: 'Rent & housing', transactionCategory: 'BILLS', d: 'M4 11 12 4l8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1v-9z' },
  UTILITIES: { label: 'Bills & utilities', transactionCategory: 'BILLS', d: 'M13 2 4 14h7l-1 8 9-12h-7l1-8z' },
  EMI: { label: 'Loan / EMI', transactionCategory: 'BILLS', d: 'M3 10l9-6 9 6M5 10v9M19 10v9M9 10v9M15 10v9M3 21h18' },
  EDUCATION: { label: 'Education', transactionCategory: 'OTHER', d: 'M2 9l10-5 10 5-10 5L2 9zM6 11v5c3 2 9 2 12 0v-5' },
  INSURANCE: { label: 'Insurance', transactionCategory: 'BILLS', d: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z' },
  SUBSCRIPTIONS: { label: 'Subscriptions', transactionCategory: 'ENTERTAINMENT', d: 'M4 4v6h6M20 20v-6h-6M5 15a8 8 0 0 0 14 3M19 9A8 8 0 0 0 5 6' },
  HEALTH: { label: 'Health & medicines', transactionCategory: 'HEALTH', d: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z' },
  OTHER: { label: 'Other', transactionCategory: 'OTHER', d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 12h.01M12 12h.01M16 12h.01' },
}

export const FIXED_CATEGORY_ORDER = ['HOUSING', 'UTILITIES', 'EMI', 'EDUCATION', 'INSURANCE', 'SUBSCRIPTIONS', 'HEALTH', 'OTHER']

export function fixedCategoryInfo(category) {
  return FIXED_CATEGORIES[category] ?? FIXED_CATEGORIES.OTHER
}

const PICKS = {
  young: [
    { name: 'Mobile recharge', category: 'UTILITIES' },
    { name: 'Tuition fees', category: 'EDUCATION' },
    { name: 'Bus / metro pass', category: 'OTHER' },
    { name: 'Subscriptions', category: 'SUBSCRIPTIONS' },
  ],
  adult: [
    { name: 'Rent', category: 'HOUSING' },
    { name: 'Maintenance', category: 'HOUSING' },
    { name: 'Electricity', category: 'UTILITIES' },
    { name: 'Mobile & internet', category: 'UTILITIES' },
    { name: 'EMI / loan', category: 'EMI' },
    { name: 'School / college fees', category: 'EDUCATION' },
    { name: 'Insurance', category: 'INSURANCE' },
    { name: 'Subscriptions', category: 'SUBSCRIPTIONS' },
    { name: 'House help', category: 'OTHER' },
  ],
  senior: [
    { name: 'Rent / maintenance', category: 'HOUSING' },
    { name: 'Electricity', category: 'UTILITIES' },
    { name: 'Medicines', category: 'HEALTH' },
    { name: 'Mobile & internet', category: 'UTILITIES' },
    { name: 'Insurance', category: 'INSURANCE' },
    { name: 'House help', category: 'OTHER' },
  ],
}

export function fixedQuickPicks(ageGroup) {
  if (ageGroup === 'UNDER_13' || ageGroup === 'AGE_13_17') return PICKS.young
  if (ageGroup === 'AGE_60_PLUS') return PICKS.senior
  return PICKS.adult
}

/** "Due today", "Due in 3 days", "Was due 5 Dec", "Due 20 Dec", or '' when there's no due day. */
export function dueLabel(expense, today = new Date()) {
  if (!expense.dueDate) return ''
  const [y, m, d] = expense.dueDate.split('-').map(Number)
  const due = new Date(y, m - 1, d)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const days = Math.round((due - start) / 86_400_000)
  const date = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(due)
  if (days === 0) return 'Due today'
  if (days < 0) return `Was due ${date}`
  if (days <= 7) return `Due in ${days} day${days > 1 ? 's' : ''}`
  return `Due ${date}`
}
