import { useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import Svg, { Path, Rect } from 'react-native-svg'
import { makeStyles, useTheme } from '../theme'

/** 24×24 stroke icon, the same paths the website uses. */
export function Icon({ d, size = 24, color, strokeWidth = 1.8 }) {
  const { c } = useTheme()
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color ?? c.accent} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} />
    </Svg>
  )
}

/** Round tinted badge with an icon (categories, goal types, fixed expenses). */
export function IconBadge({ d, size = 48, tone = 'brand' }) {
  const { c } = useTheme()
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: tone === 'gold' ? c.goldSoft : c.brand50 }}>
      <Icon d={d} size={size >= 44 ? 24 : 20} />
    </View>
  )
}

export function BrandLogo({ size = 40 }) {
  const s = useStyles()
  return (
    <View style={s.row} accessibilityRole="header" accessibilityLabel="Paiso">
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Rect width="32" height="32" rx="8" fill="#0f5c4d" />
        <Path d="M11 24V8h6.5a5 5 0 0 1 0 10H11" fill="none" stroke="#f4c95d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      <Text style={s.brandText}>Paiso</Text>
    </View>
  )
}

export function Screen({ children, scroll = true, edges = ['top', 'bottom'], contentStyle, refreshControl }) {
  const s = useStyles()
  return (
    <SafeAreaView style={s.screen} edges={edges}>
      {scroll ? (
        <ScrollView contentContainerStyle={[s.screenContent, contentStyle]} keyboardShouldPersistTaps="handled" refreshControl={refreshControl}>
          {children}
        </ScrollView>
      ) : (
        <View style={[s.screenContent, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  )
}

export function H1({ children, style }) {
  const s = useStyles()
  return <Text style={[s.h1, style]} accessibilityRole="header">{children}</Text>
}

export function H2({ children, style }) {
  const s = useStyles()
  return <Text style={[s.h2, style]} accessibilityRole="header">{children}</Text>
}

export function Muted({ children, style, small }) {
  const s = useStyles()
  return <Text style={[small ? s.mutedSmall : s.muted, style]}>{children}</Text>
}

export function Card({ children, style, tone }) {
  const s = useStyles()
  return <View style={[s.card, tone === 'danger' && s.cardDanger, tone === 'gold' && s.cardGold, style]}>{children}</View>
}

/** Card with a title row (and optional right-side note), like the website's sections. */
export function Section({ title, note, description, tone, children, style }) {
  const s = useStyles()
  return (
    <Card tone={tone} style={style}>
      <View style={s.sectionHead}>
        <Text style={[s.h3, tone === 'danger' && s.dangerText]} accessibilityRole="header">{title}</Text>
        {note ? <Text style={s.mutedSmall}>{note}</Text> : null}
      </View>
      {description ? <Text style={[s.muted, s.sectionDescription]}>{description}</Text> : null}
      <View style={s.sectionBody}>{children}</View>
    </Card>
  )
}

export function Alert({ variant = 'error', children, action }) {
  const s = useStyles()
  const ok = variant === 'success'
  return (
    <View accessibilityLiveRegion="polite" style={[s.alert, ok ? s.alertSuccess : s.alertError]}>
      <Text style={[s.alertText, ok ? s.successText : s.dangerText]}>
        {children}
        {action ? <Text style={s.alertAction} onPress={action.onPress} accessibilityRole="button">{`  ${action.label}`}</Text> : null}
      </Text>
    </View>
  )
}

export function Spinner({ label }) {
  const { c } = useTheme()
  return (
    <View style={{ paddingVertical: 48, alignItems: 'center' }}>
      <ActivityIndicator size="large" color={c.brand600} accessibilityLabel={label} />
    </View>
  )
}

/**
 * variant: primary (filled green, full width), outline (bordered, green text), plain (no border, green text),
 * danger (bordered red), dangerFill (filled red), quiet (muted text). `small` = compact, content-width.
 */
export function Button({ title, onPress, loading, loadingText, disabled, variant = 'primary', small, icon, style, accessibilityLabel }) {
  const s = useStyles()
  const { c } = useTheme()
  const v = {
    primary: [s.btnPrimary, s.btnTextOnFill],
    outline: [s.btnOutline, s.btnTextAccent],
    plain: [s.btnPlain, s.btnTextAccent],
    danger: [s.btnDanger, s.btnTextDanger],
    dangerFill: [s.btnDangerFill, s.btnTextOnFill],
    quiet: [s.btnPlain, s.btnTextMuted],
    dangerPlain: [s.btnPlain, s.btnTextDanger],
  }[variant]
  const filled = variant === 'primary' || variant === 'dangerFill'
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled || loading), busy: Boolean(loading) }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [s.btn, small ? s.btnSmall : variant === 'primary' && s.btnFull, v[0], (pressed || disabled || loading) && s.dim, style]}
    >
      {loading ? <ActivityIndicator color={filled ? '#fff' : c.accent} /> : icon ? <Icon d={icon} size={20} color={filled ? '#fff' : c.accent} strokeWidth={2.2} /> : null}
      <Text style={[small ? s.btnTextSmall : s.btnText, v[1]]}>{loading ? loadingText ?? title : title}</Text>
    </Pressable>
  )
}

