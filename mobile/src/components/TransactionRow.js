import { Pressable, Text, View } from 'react-native'
import { categoryInfo, categoryLabel } from '../data/categories'
import { PAYMENT_METHODS } from '../data/quickPicks'
import { makeStyles } from '../theme'
import { useTransactionEditor } from '../transactions/TransactionEditor'
import { formatMoney, formatTime } from '../utils/format'
import { IconBadge } from './ui'

const PAYMENT_METHOD_LABELS = Object.fromEntries(PAYMENT_METHODS.map((m) => [m.value, m.label]))

/** One transaction line, shared by Home and Activity. The user's own and SMS entries open the edit form. */
export default function TransactionRow({ transaction: t, first }) {
  const s = useStyles()
  const { openEdit } = useTransactionEditor()
  const isCredit = t.direction === 'CREDIT'
  const isManual = t.source === 'MANUAL'
  const isSms = t.source === 'SMS'
  const amountText = formatMoney(t.amount, { sign: isCredit ? '+' : '-' })

  const content = (
    <>
      <IconBadge d={categoryInfo(t.category).d} />
      <View style={s.middle}>
        <Text style={s.title} numberOfLines={1}>{t.title}</Text>
        {isManual || isSms ? (
          <View style={s.tagRow}>
            {isManual ? <Text style={[s.tag, s.tagManual]}>Added by you</Text> : null}
            {isSms ? (
              <Text style={[s.tag, s.tagSms]} numberOfLines={1}>
                From SMS{t.bank ? ` · ${t.bank}${t.accountLast4 ? ` ••${t.accountLast4}` : ''}` : ''}
              </Text>
            ) : null}
          </View>
        ) : null}
        <Text style={s.meta} numberOfLines={1}>
          {categoryLabel(t.category)} · {PAYMENT_METHOD_LABELS[t.paymentMethod] ?? t.paymentMethod} · {formatTime(t.occurredAt)}
        </Text>
        {t.note ? <Text style={s.note} numberOfLines={1}>{t.note}</Text> : null}
      </View>
      <Text style={[s.amount, isCredit && s.credit]}>{amountText}</Text>
    </>
  )

  if (!isManual && !isSms) return <View style={[s.row, !first && s.divider]}>{content}</View>
  return (
    <Pressable
      onPress={() => openEdit(t)}
      accessibilityRole="button"
      accessibilityLabel={`Edit ${t.title}, ${isCredit ? 'received' : 'spent'} ${amountText}`}
      style={({ pressed }) => [s.row, !first && s.divider, pressed && s.pressed]}
    >
      {content}
    </Pressable>
  )
}

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  divider: { borderTopWidth: 1, borderTopColor: c.border },
  pressed: { backgroundColor: c.brand50 },
  middle: { flex: 1, minWidth: 0 },
  title: { fontSize: 18, fontWeight: '600', color: c.ink },
  tagRow: { flexDirection: 'row', gap: 6, marginTop: 2 },
  tag: { fontSize: 12, fontWeight: '600', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  tagManual: { backgroundColor: c.goldSoft, color: c.ink },
  tagSms: { backgroundColor: c.brand50, color: c.accent },
  meta: { fontSize: 14, color: c.muted, marginTop: 2 },
  note: { fontSize: 14, color: c.muted, fontStyle: 'italic' },
  amount: { fontSize: 18, fontWeight: '700', color: c.ink },
  credit: { color: c.success },
}))
