import { useEffect } from 'react'
import { Routes, Route, Navigate, Link } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Financas from './pages/Financas'
import ReceitaNova from './pages/ReceitaNova'
import DespesaNova from './pages/DespesaNova'
import ReceitaEditar from './pages/ReceitaEditar'
import DespesaEditar from './pages/DespesaEditar'
import Tarefas from './pages/Tarefas'
import Calendario from './pages/Calendario'
import Carro from './pages/Carro'
import Login from './pages/Login'
import Categorias from './pages/Categorias'
import ImportacaoNubank from './pages/ImportacaoNubank'
import { useAuthStore } from './store/auth'

export default function App() {
  const { session, signOut, init, loading } = useAuthStore()
  useEffect(() => { init() }, [init])

  if (loading) return <p className="p-6">Carregando...</p>

  return (
    <Layout>
      <div className="mb-4 flex items-center justify-between">
        <div className="text-sm text-gray-600">
          {session ? (
            <>
              {(() => {
                const um = session.user.user_metadata || {}
                const display = um.name || um.username || session.user.email
                return <span>Logado como <span className="font-medium">{display}</span></span>
              })()}
              <button className="btn btn-secondary ml-2" onClick={signOut}>Sair</button>
            </>
          ) : (
            <Link className="btn btn-secondary" to="/login">Entrar</Link>
          )}
        </div>
      </div>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/financas" element={<Financas />} />
        <Route path="/financas/receita-nova" element={<ReceitaNova />} />
        <Route path="/financas/despesa-nova" element={<DespesaNova />} />
        <Route path="/financas/receita-editar/:id" element={<ReceitaEditar />} />
        <Route path="/financas/despesa-editar/:id" element={<DespesaEditar />} />
        <Route path="/financas/importar-nubank" element={<ImportacaoNubank />} />
        <Route path="/categorias" element={<Categorias />} />
        <Route path="/tarefas" element={<Tarefas />} />
        <Route path="/calendario" element={<Calendario />} />
        <Route path="/carro" element={<Carro />} />
        <Route path="*" element={<p>Página não encontrada</p>} />
      </Routes>
    </Layout>
  )
}