import { useState, useEffect } from 'react'
import { useAuthStore } from '../store/auth'

export default function Login() {
  const { signIn, signUp, session, init } = useAuthStore()
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => { init() }, [init])

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    try {
      if (mode === 'login') await signIn({ username, password })
      else await signUp({ username, password, name })
    } catch (err) {
      setError(err.message)
    }
  }

  if (session) {
    window.location.href = '/financas'
    return null
  }

  return (
    <div className="mx-auto mt-24 max-w-md">
      <div className="card">
        <h2 className="mb-4 text-xl font-semibold">{mode === 'login' ? 'Entrar' : 'Criar conta'}</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm">Usuário</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} className="mt-1 w-full rounded-md border border-gray-300 p-2" required />
          </div>
          {mode === 'signup' && (
            <div>
              <label className="block text-sm">Nome (opcional)</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
            </div>
          )}
          <div>
            <label className="block text-sm">Senha</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-md border border-gray-300 p-2" required />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button className="btn btn-primary" type="submit">{mode === 'login' ? 'Entrar' : 'Cadastrar'}</button>
            <button type="button" className="btn btn-secondary" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
              {mode === 'login' ? 'Criar conta' : 'Já tenho conta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}