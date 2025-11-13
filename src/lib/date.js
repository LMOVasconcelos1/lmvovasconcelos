// Utilitários de data no padrão brasileiro DD/MM/YYYY
export function formatDateBRFromISO(iso) {
  if (!iso) return ''
  const s = String(iso)
  const parts = s.slice(0, 10).split('-')
  if (parts.length !== 3) return ''
  const [yyyy, mm, dd] = parts
  return `${dd}/${mm}/${yyyy}`
}

// Cria um Date local (sem deslocamento de fuso) a partir de 'YYYY-MM-DD'
export function dateFromISOLocal(iso) {
  if (!iso) return null
  const s = String(iso).slice(0, 10)
  const parts = s.split('-')
  if (parts.length !== 3) return null
  const [yyyy, mm, dd] = parts.map((p) => Number(p))
  if (!yyyy || !mm || !dd) return null
  return new Date(yyyy, mm - 1, dd)
}

export function parseBRToISO(br) {
  if (!br) return ''
  const m = String(br).match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (!m) return ''
  const dd = m[1]
  const mm = m[2]
  const yyyy = m[3]
  // Validação simples de data
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd))
  if (
    d.getFullYear() !== Number(yyyy) ||
    d.getMonth() !== Number(mm) - 1 ||
    d.getDate() !== Number(dd)
  ) return ''
  return `${yyyy}-${mm}-${dd}`
}

export function normalizeBRInput(value) {
  const digits = String(value).replace(/\D/g, '').slice(0, 8)
  const p1 = digits.slice(0, 2)
  const p2 = digits.slice(2, 4)
  const p3 = digits.slice(4, 8)
  return [p1, p2, p3].filter(Boolean).join('/')
}

export function isValidDateBR(br) {
  const m = String(br).match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (!m) return false
  const dd = Number(m[1])
  const mm = Number(m[2]) - 1
  const yyyy = Number(m[3])
  const d = new Date(yyyy, mm, dd)
  return d.getFullYear() === yyyy && d.getMonth() === mm && d.getDate() === dd
}