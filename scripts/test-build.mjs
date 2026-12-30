import { build } from 'vite'

process.env.VITE_SUPABASE_URL = 'https://blindspot-test.supabase.co'
process.env.VITE_SUPABASE_ANON_KEY = 'blindspot-test-anon'
await build({ mode: 'production', envDir: false })
