import { AddTransactionIconButton } from '../transactions/AddTransactionButton.jsx'
import TransactionRow from '../transactions/TransactionRow.jsx'

/** Today's transactions, in a card like Home's other sections. */
export default function TransactionList({ transactions, currency }) {
  return (
    <section aria-labelledby="today-transactions-heading" className="rounded-2xl border border-ink/10 bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h2 id="today-transactions-heading" className="text-lg font-bold text-ink">
            Today’s transactions
          </h2>
          <span className="text-sm text-muted">{transactions.length} total</span>
        </div>
        <AddTransactionIconButton />
      </div>

      {transactions.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-ink/20 px-4 py-8 text-center text-base text-muted">
          No transactions yet today. Tap + whenever you spend or receive money.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-ink/10">
          {transactions.map((t) => (
            <TransactionRow key={t.id} transaction={t} currency={currency} />
          ))}
        </ul>
      )}
    </section>
  )
}
