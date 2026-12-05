import { authorizedRequest } from './authApi.js'

/**
 * @typedef {{ title: string, direction: 'DEBIT' | 'CREDIT', amount: string, category: string,
 *             paymentMethod: string, occurredAt: string, note?: string | null }} TransactionInput
 * occurredAt is an ISO instant; amount a decimal string.
 */

/** @param {TransactionInput} transaction */
export function createTransaction(transaction) {
  return authorizedRequest('/api/v1/transactions', { method: 'POST', body: transaction })
}

/** @param {TransactionInput} transaction */
export function updateTransaction(id, transaction) {
  return authorizedRequest(`/api/v1/transactions/${encodeURIComponent(id)}`, { method: 'PUT', body: transaction })
}

export function deleteTransaction(id) {
  return authorizedRequest(`/api/v1/transactions/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
