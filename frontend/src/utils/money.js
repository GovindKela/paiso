/**
 * Normalises a typed amount ("40,000", "1250.5") to a decimal string for the API, or null if invalid.
 * Up to 8 whole digits and 2 decimals, matching the server's rules. Strings, never floats.
 */
export function parseAmount(input) {
  const cleaned = String(input ?? '').replace(/[,\s]/g, '')
  return /^\d{1,8}(\.\d{1,2})?$/.test(cleaned) ? cleaned : null
}
