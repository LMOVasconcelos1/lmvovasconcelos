import { create } from 'zustand'
import { supabase, hasSupabaseConfig } from '../lib/supabaseClient'
import { usernameToEmail, normalizeName } from '../lib/authHelpers'

export const useAuthStore = create((set, get) => ({
  session: null,
  user: null,
  loading: true,
  activeProfile: (typeof window !== 'undefined' && window.localStorage.getItem('activeProfile')) || 'Miguel',
  init: async () => {
    if (!hasSupabaseConfig || !supabase) {
      set({ session: null, user: null, loading: false })
      return
    }
    const { data: { session } } = await supabase.auth.getSession()
    set({ session, user: session?.user ?? null, loading: false })
    supabase.auth.onAuthStateChange((_event, session) => {
      set({ session, user: session?.user ?? null })
    })
  },
  setActiveProfile: (name) => {
    const normalized = normalizeName(name)
    try {
      window.localStorage.setItem('activeProfile', normalized)
    } catch {}
    set({ activeProfile: normalized })
  },
  signIn: async ({ username, password }) => {
    if (!hasSupabaseConfig || !supabase) throw new Error('Configure SUPABASE_URL e SUPABASE_ANON_KEY no .env')
    const email = usernameToEmail(username)
    if (!email) throw new Error('Informe um usuário válido')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  },
  signUp: async ({ username, password, name }) => {
    if (!hasSupabaseConfig || !supabase) throw new Error('Configure SUPABASE_URL e SUPABASE_ANON_KEY no .env')
    const email = usernameToEmail(username)
    if (!email) throw new Error('Informe um usuário válido')
    const { error, data } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username, name: normalizeName(name) } }
    })
    if (error) throw error
    // Criar/atualizar perfil público
    if (data?.user) {
      await supabase.from('profiles').upsert({
        user_id: data.user.id,
        username,
        name: normalizeName(name)
      }, { onConflict: 'user_id' })
    }
  },
  signOut: async () => {
    if (!hasSupabaseConfig || !supabase) return
    await supabase.auth.signOut()
  },
}))