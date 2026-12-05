// Sign-up / "About you" choices. Values match the backend enums (AgeGroup, Purpose, IncomeSource).
// Purposes and income sources are shaped by age band; the server accepts any value.

export const AGE_GROUPS = [
  { value: 'UNDER_13', label: 'Under 13', hint: 'Kids' },
  { value: 'AGE_13_17', label: '13 – 17', hint: 'Teens' },
  { value: 'AGE_18_24', label: '18 – 24', hint: 'Students & early career' },
  { value: 'AGE_25_59', label: '25 – 59', hint: 'Working life' },
  { value: 'AGE_60_PLUS', label: '60+', hint: 'Retired & seniors' },
]

export const PURPOSE_LABELS = {
  SAVE_FOR_SOMETHING: 'Save for something I want',
  TRACK_POCKET_MONEY: 'Keep track of my pocket money',
  LEARN_ABOUT_MONEY: 'Learn how money works',
  TRACK_SPENDING: 'See where my money goes',
  SAVE_MORE: 'Save more every month',
  PLAN_GOALS: 'Plan for big goals',
  MANAGE_BILLS: 'Stay on top of bills',
  GET_OUT_OF_DEBT: 'Pay off loans or debt',
  TRACK_PENSION: 'Track pension & expenses',
  SAVE_FOR_FAMILY_HEALTH: 'Save for family & health',
}

export const INCOME_SOURCE_LABELS = {
  POCKET_MONEY: 'Pocket money',
  GIFTS: 'Gifts',
  PART_TIME: 'Part-time or small jobs',
  SALARY: 'Salary',
  BUSINESS: 'Business',
  FREELANCE: 'Freelance',
  RENTAL: 'Rent from property',
  INVESTMENTS: 'Interest & investments',
  PENSION: 'Pension',
  FAMILY_SUPPORT: 'Support from family',
  OTHER: 'Something else',
  NONE: 'No income right now',
}

/** Exclusive choice: can't be combined with real sources (the server enforces this too). */
export const NO_INCOME = 'NONE'

function band(ageGroup) {
  if (ageGroup === 'UNDER_13' || ageGroup === 'AGE_13_17') return 'young'
  if (ageGroup === 'AGE_60_PLUS') return 'senior'
  return 'adult'
}

const PURPOSES_BY_BAND = {
  young: ['SAVE_FOR_SOMETHING', 'TRACK_POCKET_MONEY', 'LEARN_ABOUT_MONEY'],
  adult: ['TRACK_SPENDING', 'SAVE_MORE', 'PLAN_GOALS', 'MANAGE_BILLS', 'GET_OUT_OF_DEBT'],
  senior: ['TRACK_PENSION', 'MANAGE_BILLS', 'SAVE_FOR_FAMILY_HEALTH', 'TRACK_SPENDING'],
}

const SOURCES_BY_BAND = {
  young: ['POCKET_MONEY', 'GIFTS', 'PART_TIME', 'NONE'],
  adult: ['SALARY', 'BUSINESS', 'FREELANCE', 'RENTAL', 'INVESTMENTS', 'FAMILY_SUPPORT', 'POCKET_MONEY', 'PENSION', 'OTHER', 'NONE'],
  senior: ['PENSION', 'INVESTMENTS', 'FAMILY_SUPPORT', 'RENTAL', 'SALARY', 'BUSINESS', 'OTHER', 'NONE'],
}

/** Options for an age group, plus anything already selected (e.g. after changing age in Profile). */
export function purposeOptions(ageGroup, selected = []) {
  const base = PURPOSES_BY_BAND[band(ageGroup)]
  return [...base, ...selected.filter((p) => !base.includes(p))]
}

export function incomeSourceOptions(ageGroup, selected = []) {
  const base = SOURCES_BY_BAND[band(ageGroup)]
  return [...base, ...selected.filter((s) => !base.includes(s))]
}

/** Toggle a source, keeping "No income right now" exclusive. */
export function toggleIncomeSource(selected, source) {
  if (selected.includes(source)) return selected.filter((s) => s !== source)
  if (source === NO_INCOME) return [NO_INCOME]
  return [...selected.filter((s) => s !== NO_INCOME), source]
}

export function toggleValue(selected, value) {
  return selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]
}
