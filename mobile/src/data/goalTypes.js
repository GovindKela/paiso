// One entry per backend GoalType: label and a 24x24 stroke icon.
export const GOAL_TYPES = {
  INVESTMENT: { label: 'Investment', d: 'M3 17l6-6 4 4 8-8M15 7h6v6' },
  TRIP: { label: 'Trip', d: 'M2 16l20-8-8 12-2-6-10 2zM12 14l2-2' },
  EMERGENCY_FUND: { label: 'Emergency fund', d: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM12 9v4M12 16h.01' },
  GADGET: { label: 'Gadget', d: 'M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2' },
  EDUCATION: { label: 'Education', d: 'M2 9l10-5 10 5-10 5L2 9zM6 11v5c3 2 9 2 12 0v-5' },
  OTHER: { label: 'Other', d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v8M8 12h8' },
}

export const GOAL_TYPE_ORDER = ['INVESTMENT', 'TRIP', 'EMERGENCY_FUND', 'GADGET', 'EDUCATION', 'OTHER']

export function goalTypeInfo(type) {
  return GOAL_TYPES[type] ?? GOAL_TYPES.OTHER
}
