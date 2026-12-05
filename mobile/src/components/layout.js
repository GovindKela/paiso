import { useState } from 'react'
import { Image, Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { getAccessToken } from '../api/client'
import { API_BASE } from '../config'
import { makeStyles, useTheme } from '../theme'
import { useTransactionEditor } from '../transactions/TransactionEditor'
import { initials } from '../utils/format'
import { BrandLogo, Icon } from './ui'

/** Top bar on every signed-in screen (Log out lives at the bottom of Profile). */
export function AppHeader() {
  const s = useStyles()
  const insets = useSafeAreaInsets()
  return (
    <View style={[s.header, { paddingTop: insets.top + 10 }]}>
      <BrandLogo size={36} />
    </View>
  )
}

const ICON_PATHS = {
  Home: 'M4 11 12 4l8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1v-9z',
  Activity: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  add: 'M12 5v14M5 12h14',
  Goals: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
  Profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
}

/** Bottom tabs: Home, Activity, a round "+" (add transaction), Goals, Profile — the website's phone nav. */
export function TabBar({ state, navigation }) {
  const s = useStyles()
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const { openAdd } = useTransactionEditor()

  const tab = (route, index) => {
    const focused = state.index === index
    const color = focused ? c.accent : c.muted
    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        onPress={() => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name)
        }}
        style={s.tab}
      >
        <Icon d={ICON_PATHS[route.name]} color={color} />
        <Text style={[s.tabLabel, { color }]}>{route.name}</Text>
      </Pressable>
    )
  }

  return (
    <View style={[s.bar, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
      {state.routes.slice(0, 2).map((r, i) => tab(r, i))}
      <View style={s.tab}>
        <Pressable onPress={() => openAdd()} accessibilityRole="button" accessibilityLabel="Add transaction" style={({ pressed }) => [s.add, pressed && s.addPressed]}>
          <Icon d={ICON_PATHS.add} color="#fff" />
        </Pressable>
      </View>
      {state.routes.slice(2).map((r, i) => tab(r, i + 2))}
    </View>
  )
}

/** Profile photo, or the user's initials when there is none (or it fails to load). */
export function Avatar({ name, photoVersion, size = 40, previewUri }) {
  const s = useStyles()
  const [failed, setFailed] = useState(null)
  const token = getAccessToken()
  const uri = previewUri ?? (photoVersion && failed !== photoVersion && token ? `${API_BASE}/api/v1/profile/photo?v=${encodeURIComponent(photoVersion)}` : null)
  const round = { width: size, height: size, borderRadius: size / 2 }
  if (uri) {
    return (
      <Image
        source={previewUri ? { uri } : { uri, headers: { Authorization: `Bearer ${token}`, 'X-Paiso-Client': 'android' } }}
        onError={() => setFailed(photoVersion)}
        style={round}
        accessibilityIgnoresInvertColors
      />
    )
  }
  return (
    <View style={[round, s.initials]} importantForAccessibility="no">
      <Text style={[s.initialsText, { fontSize: size * 0.36 }]}>{initials(name)}</Text>
    </View>
  )
}

const useStyles = makeStyles((c) => ({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 10, backgroundColor: c.surface, borderBottomWidth: 1, borderBottomColor: c.border },
  bar: { flexDirection: 'row', alignItems: 'stretch', backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.border },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8 },
  tabLabel: { fontSize: 12, fontWeight: '600' },
  add: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: c.brand700 },
  addPressed: { backgroundColor: c.brand800 },
  initials: { alignItems: 'center', justifyContent: 'center', backgroundColor: c.brand700 },
  initialsText: { color: '#fff', fontWeight: '700' },
}))
