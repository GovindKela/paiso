import { bankFromSender, parseBankSms } from '../src/sms/parseBankSms'

const sms = (address, body) => ({ ref: 'a'.repeat(64), address, body, date: Date.UTC(2026, 11, 5, 8, 30) })

describe('parseBankSms', () => {
  test('HDFC UPI debit', () => {
    const r = parseBankSms(sms('AX-HDFCBK', 'Rs.349.50 debited from a/c **4321 on 05-12-26 to VPA swiggy@icici (UPI Ref No 123456789012). Not you? Call 18002586161'))
    expect(r).toMatchObject({ direction: 'DEBIT', amount: '349.50', merchant: 'swiggy@icici', paymentMethod: 'UPI', bank: 'HDFC', accountLast4: '4321', confident: true })
    expect(r.occurredAt).toBe('2026-12-05T08:30:00.000Z')
  })

  test('SBI card purchase', () => {
    const r = parseBankSms(sms('VM-SBIINB', 'Dear Customer, INR 1,250.00 spent on your SBI Credit Card ending 8765 at AMAZON PAY on 05/12/26. Avl lmt Rs 45,000.'))
    expect(r).toMatchObject({ direction: 'DEBIT', amount: '1250.00', merchant: 'AMAZON PAY', paymentMethod: 'CARD', bank: 'SBI', accountLast4: '8765', confident: true })
  })

  test('ICICI salary credit', () => {
    const r = parseBankSms(sms('JD-ICICIB', 'ICICI Bank Acct XX1111 credited with Rs 45,000.00 on 01-Dec-26; Info: SALARY ACME CORP. Avl Bal Rs 52,310.20'))
    expect(r).toMatchObject({ direction: 'CREDIT', amount: '45000.00', bank: 'ICICI', accountLast4: '1111', confident: true })
    expect(r.merchant).toMatch(/SALARY ACME CORP/)
  })

  test('Axis ATM withdrawal is cash', () => {
    const r = parseBankSms(sms('BZ-AXISBK', 'Rs 2000 withdrawn from A/c no. XX2222 at ATM HYD123 on 05-12-2026.'))
    expect(r).toMatchObject({ direction: 'DEBIT', amount: '2000.00', paymentMethod: 'CASH', bank: 'Axis', accountLast4: '2222' })
  })

  test('unknown bank or missing merchant is parsed but not confident', () => {
    const r = parseBankSms(sms('AD-FEDBNK', 'Your a/c XX9999 is debited for Rs 500.00 on 05-12-26.'))
    expect(r).toMatchObject({ direction: 'DEBIT', amount: '500.00', bank: 'Federal', confident: false })
    expect(r.merchant).toBe('Federal debit')
  })

  test('mixed debit and credit words are not confident', () => {
    const r = parseBankSms(sms('AX-HDFCBK', 'Rs 100 credited to a/c **4321; earlier Rs 100 debited was reversed to RAMESH.'))
    expect(r.confident).toBe(false)
  })

  test.each([
    ['OTP', 'Your OTP for txn of Rs 499 at AMAZON is 123456. Do not share.'],
    ['future autopay', 'Rs 799 will be debited from a/c **4321 on 10-12-26 for NETFLIX.'],
    ['failed', 'Txn of Rs 250 at ZOMATO failed due to insufficient balance.'],
    ['offer', 'Get a pre-approved loan of Rs 5,00,000! Offer valid till Dec.'],
    ['collect request', 'Rs 300 requested by ramesh@ybl. Approve in your UPI app.'],
    ['no amount', 'Your HDFC Bank account statement is ready.'],
  ])('ignores %s', (_, body) => {
    expect(parseBankSms(sms('AX-HDFCBK', body))).toBeNull()
  })
})

describe('bankFromSender', () => {
  test('maps DLT sender ids to banks', () => {
    expect(bankFromSender('AX-HDFCBK')).toBe('HDFC')
    expect(bankFromSender('VM-SBIINB-S')).toBe('SBI')
    expect(bankFromSender('JD-ICICIT')).toBe('ICICI')
    expect(bankFromSender('+919876543210')).toBeNull()
  })
})
