export function cn(...classes) {
  return classes
    .flatMap((c) => {
      if (!c) return []
      if (typeof c === 'string') return c.split(' ')
      if (Array.isArray(c)) return c
      if (typeof c === 'object') {
        return Object.entries(c)
          .filter(([, v]) => !!v)
          .map(([k]) => k)
      }
      return []
    })
    .filter(Boolean)
    .join(' ')
}