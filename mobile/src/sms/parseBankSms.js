// Turns one bank alert SMS into the fields Paiso uploads. Runs on the phone: the message text itself
// is never sent anywhere. Returns null for anything that isn't a completed transaction.

const BANK_CODES = {
  HDFCB: 'HDFC', SBIIN: 'SBI', SBIPS: 'SBI', CBSSB: 'SBI', SBIUP: 'SBI', ICICI: 'ICICI', AXISB: 'Axis', AXISM: 'Axis',
  KOTAK: 'Kotak', PNBSM: 'PNB', BOBTX: 'Bank of Baroda', CANBN: 'Canara', UNION: 'Union Bank', IDFCF: 'IDFC First',
  INDUS: 'IndusInd', YESBN: 'Yes Bank', PAYTM: 'Paytm Bank', AIRBN: 'Airtel Bank', FEDBN: 'Federal', IOBCH: 'IOB',
  CENTB: 'Central Bank', UCOBN: 'UCO', BOIIN: 'Bank of India',
}
// Banks whose alert formats we've written patterns for; other banks still parse, just less confidently.
const TEMPLATE_BANKS = new Set(['HDFC', 'SBI', 'ICICI', 'Axis', 'Kotak'])

const AMOUNT = /(?:rs\.?|inr|₹)\s?([\d,]+(?:\.\d{1,2})?)/i
const DEBIT = /\b(debited|spent|paid|sent|withdrawn|purchase|dr)\b/i
const CREDIT = /\b(credited|received|deposited|refunded|cr)\b/i
// Reminders, offers, failures and future debits aren't transactions that happened.
const NOT_A_TRANSACTION = /\b(otp|will be debited|due on|due date|requested|request from|reminder|offer|pre-approved|eligible|failed|declined|unsuccessful|insufficient)\b/i
const LAST4 = /(?:a\/c|acct|account|card|ac)\s*(?:no\.?)?\s*(?:ending\s*(?:with)?\s*)?[x*.]*\s?(\d{4})\b/i
const MERCHANT_PATTERNS = [
  /\b(?:to|at)\s+(?:vpa\s+)?([a-z0-9._-]+@[a-z]+)\b/i, // UPI id
  /\b(?:to|at)\s+([a-z0-9][\w&.' -]{1,40}?)(?=\s+(?:on|ref|upi|via|for|txn|avl|bal)\b|[.,\n]|$)/i,
  /\bfrom\s+([a-z0-9][\w&.@' -]{1,40}?)(?=\s+(?:on|ref|upi|via|avl|bal)\b|[.,\n]|$)/i,
  /\binfo:?\s*([\w@./ -]{2,40}?)(?=[.,\n]|$)/i,
]

export function bankFromSender(address = '') {
  const code = address.trim().toUpperCase().slice(3, 8)
  return BANK_CODES[code] ?? null
}

function direction(body) {
  const debit = body.search(DEBIT)
  const credit = body.search(CREDIT)
  if (debit < 0 && credit < 0) return { value: null, clear: false }
  if (debit >= 0 && credit >= 0) return { value: debit < credit ? 'DEBIT' : 'CREDIT', clear: false }
  return { value: debit >= 0 ? 'DEBIT' : 'CREDIT', clear: true }
}

function paymentMethod(body) {
  if (/\b(upi|vpa)\b|@[a-z]+\b/i.test(body)) return 'UPI'
  if (/\batm\b|withdrawn/i.test(body)) return 'CASH'
  if (/\b(card|pos)\b/i.test(body)) return 'CARD'
  return 'BANK_TRANSFER'
}

function merchant(body) {
  for (const pattern of MERCHANT_PATTERNS) {
    const m = body.match(pattern)
    const value = m?.[1]?.trim().replace(/\s+/g, ' ')
    if (value && !/^(your|a\/c|ac|account)\b/i.test(value)) return value.slice(0, 60)
  }
  return null
}

/**
 * @param {{ ref: string, address: string, body: string, date: number }} sms from the native module
 * @returns {null | { externalRef, occurredAt, direction, amount, merchant, paymentMethod, bank, accountLast4, confident }}
 */
export function parseBankSms(sms) {
  const body = sms.body ?? ''
  if (NOT_A_TRANSACTION.test(body)) return null

  const amountMatch = body.match(AMOUNT)
  const amount = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : NaN
  if (!Number.isFinite(amount) || amount < 1) return null

  const dir = direction(body)
  if (!dir.value) return null

  const bank = bankFromSender(sms.address)
  const found = merchant(body)
  const last4 = body.match(LAST4)?.[1] ?? null

  return {
    externalRef: sms.ref,
    occurredAt: new Date(sms.date).toISOString(),
    direction: dir.value,
    amount: amount.toFixed(2),
    merchant: found ?? `${bank ?? 'Bank'} ${dir.value === 'CREDIT' ? 'credit' : 'debit'}`,
    paymentMethod: paymentMethod(body),
    bank,
    accountLast4: last4,
    // Uncertain parses wait for the user's review instead of counting straight away.
    confident: Boolean(dir.clear && found && bank && TEMPLATE_BANKS.has(bank)),
  }
}