/** Round "+" for card headers (Home's and Activity's transaction lists). */
export function AddIconButton({ onPress, label = 'Add transaction' }) {
  const s = useStyles()
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={({ pressed }) => [s.addIcon, pressed && s.dim]}>
      <Icon d="M12 5v14M5 12h14" size={22} color="#fff" strokeWidth={2.4} />
    </Pressable>
  )
}

export function Field({ label, optional, error, hint, inputStyle, large, ...inputProps }) {
  const s = useStyles()
  const { c } = useTheme()
  return (
    <View>
      {label ? (
        <Text style={s.label}>
          {label}
          {optional ? <Text style={s.optional}> (optional)</Text> : null}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor={c.muted}
        accessibilityLabel={label}
        style={[s.input, large && s.inputLarge, error && s.inputError, inputProps.editable === false && s.inputReadOnly, inputStyle]}
        {...inputProps}
      />
      {hint ? <Text style={s.hint}>{hint}</Text> : null}
      <FieldError message={error} />
    </View>
  )
}

export function FieldError({ message }) {
  const s = useStyles()
  return message ? <Text style={s.error} accessibilityLiveRegion="polite">{message}</Text> : null
}

export function PasswordField({ label = 'Password', value, onChangeText, error, autoComplete = 'password' }) {
  const s = useStyles()
  const { c } = useTheme()
  const [shown, setShown] = useState(false)
  return (
    <View>
      <Text style={s.label}>{label}</Text>
      <View>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!shown}
          autoComplete={autoComplete}
          autoCapitalize="none"
          accessibilityLabel={label}
          placeholderTextColor={c.muted}
          style={[s.input, s.inputWithButton, error && s.inputError]}
        />
        <Pressable onPress={() => setShown((v) => !v)} accessibilityRole="button" accessibilityLabel={shown ? 'Hide password' : 'Show password'} style={s.inputButton}>
          <Text style={s.inputButtonText}>{shown ? 'Hide' : 'Show'}</Text>
        </Pressable>
      </View>
      <FieldError message={error} />
    </View>
  )
}

/** Pill chip. `size="lg"` matches the website's larger chips (date presets, sign-up answers). */
export function Chip({ label, selected, onPress, size = 'md', check, disabled }) {
  const s = useStyles()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected), disabled: Boolean(disabled) }}
      onPress={onPress}
      disabled={disabled}
      style={[s.chip, size === 'lg' && s.chipLg, selected ? s.chipOn : s.chipOff]}
    >
      <Text style={[size === 'lg' ? s.chipTextLg : s.chipText, selected && s.onFill]}>
        {check && selected ? '✓ ' : ''}
        {label}
      </Text>
    </Pressable>
  )
}

/** Multi- or single-select chips (sign-up answers, About you). */
export function ChoiceChips({ legend, options, selected, onToggle, multi = true }) {
  const s = useStyles()
  return (
    <View>
      {legend ? <Text style={s.label}>{legend}</Text> : null}
      <View style={s.wrap}>
        {options.map((o) => (
          <Chip key={o.value} size="lg" label={o.label} check={multi} selected={selected.includes(o.value)} onPress={() => onToggle(o.value)} />
        ))}
      </View>
    </View>
  )
}

