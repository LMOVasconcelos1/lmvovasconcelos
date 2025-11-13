const fakeDomain = import.meta.env.VITE_FAKE_EMAIL_DOMAIN || 'example.com'

function sanitizeUsername(input) {
  const base = String(input || '').trim().toLowerCase()
  // manter letras, números, ponto, hífen e sublinhado
  return base.replace(/[^a-z0-9._-]/g, '-').replace(/-+/g, '-').replace(/^-|-$|^\.+|\.+$/g, '')
}

export function usernameToEmail(username) {
  const safe = sanitizeUsername(username)
  if (!safe) return ''
  return `${safe}@${fakeDomain}`
}

export function normalizeName(name) {
  const s = String(name || '').trim()
  return s || null
}