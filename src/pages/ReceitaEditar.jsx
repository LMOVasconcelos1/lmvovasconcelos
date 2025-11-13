import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuthStore } from '../store/auth'
import { normalizeBRInput, parseBRToISO, formatDateBRFromISO } from '../lib/date'

export default function ReceitaEditar() {
  const { user } = useAuthStore()
  const nav = useNavigate()
  const { id } = useParams()
  const [form, setForm] = useState({ descricao: '', valor: '', categoria: '', data: '', status: 'aberto', parcelas: 1, forma_pagamento: 'dinheiro', fixa: false })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [cats, setCats] = useState([])
  const [catsLoading, setCatsLoading] = useState(false)
  const [catError, setCatError] = useState(null)
  const [catTableMissing, setCatTableMissing] = useState(false)

  useEffect(() => {
    async function load() {
      if (!user) return
      setLoading(true)
      const { data, error } = await supabase.from('transacoes').select('*').eq('id', id).maybeSingle()
      if (error) setError(error.message)
      else if (!data) setError('Lançamento não encontrado')
      else if (data.tipo !== 'receita') setError('O lançamento não é uma receita')
      else {
        setForm({
          descricao: data.descricao || '',
          valor: data.valor ?? '',
          categoria: data.categoria || '',
          data: data.data ? formatDateBRFromISO(data.data) : '',
          status: data.status || 'aberto',
          parcelas: data.parcelas ?? 1,
          forma_pagamento: data.forma_pagamento || 'dinheiro',
          fixa: !!data.fixa,
        })
      }
      setLoading(false)
    }
    load()
  }, [user, id])

  useEffect(() => {
    async function loadCats() {
      if (!user) return
      setCatsLoading(true)
      setCatError(null)
      setCatTableMissing(false)
      const { data, error } = await supabase
        .from('categorias')
        .select('nome')
        .eq('user_id', user.id)
        .eq('tipo', 'receita')
        .order('nome', { ascending: true })
      if (error) {
        // Detecta tabela ausente (Postgres code 42P01) quando disponível
        if (error.code === '42P01') setCatTableMissing(true)
        setCatError(error.message)
      } else {
        setCats((data ?? []).map((c) => c.nome))
      }
      setCatsLoading(false)
    }
    loadCats()
  }, [user])

  async function onSubmit(e) {
    e.preventDefault()
    setError(null)
    if (!user) return setError('Faça login para editar.')
    const dataISO = parseBRToISO(form.data) || null
    const payload = { ...form, data: dataISO, valor: Number(form.valor), tipo: 'receita' }
    const { error } = await supabase.from('transacoes').update(payload).eq('id', id)
    if (error) setError(error.message)
    else nav('/financas')
  }

  if (!user) return <p className="mt-24">Faça login para editar.</p>
  if (loading) return <p className="mt-6">Carregando...</p>

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Editar Receita</h2>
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
              {catsLoading && <option>Carregando categorias...</option>}
              {!catsLoading && catTableMissing && <option value="">Tabela de categorias ausente</option>}
              {!catsLoading && !catTableMissing && cats.length === 0 && <option value="">Nenhuma categoria de receita encontrada</option>}
              {!catsLoading && !catTableMissing && cats.length > 0 && (
                <>
                  {cats.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                  {form.categoria && !cats.includes(form.categoria) && (
                    <option value={form.categoria}>{form.categoria}</option>
                  )}
                </>
              )}
            </select>
            {catError && <p className="mt-1 text-xs text-red-600">{catError}</p>}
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
              <input type="checkbox" checked={form.fixa} onChange={(e) => setForm({ ...form, fixa: e.target.checked, parcelas: e.target.checked ? 1 : form.parcelas })} /> Receita fixa
            </label>
          </div>
          {error && <p className="sm:col-span-6 text-sm text-red-600">{error}</p>}
          <div className="sm:col-span-6">
            <button className="btn btn-primary" type="submit">Salvar</button>
            <button type="button" className="btn btn-secondary ml-2" onClick={() => nav('/financas')}>Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  )
}