/** Segmented switch on a paper track (Monthly / Weekly / Daily, Money out / Money in). */
export function Segmented({ options, value, onChange, tall }) {
  const s = useStyles()
  return (
    <View style={s.segment} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[s.segmentItem, tall && s.segmentTall, on && s.segmentOn]}>
            <Text style={[tall ? s.segmentTextTall : s.segmentText, on ? s.inkText : s.mutedText]}>{o.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Grid tile choice with an icon (categories, goal types, age groups). */
export function Tile({ label, hint, icon, iconTone, selected, onPress, style }) {
  const s = useStyles()
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected: Boolean(selected) }} style={[s.tile, selected && s.tileOn, style]}>
      {icon ? <IconBadge d={icon} size={36} tone={iconTone} /> : null}
      <View style={s.flex1}>
        <Text style={s.tileText}>{label}</Text>
        {hint ? <Text style={s.mutedSmall}>{hint}</Text> : null}
      </View>
    </Pressable>
  )
}

/** Full-screen sheet for forms (the website's dialogs). */
export function Sheet({ title, onClose, children }) {
  const s = useStyles()
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={s.sheet} edges={['top', 'bottom']}>
          <View style={s.sheetHead}>
            <Text style={s.h2} accessibilityRole="header">{title}</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} style={s.sheetClose}>
              <Icon d="M6 6l12 12M18 6 6 18" color={undefined} strokeWidth={2} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={s.sheetBody} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  )
}

