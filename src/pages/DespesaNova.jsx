import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuthStore } from '../store/auth'
// categorias dinâmicas via Supabase
import { normalizeBRInput, parseBRToISO } from '../lib/date'

export default function DespesaNova() {
  const { user } = useAuthStore()
  const [form, setForm] = useState({ descricao: '', valor: '', categoria: '', data: '', status: 'aberto', parcelas: 1, forma_pagamento: 'dinheiro', fixa: false })
  const [error, setError] = useState(null)
  const [categorias, setCategorias] = useState([])
  const [catLoading, setCatLoading] = useState(true)
  const [catMissingTable, setCatMissingTable] = useState(false)
  const [catError, setCatError] = useState(null)

  async function loadCategorias() {
    if (!user) return
    setCatLoading(true)
    const { data, error } = await supabase
      .from('categorias')
      .select('nome')
      .eq('user_id', user.id)
      .eq('tipo', 'despesa')
      .order('nome', { ascending: true })
    if (error) {
      setCatError(error.message)
      if (error.code === 'PGRST205' || `${error.message}`.includes("Could not find the table 'public.categorias'")) {
        setCatMissingTable(true)
      }
      setCategorias([])
    } else {
      setCategorias((data || []).map((c) => c.nome))
    }
    setCatLoading(false)
  }

  // carregar categorias ao ter usuário
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { loadCategorias() }, [user])
  

  async function onSubmit(e) {
    e.preventDefault()
    setError(null)
    if (!user) return setError('Faça login para cadastrar.')
    if (!form.categoria) return setError('Selecione uma categoria cadastrada.')
    const dataISO = parseBRToISO(form.data) || null
    const payload = { descricao: form.descricao, valor: Number(form.valor), categoria: form.categoria, data: dataISO, status: form.status, parcelas: form.parcelas, forma_pagamento: form.forma_pagamento, fixa: form.fixa, tipo: 'despesa', user_id: user.id }
    const { error } = await supabase.from('transacoes').insert(payload)
    if (error) setError(error.message)
    else {
      // Limpar formulário e permanecer na mesma tela
      setForm({ descricao: '', valor: '', categoria: '', data: '', status: 'aberto', parcelas: 1, forma_pagamento: 'dinheiro', fixa: false })
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Nova Despesa</h2>
      <div className="card">
        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-6">
          <div className="sm:col-span-2">
            <label className="block text-sm">Descrição</label>
            <input value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
          </div>
          <div>
            <label className="block text-sm">Valor</label>
            <input type="number" step="0.01" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
          </div>
          <div>
            <label className="block text-sm">Categoria</label>
            <select required value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2">
              <option value="" disabled>{catLoading ? 'Carregando categorias...' : 'Selecione uma categoria'}</option>
              {categorias.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {!catLoading && categorias.length === 0 && (
              <p className="mt-1 text-xs text-amber-700">Nenhuma categoria de despesa encontrada. Cadastre em <a href="/categorias" className="underline">Categorias</a>.</p>
            )}
            {catMissingTable && (
              <p className="mt-1 text-xs text-red-700">Tabela de categorias ausente. Crie-a no Supabase para usar esta seleção.</p>
            )}
          </div>
          <div>
            <label className="block text-sm">Data</label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="DD/MM/YYYY"
              pattern="\d{2}/\d{2}/\d{4}"
              value={form.data}
              onChange={(e) => setForm({ ...form, data: normalizeBRInput(e.target.value) })}
              className="mt-1 w-full rounded-md border border-gray-300 p-2"
            />
          </div>
          <div>
            <label className="block text-sm">Forma de Pagamento</label>
            <select value={form.forma_pagamento} onChange={(e) => setForm({ ...form, forma_pagamento: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2">
              <option value="cartao">Cartão</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="pix">Pix</option>
              <option value="debito">Débito</option>
              <option value="credito">Crédito</option>
            </select>
          </div>
          <div>
            <label className="block text-sm">Parcelas</label>
            <input type="number" min="1" value={form.parcelas} disabled={form.fixa} onChange={(e) => setForm({ ...form, parcelas: Number(e.target.value) || 1 })} className="mt-1 w-full rounded-md border border-gray-300 p-2 disabled:bg-gray-100" />
          </div>
          <div>
            <label className="block text-sm">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2">
              <option value="aberto">Aberto</option>
              <option value="pago">Pago</option>
            </select>
          </div>
          <div className="sm:col-span-6">
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.fixa} onChange={(e) => setForm({ ...form, fixa: e.target.checked, parcelas: e.target.checked ? 1 : form.parcelas })} /> Despesa fixa
            </label>
          </div>
          
          {error && <p className="sm:col-span-6 text-sm text-red-600">{error}</p>}
          <div className="sm:col-span-6">
            <button className="btn btn-primary" type="submit">Cadastrar Despesa</button>
          </div>
        </form>
      </div>
    </div>
  )
}