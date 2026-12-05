import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { ActivityIndicator, StatusBar, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from './src/auth/AuthContext'
import { TabBar } from './src/components/layout'
import ActivityScreen from './src/screens/ActivityScreen'
import GoalsScreen from './src/screens/GoalsScreen'
import HomeScreen from './src/screens/HomeScreen'
import LoginScreen from './src/screens/LoginScreen'
import OnboardingScreen from './src/screens/OnboardingScreen'
import ProfileScreen, { ProfileSectionScreen } from './src/screens/ProfileScreen'
import SignupScreen from './src/screens/SignupScreen'
import { ThemeProvider, useTheme } from './src/theme'
import { TransactionEditorProvider } from './src/transactions/TransactionEditor'

const Stack = createNativeStackNavigator()
const Tab = createBottomTabNavigator()
const ProfileStack = createNativeStackNavigator()
const renderTabBar = (props) => <TabBar {...props} />

/** Profile list → one setting per screen (Android back returns to the list). */
function ProfileTab() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStack.Screen name="ProfileHome" component={ProfileScreen} />
      <ProfileStack.Screen name="ProfileSection" component={ProfileSectionScreen} />
    </ProfileStack.Navigator>
  )
}

/** Home, Activity, (+), Goals, Profile — the website's phone tab bar. */
function MainTabs() {
  return (
    <Tab.Navigator tabBar={renderTabBar} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Activity" component={ActivityScreen} />
      <Tab.Screen name="Goals" component={GoalsScreen} />
      <Tab.Screen name="Profile" component={ProfileTab} />
    </Tab.Navigator>
  )
}

/** Screens follow the session: logged out → log in / sign up; no age group yet → sign-up questions; else the app. */
function Routes() {
  const { status, user } = useAuth()
  const { c } = useTheme()
  if (status === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.paper }}>
        <ActivityIndicator color={c.brand600} size="large" accessibilityLabel="Loading Paiso" />
      </View>
    )
  }
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper } }}>
      {status !== 'signedIn' ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
        </>
      ) : !user.ageGroup ? (
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      ) : (
        <Stack.Screen name="Main" component={MainTabs} />
      )}
    </Stack.Navigator>
  )
}

function ThemedApp() {
  const { c, resolved } = useTheme()
  const base = resolved === 'dark' ? DarkTheme : DefaultTheme
  const navTheme = { ...base, colors: { ...base.colors, background: c.paper, card: c.surface, text: c.ink, border: c.border, primary: c.accent } }
  return (
    <>
      <StatusBar barStyle={resolved === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={c.surface} />
      <AuthProvider>
        <NavigationContainer theme={navTheme}>
          <TransactionEditorProvider>
            <Routes />
          </TransactionEditorProvider>
        </NavigationContainer>
      </AuthProvider>
    </>
  )
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ThemedApp />
      </ThemeProvider>
    </SafeAreaProvider>
  )
}
