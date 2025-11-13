import { NavLink } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
import { useState } from 'react'

export default function Sidebar() {
  const linkBase = 'block rounded-md px-3 py-2 text-sm font-medium'
  const { activeProfile, setActiveProfile } = useAuthStore()
  const [financeOpen, setFinanceOpen] = useState(true)
  return (
    <aside className="fixed left-0 top-0 h-screen w-56 border-r border-gray-200 bg-white p-4 hidden sm:block">
      <h1 className="mb-4 text-lg font-semibold">Meu Painel</h1>
      <div className="mb-3">
        <label className="block text-xs text-gray-600">Perfil ativo</label>
        <div className="mt-1 flex gap-2">
          <button className={`btn btn-secondary btn-sm ${activeProfile==='Miguel'?'bg-blue-100 text-blue-700':''}`} onClick={() => setActiveProfile('Miguel')}>Miguel</button>
          <button className={`btn btn-secondary btn-sm ${activeProfile==='Julia'?'bg-blue-100 text-blue-700':''}`} onClick={() => setActiveProfile('Julia')}>Julia</button>
        </div>
      </div>
      <nav className="space-y-1">
        {/* Mantém Dashboard como estava */}
        <NavLink to="/dashboard" className={({ isActive }) => `${linkBase} ${isActive ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}>Dashboard</NavLink>

        {/* Seção Financeiro colapsável */}
        <button
          type="button"
          onClick={() => setFinanceOpen((open) => !open)}
          className={`w-full flex items-center justify-between rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-wide ${financeOpen ? 'bg-gray-50' : ''} text-gray-700 hover:bg-gray-100 mt-2`}
        >
          <span>Financeiro</span>
          <span className="text-gray-500">{financeOpen ? '▾' : '▸'}</span>
        </button>
        {financeOpen && (
          <div className="pl-2 space-y-1">
            <NavLink to="/financas" className={({ isActive }) => `${linkBase} ${isActive ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}>Finanças</NavLink>
            <NavLink to="/categorias" className={({ isActive }) => `${linkBase} ${isActive ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}>Categorias</NavLink>
            <NavLink to="/financas/importar-nubank" className={({ isActive }) => `${linkBase} ${isActive ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}>Importar nubank</NavLink>
          </div>
        )}

        {/* Mantém demais links como estavam */}
        <NavLink to="/tarefas" className={({ isActive }) => `${linkBase} ${isActive ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}>Tarefas</NavLink>
        <NavLink to="/calendario" className={({ isActive }) => `${linkBase} ${isActive ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}>Calendário</NavLink>
        <NavLink to="/carro" className={({ isActive }) => `${linkBase} ${isActive ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}>Carro (em breve)</NavLink>
        <div className="mt-3 pt-3 border-t border-gray-200" />
        <a href="https://backloggd.com/" target="_blank" rel="noopener noreferrer" className={`${linkBase} hover:bg-gray-100`}>Backloggd</a>
        <a href="https://drive.google.com/drive/" target="_blank" rel="noopener noreferrer" className={`${linkBase} hover:bg-gray-100`}>Google Drive</a>
      </nav>
    </aside>
  )
}