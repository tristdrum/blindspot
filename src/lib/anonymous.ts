import { supabaseAnonKey, supabaseUrl } from './supabase-config'

type PublicPath = 'rest/v1/rpc/get_user_nickname' | 'functions/v1/review-feedback' | 'functions/v1/submit-feedback'

// The signed-in SDK attaches the session automatically. These three requests
// need only a project publishable key, even when the writer has an account.
export async function anonymousPost<T>(path: PublicPath, body: object) {
  const response = await fetch(`${supabaseUrl}/${path}`, {
    method: 'POST',
    headers: { apikey: supabaseAnonKey, 'Content-Type': 'application/json' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    cache: 'no-store',
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    return { data: null, error: { status: response.status } }
  }
  return { data: await response.json() as T, error: null }
}
