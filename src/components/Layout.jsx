import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Button } from './ui/button'

export default function Layout({ children }) {
  const [financeOpen, setFinanceOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  return (
    <div className="min-h-screen">
      {/* Top navigation bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur shadow-sm">
        {/* Accent bar to add visual interest */}
        <div className="h-[3px] w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-500" />
        {/* Mobile header row */}
        <div className="px-4 py-3 md:hidden flex items-center justify-between">
          <span className="text-base font-semibold tracking-wide">Meu Painel</span>
          <Button
            variant="secondary"
            onClick={() => setNavOpen((o) => !o)}
          >
            {navOpen ? 'Fechar' : 'Menu'}
          </Button>
        </div>
        {/* Desktop centered header */}
        <div className="hidden md:block px-4 py-3">
          <div className="mx-auto max-w-6xl flex flex-col items-center">
            <span className="text-base font-semibold tracking-wide">Meu Painel</span>
            <nav className="mt-2 flex items-center justify-center gap-2">
              <NavLink to="/dashboard" className={({ isActive }) => `${isActive ? 'ring-2 ring-blue-300' : ''}`}>
                <Button variant="secondary">Dashboard</Button>
              </NavLink>
              <div className="relative">
                <Button
                  variant="secondary"
                  onClick={() => setFinanceOpen((o) => !o)}
                  className={financeOpen ? 'bg-indigo-100' : ''}
                >
                  Financeiro {financeOpen ? '▾' : '▸'}
                </Button>
                {financeOpen && (
                   <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-56 rounded-md border bg-white shadow-lg p-2 z-30">
                     <NavLink to="/financas" className={({ isActive }) => `block rounded-md px-1 py-1 ${isActive ? 'bg-blue-100 text-blue-700' : ''}`}><Button variant="ghost" className="w-full justify-start">Finanças</Button></NavLink>
                     <NavLink to="/categorias" className={({ isActive }) => `block rounded-md px-1 py-1 ${isActive ? 'bg-blue-100 text-blue-700' : ''}`}><Button variant="ghost" className="w-full justify-start">Categorias</Button></NavLink>
                     <NavLink to="/financas/importar-nubank" className={({ isActive }) => `block rounded-md px-1 py-1 ${isActive ? 'bg-blue-100 text-blue-700' : ''}`}><Button variant="ghost" className="w-full justify-start">Importar nubank</Button></NavLink>
                   </div>
                )}
              </div>
              <NavLink to="/tarefas" className={({ isActive }) => `${isActive ? 'ring-2 ring-blue-300' : ''}`}><Button variant="secondary">Tarefas</Button></NavLink>
              <NavLink to="/calendario" className={({ isActive }) => `${isActive ? 'ring-2 ring-blue-300' : ''}`}><Button variant="secondary">Calendário</Button></NavLink>
              <NavLink to="/carro" className={({ isActive }) => `${isActive ? 'ring-2 ring-blue-300' : ''}`}><Button variant="secondary">Carro (em breve)</Button></NavLink>
              <a href="https://backloggd.com/" target="_blank" rel="noopener noreferrer"><Button variant="secondary">Backloggd</Button></a>
              <a href="https://drive.google.com/drive/" target="_blank" rel="noopener noreferrer"><Button variant="secondary">Google Drive</Button></a>
            </nav>
          </div>
        </div>
        {/* Mobile nav */}
        {navOpen && (
          <div className="md:hidden border-t border-gray-200 px-4 py-3 space-y-2">
            <NavLink to="/dashboard" className={({ isActive }) => `block rounded-md px-1 py-1 ${isActive ? 'ring-2 ring-blue-300' : ''}`}><Button variant="secondary" className="w-full justify-start">Dashboard</Button></NavLink>
            <button
              type="button"
              onClick={() => setFinanceOpen((o) => !o)}
              className={`w-full text-left rounded-md px-1 py-1 ${financeOpen ? 'bg-indigo-100' : ''}`}
            >
              <Button variant="secondary" className="w-full justify-start">Financeiro {financeOpen ? '▾' : '▸'}</Button>
            </button>
            {financeOpen && (
              <div className="pl-2 space-y-1">
                <NavLink to="/financas" className={({ isActive }) => `block rounded-md px-1 py-1 ${isActive ? 'bg-blue-100 text-blue-700' : ''}`}><Button variant="ghost" className="w-full justify-start">Finanças</Button></NavLink>
                <NavLink to="/categorias" className={({ isActive }) => `block rounded-md px-1 py-1 ${isActive ? 'bg-blue-100 text-blue-700' : ''}`}><Button variant="ghost" className="w-full justify-start">Categorias</Button></NavLink>
                <NavLink to="/financas/importar-nubank" className={({ isActive }) => `block rounded-md px-1 py-1 ${isActive ? 'bg-blue-100 text-blue-700' : ''}`}><Button variant="ghost" className="w-full justify-start">Importar nubank</Button></NavLink>
              </div>
            )}
            <NavLink to="/tarefas" className={({ isActive }) => `block rounded-md px-1 py-1 ${isActive ? 'ring-2 ring-blue-300' : ''}`}><Button variant="secondary" className="w-full justify-start">Tarefas</Button></NavLink>
            <NavLink to="/calendario" className={({ isActive }) => `block rounded-md px-1 py-1 ${isActive ? 'ring-2 ring-blue-300' : ''}`}><Button variant="secondary" className="w-full justify-start">Calendário</Button></NavLink>
            <NavLink to="/carro" className={({ isActive }) => `block rounded-md px-1 py-1 ${isActive ? 'ring-2 ring-blue-300' : ''}`}><Button variant="secondary" className="w-full justify-start">Carro (em breve)</Button></NavLink>
            <a href="https://backloggd.com/" target="_blank" rel="noopener noreferrer" className="block rounded-md px-1 py-1"><Button variant="secondary" className="w-full justify-start">Backloggd</Button></a>
            <a href="https://drive.google.com/drive/" target="_blank" rel="noopener noreferrer" className="block rounded-md px-1 py-1"><Button variant="secondary" className="w-full justify-start">Google Drive</Button></a>
          </div>
        )}
      </header>
      <main className="p-6 max-w-7xl mx-auto">
        {children}
      </main>
    </div>
  )
}