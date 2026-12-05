import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import { Pressable, Text, View } from 'react-native'
import { useStyles as useUi, FieldError, Icon } from './ui'
import { formatShortDate, parseISODate, toISODate } from '../utils/dates'

/** "YYYY-MM-DD" field that opens Android's calendar. min/max are "YYYY-MM-DD" too. */
export function DateField({ label, value, onChange, min, max, error, style }) {
  const s = useUi()
  function open() {
    DateTimePickerAndroid.open({
      value: parseISODate(value) ?? new Date(),
      mode: 'date',
      minimumDate: min ? parseISODate(min) : undefined,
      maximumDate: max ? parseISODate(max) : undefined,
      onChange: (event, date) => event.type === 'set' && date && onChange(toISODate(date)),
    })
  }
  return (
    <View style={style}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={`${label ?? 'Date'}: ${formatShortDate(value)}`} style={[s.input, s.select, error && s.inputError]}>
        <Text style={s.selectText}>{formatShortDate(value) || 'Choose a date'}</Text>
        <Icon d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" size={20} />
      </Pressable>
      <FieldError message={error?.trim()} />
    </View>
  )
}

/** "HH:mm" field that opens Android's clock. */
export function TimeField({ label = 'Time', value, onChange, error, style }) {
  const s = useUi()
  const [h, m] = value.split(':').map(Number)
  function open() {
    const base = new Date()
    base.setHours(h, m, 0, 0)
    DateTimePickerAndroid.open({
      value: base,
      mode: 'time',
      onChange: (event, date) =>
        event.type === 'set' && date && onChange(`${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`),
    })
  }
  const shown = new Date(2000, 0, 1, h, m).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
  return (
    <View style={style}>
      <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={`${label}: ${shown}`} style={[s.input, s.select, error && s.inputError]}>
        <Text style={s.selectText}>{shown}</Text>
        <Icon d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" size={20} />
      </Pressable>
    </View>
  )
}