/** A field that opens a list to choose from (the website's <select>). */
/** `compact`: a small pill (label used only for screen readers and the list title), e.g. Activity's range. */
export function SelectField({ label, optional, hint, value, options, onChange, compact }) {
  const s = useStyles()
  const [open, setOpen] = useState(false)
  const current = options.find((o) => o.value === value)
  return (
    <View>
      {label && !compact ? (
        <Text style={s.label}>
          {label}
          {optional ? <Text style={s.optional}> (optional)</Text> : null}
        </Text>
      ) : null}
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}: ${current?.label ?? ''}`} style={compact ? s.selectCompact : [s.input, s.select]}>
        <Text style={compact ? s.selectCompactText : s.selectText} numberOfLines={1}>{current?.label ?? ''}</Text>
        <Icon d="M6 9l6 6 6-6" size={compact ? 16 : 18} />
      </Pressable>
      {hint ? <Text style={s.hint}>{hint}</Text> : null}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close list">
          <View style={s.listCard}>
            <Text style={[s.h3, s.listTitle]}>{label}</Text>
            <ScrollView>
              {options.map((o) => (
                <Pressable
                  key={String(o.value)}
                  onPress={() => {
                    onChange(o.value)
                    setOpen(false)
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: o.value === value }}
                  style={[s.listItem, o.value === value && s.listItemOn]}
                >
                  <Text style={s.listItemText}>{o.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  )
}

/** Inline "Are you sure?" with a red confirm button, like the website's delete confirmations. */
export function ConfirmRow({ message, confirmLabel = 'Yes, delete', busy, onConfirm, onCancel }) {
  const s = useStyles()
  return (
    <View style={s.gap12}>
      <Text style={s.body}>{message}</Text>
      <View style={s.wrap}>
        <Button small variant="dangerFill" title={busy ? 'Deleting…' : confirmLabel} disabled={busy} onPress={onConfirm} />
        <Button small variant="quiet" title="Cancel" onPress={onCancel} />
      </View>
    </View>
  )
}

export function Divider() {
  const s = useStyles()
  return <View style={s.divider} />
}

export const useStyles = makeStyles((c) => ({
  flex1: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gap12: { gap: 12 },
  dim: { opacity: 0.7 },
  addIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.brand700 },
  brandText: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5, color: c.accent },
  screen: { flex: 1, backgroundColor: c.paper },
  screenContent: { padding: 20, gap: 24, paddingBottom: 32 },
  h1: { fontSize: 26, fontWeight: '700', color: c.ink },
  h2: { fontSize: 21, fontWeight: '700', color: c.ink },
  h3: { fontSize: 18, fontWeight: '700', color: c.ink },
  body: { fontSize: 17, color: c.ink, lineHeight: 24 },
  muted: { fontSize: 17, color: c.muted, lineHeight: 24 },
  mutedSmall: { fontSize: 14, color: c.muted, lineHeight: 20 },
  inkText: { color: c.ink },
  mutedText: { color: c.muted },
  onFill: { color: '#fff' },
  dangerText: { color: c.danger },
  successText: { color: c.success },
  card: { backgroundColor: c.surface, borderRadius: 16, borderWidth: 1, borderColor: c.border, padding: 20 },
  cardDanger: { borderColor: c.danger },
  cardGold: { borderColor: c.gold400 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  sectionDescription: { marginTop: 4 },
  sectionBody: { marginTop: 16, gap: 16 },
  alert: { borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12 },
  alertError: { backgroundColor: c.dangerBg },
  alertSuccess: { backgroundColor: c.successBg },
  alertText: { fontSize: 16, fontWeight: '500', lineHeight: 22 },
  alertAction: { fontWeight: '700', textDecorationLine: 'underline' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 10, height: 52, paddingHorizontal: 20 },
  btnFull: { alignSelf: 'stretch' },
  btnSmall: { height: 44, paddingHorizontal: 16, alignSelf: 'flex-start' },
  btnPrimary: { backgroundColor: c.brand700 },
  btnOutline: { borderWidth: 1, borderColor: c.borderStrong, backgroundColor: c.surface },
  btnPlain: { backgroundColor: 'transparent' },
  btnDanger: { borderWidth: 1, borderColor: c.danger, backgroundColor: 'transparent' },
  btnDangerFill: { backgroundColor: c.danger },
  btnText: { fontSize: 18, fontWeight: '600' },
  btnTextSmall: { fontSize: 16, fontWeight: '600' },
  btnTextOnFill: { color: '#fff' },
  btnTextAccent: { color: c.accent },
  btnTextDanger: { color: c.danger },
  btnTextMuted: { color: c.muted },
  label: { fontSize: 17, fontWeight: '600', color: c.ink, marginBottom: 8 },
  optional: { fontWeight: '400', color: c.muted },
  input: { height: 52, borderWidth: 1, borderColor: c.inputBorder, borderRadius: 10, backgroundColor: c.surface, paddingHorizontal: 16, fontSize: 18, color: c.ink },
  inputLarge: { fontSize: 24, fontWeight: '700' },
  inputError: { borderColor: c.danger },
  inputReadOnly: { backgroundColor: c.paper, color: c.muted },
  inputWithButton: { paddingRight: 76 },
  inputButton: { position: 'absolute', right: 6, top: 6, bottom: 6, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 8 },
  inputButtonText: { fontSize: 15, fontWeight: '600', color: c.accent },
  hint: { marginTop: 8, fontSize: 14, color: c.muted, lineHeight: 20 },
  error: { marginTop: 8, fontSize: 14, fontWeight: '500', color: c.danger },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { flex: 1, fontSize: 17, color: c.ink },
  selectCompact: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, borderWidth: 1, borderColor: c.borderStrong, borderRadius: 10, backgroundColor: c.surface, paddingLeft: 12, paddingRight: 10 },
  selectCompactText: { fontSize: 15, fontWeight: '600', color: c.ink },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  chipLg: { paddingHorizontal: 16, paddingVertical: 10 },
  chipOn: { backgroundColor: c.brand700, borderColor: c.brand700 },
  chipOff: { backgroundColor: c.surface, borderColor: c.borderStrong },
  chipText: { fontSize: 15, fontWeight: '600', color: c.ink },
  chipTextLg: { fontSize: 17, fontWeight: '600', color: c.ink },
  segment: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 12, backgroundColor: c.paper },
  segmentItem: { flex: 1, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  segmentTall: { height: 44 },
  segmentOn: { backgroundColor: c.surface, elevation: 1 },
  segmentText: { fontSize: 15, fontWeight: '600' },
  segmentTextTall: { fontSize: 17, fontWeight: '600' },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: c.borderStrong, borderRadius: 12, padding: 8, backgroundColor: c.surface },
  tileOn: { borderColor: c.brand600, backgroundColor: c.brand50 },
  tileText: { fontSize: 15, fontWeight: '600', color: c.ink },
  sheet: { flex: 1, backgroundColor: c.surface },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: c.border },
  sheetClose: { padding: 6, borderRadius: 8 },
  sheetBody: { padding: 20, gap: 24, paddingBottom: 48 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 },
  listCard: { maxHeight: '75%', backgroundColor: c.surface, borderRadius: 16, paddingVertical: 8 },
  listTitle: { paddingHorizontal: 20, paddingVertical: 12 },
  listItem: { paddingHorizontal: 20, paddingVertical: 14 },
  listItemOn: { backgroundColor: c.brand50 },
  listItemText: { fontSize: 17, color: c.ink },
  divider: { height: 1, backgroundColor: c.border },
}))
