const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()
const hasPlaceholder = /your[-_ ]|placeholder|example/i.test(supabaseUrl + ' ' + supabaseAnonKey)
let validUrl = false
try {
  const parsed = new URL(supabaseUrl)
  validUrl = (parsed.protocol === 'https:' || (import.meta.env.DEV && parsed.hostname === 'localhost')) && !hasPlaceholder
} catch {
  validUrl = false
}

export { supabaseUrl, supabaseAnonKey }
export const isSupabaseConfigured = validUrl && supabaseAnonKey.length > 20
export const supabaseSetupMessage = isSupabaseConfigured
  ? ''
  : 'Supabase is not connected yet. Add the project URL and anon key to .env.local, then run the database migration and create the first owner account.'
