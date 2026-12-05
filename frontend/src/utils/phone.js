import { getCountries, getCountryCallingCode, parsePhoneNumberFromString } from 'libphonenumber-js'

export const DEFAULT_COUNTRY = 'IN'

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' })

/** All supported countries, sorted by name: [{ code: 'IN', name: 'India', dialCode: '+91' }, ...] */
export const COUNTRIES = getCountries()
  .map((code) => ({ code, name: regionNames.of(code) ?? code, dialCode: `+${getCountryCallingCode(code)}` }))
  .sort((a, b) => a.name.localeCompare(b.name))

/**
 * Turns what the user typed into E.164, or null if it isn't a valid number.
 * A number starting with "+" is read as international and overrides the selected country.
 */
export function toE164(input, country) {
  const trimmed = input.trim()
  if (!trimmed) return null
  const parsed = trimmed.startsWith('+')
    ? parsePhoneNumberFromString(trimmed)
    : parsePhoneNumberFromString(trimmed, country)
  return parsed?.isValid() ? parsed.number : null
}
