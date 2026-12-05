// 10.0.2.2 is the Android emulator's address for the computer running it (where Docker serves the API).
// shortcut: release builds need the real HTTPS API URL here before publishing.
export const API_BASE = __DEV__ ? 'http://10.0.2.2:8080' : 'https://api.paiso.example'
export const WEB_BASE = __DEV__ ? 'http://10.0.2.2:5173' : 'https://paiso.example'

