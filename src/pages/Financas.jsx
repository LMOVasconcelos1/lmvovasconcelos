import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDateBRFromISO, dateFromISOLocal } from '../lib/date'
import { supabase } from '../lib/supabaseClient'
import { useAuthStore } from '../store/auth'

function FinanceDashboard({ total, count, previstoMes }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="card">
        <h3 className="text-sm font-medium">Saldo total</h3>
        <p className="mt-2 text-2xl font-semibold">R$ {total.toFixed(2)}</p>
      </div>
      <div className="card">
        <h3 className="text-sm font-medium">Lançamentos</h3>
        <p className="mt-2 text-2xl font-semibold">{count}</p>
      </div>
      <div className="card">
        <h3 className="text-sm font-medium">Saldo previsto (mês)</h3>
        <p className="mt-2 text-2xl font-semibold">{previstoMes.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
      </div>
    </div>
  )
}

export default function Financas() {
  const { user, init } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [formReceita, setFormReceita] = useState({ descricao: '', valor: '', categoria: '', data: '', status: 'aberto', parcelas: 1, forma_pagamento: 'dinheiro' })
  const [formDespesa, setFormDespesa] = useState({ descricao: '', valor: '', categoria: '', data: '', status: 'aberto' })
  const [editId, setEditId] = useState(null)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState(null)
  const [payLoadingId, setPayLoadingId] = useState(null)

  useEffect(() => { init() }, [init])

  useEffect(() => {
    if (!user) return
    loadData()
  }, [user])

  async function loadData() {
    setLoading(true)
    const { data, error } = await supabase
      .from('transacoes')
      .select('*')
      .eq('user_id', user.id)
      .order('data', { ascending: false })
    if (!error) setItems(data ?? [])
    setLoading(false)
  }

  async function addReceita(e) {
    e.preventDefault()
    if (!user) return
    const payload = { ...formReceita, tipo: 'receita', valor: Number(formReceita.valor), user_id: user.id }
    const res = await supabase.from('transacoes').insert(payload)
    if (!res.error) {
      setFormReceita({ descricao: '', valor: '', categoria: '', data: '', status: 'aberto', parcelas: 1, forma_pagamento: 'dinheiro' })
      await loadData()
    } else {
      alert(res.error.message)
    }
  }

  async function addDespesa(e) {
    e.preventDefault()
    if (!user) return
    const payload = { ...formDespesa, tipo: 'despesa', valor: Number(formDespesa.valor), user_id: user.id }
    const res = await supabase.from('transacoes').insert(payload)
    if (!res.error) {
      setFormDespesa({ descricao: '', valor: '', categoria: '', data: '', status: 'aberto' })
      await loadData()
    } else {
      alert(res.error.message)
    }
  }

  async function edit(item) {
    setEditId(item.id)
    if (item.tipo === 'receita') {
      setFormReceita({ descricao: item.descricao, valor: item.valor, categoria: item.categoria, data: item.data?.slice(0,10) ?? '', status: item.status, parcelas: item.parcelas ?? 1, forma_pagamento: item.forma_pagamento ?? 'dinheiro' })
    } else {
      setFormDespesa({ descricao: item.descricao, valor: item.valor, categoria: item.categoria, data: item.data?.slice(0,10) ?? '', status: item.status })
    }
  }

  async function remove(id) {
    const { error } = await supabase.from('transacoes').delete().eq('id', id)
    if (!error) loadData()
  }

  const total = items.reduce((acc, i) => {
    if (i.status !== 'pago') return acc
    const val = Number(i.valor || 0)
    return acc + (i.tipo === 'receita' ? val : -val)
  }, 0)

  // Helpers de recorrência mensal
  const now = new Date()
  const month = now.getMonth()
  const year = now.getFullYear()
  function daysInMonth(y, mIndex) {
    return new Date(y, mIndex + 1, 0).getDate()
  }
  function isoInMonth(y, mIndex, day) {
    const d = Math.min(day, daysInMonth(y, mIndex))
    const mm = String(mIndex + 1).padStart(2, '0')
    const dd = String(d).padStart(2, '0')
    return `${y}-${mm}-${dd}`
  }
  function monthDiff(start, y, mIndex) {
    return (y - start.getFullYear()) * 12 + (mIndex - start.getMonth())
  }
  function buildMonthEntries(srcItems, mIndex, y) {
    const out = []
    for (const i of srcItems) {
      const start = dateFromISOLocal(i.data)
      if (!start) continue
      const sm = start.getMonth()
      const sy = start.getFullYear()
      const diff = monthDiff(start, y, mIndex)
      const targetISO = isoInMonth(y, mIndex, start.getDate())
      const inThisMonth = sm === mIndex && sy === y

      // Fixas: repetem todo mês a partir da data inicial
      if (i.fixa) {
        if (diff < 0) continue // antes do início
        if (inThisMonth) {
          out.push({ ...i, synthetic: false, recorrente: 'fixa', parcelaAtual: null })
        } else {
          out.push({
            ...i,
            id: `${i.id}-fixa-${y}-${mIndex + 1}`,
            data: targetISO,
            status: i.status || 'aberto',
            synthetic: true,
            recorrente: 'fixa',
            parcelaAtual: null,
          })
        }
        continue
      }

      // Parceladas: repetem conforme o número de parcelas, mês a mês
      const totalParc = Number(i.parcelas || 1)
      if (totalParc > 1) {
        if (diff < 0 || diff >= totalParc) continue
        const parcelaAtual = diff + 1
        if (inThisMonth) {
          out.push({ ...i, synthetic: false, recorrente: 'parcelada', parcelaAtual })
        } else {
          out.push({
            ...i,
            id: `${i.id}-parc-${parcelaAtual}-${y}-${mIndex + 1}`,
            data: targetISO,
            status: i.status || 'aberto',
            synthetic: true,
            recorrente: 'parcelada',
            parcelaAtual,
          })
        }
        continue
      }

      // Demais: só aparecem se estão no mês corrente
      if (inThisMonth) out.push({ ...i, synthetic: false, recorrente: null, parcelaAtual: null })
    }
    // Ordenação por data desc
    out.sort((a, b) => String(b.data).localeCompare(String(a.data)))
    return out
  }

  const monthEntries = buildMonthEntries(items, month, year)
  const previstoMes = monthEntries.reduce((acc, i) => {
    const val = Number(i.valor) || 0
    return acc + (i.tipo === 'receita' ? val : -val)
  }, 0)

  async function payOccurrence(item) {
    try {
      if (!user) throw new Error('Faça login para continuar.')
      setPayLoadingId(item.id)
      const payload = {
        descricao: item.descricao,
        categoria: item.categoria,
        forma_pagamento: item.forma_pagamento ?? 'dinheiro',
        valor: Number(item.valor) || 0,
        tipo: item.tipo,
        status: 'pago',
        data: item.data,
        user_id: user.id,
        fixa: !!item.fixa,
        parcelas: item.parcelas ?? 1,
      }
      const { error } = await supabase.from('transacoes').insert(payload)
      if (error) throw new Error(error.message)
      await loadData()
    } catch (err) {
      alert(String(err.message || err))
    } finally {
      setPayLoadingId(null)
    }
  }

  function openDeleteModal() {
    setDeletePassword('')
    setDeleteError(null)
    setDeleteModalOpen(true)
  }

  function closeDeleteModal() {
    setDeleteModalOpen(false)
    setDeletePassword('')
    setDeleteError(null)
  }

  async function confirmDeleteAll(e) {
    e?.preventDefault()
    setDeleteLoading(true)
    setDeleteError(null)
    try {
      if (!user) throw new Error('Faça login para continuar.')
      const email = user.email || user.user_metadata?.email
      if (!email) throw new Error('Conta sem email. Não é possível verificar senha.')
      const res = await supabase.auth.signInWithPassword({ email, password: deletePassword })
      if (res.error) throw new Error(res.error.message || 'Senha inválida.')

      const { error } = await supabase
        .from('transacoes')
        .delete()
        .eq('user_id', user.id)
      if (error) throw new Error(error.message)

      closeDeleteModal()
      await loadData()
      alert('Todos os lançamentos foram excluídos com sucesso.')
    } catch (err) {
      setDeleteError(String(err.message || err))
    } finally {
      setDeleteLoading(false)
    }
  }

  if (!user) return <p className="mt-24">Faça login para acessar Finanças.</p>

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Finanças</h2>
      <FinanceDashboard total={total || 0} count={monthEntries.length} previstoMes={previstoMes} />

      <div className="flex gap-2">
        <a className="btn btn-primary" href="/financas/receita-nova">Cadastrar Receita</a>
        <a className="btn btn-secondary" href="/financas/despesa-nova">Cadastrar Despesa</a>
        <button type="button" onClick={openDeleteModal} className="btn bg-red-600 text-white hover:bg-red-700">Excluir todas as finanças</button>
      </div>

      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-md bg-white p-4 shadow">
            <h3 className="text-lg font-semibold">Confirmar exclusão total</h3>
            <p className="mt-2 text-sm text-gray-700">Digite sua senha para excluir todos os seus lançamentos financeiros. Esta ação é irreversível.</p>
            <form onSubmit={confirmDeleteAll} className="mt-3 space-y-3">
              <div>
                <label className="block text-sm">Senha</label>
                <input type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} className="mt-1 w-full rounded-md border border-gray-300 p-2" required />
              </div>
              {deleteError && <p className="text-sm text-red-600">{deleteError}</p>}
              <div className="flex gap-2">
                <button type="submit" disabled={deleteLoading} className="btn btn-primary">{deleteLoading ? 'Excluindo...' : 'Confirmar exclusão'}</button>
                <button type="button" onClick={closeDeleteModal} className="btn btn-secondary">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="card">
        <h3 className="mb-2 text-lg font-semibold">Lançamentos</h3>
        {loading ? <p>Carregando...</p> : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm whitespace-nowrap">
              <thead className="bg-gray-50 sticky top-0">
                <tr className="text-left">
                  <th className="p-2">Data</th>
                  <th className="p-2">Tipo</th>
                  <th className="p-2">Descrição</th>
                  <th className="p-2">Categoria</th>
                  <th className="p-2">Valor</th>
                  <th className="p-2">Forma</th>
                  <th className="p-2">Parcelas</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Fixa</th>
                  <th className="p-2">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {monthEntries.map((i) => {
                  const isDespesa = i.tipo === 'despesa'
                  const valorFmt = (Number(i.valor) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                  return (
                    <tr key={i.id} className="hover:bg-gray-50">
                      <td className="p-2 text-gray-700">{i.data ? formatDateBRFromISO(i.data) : '-'}</td>
                      <td className="p-2">
                        <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${isDespesa ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{i.tipo}</span>
                      </td>
                      <td className="p-2">
                        <div className="max-w-[20rem] truncate" title={i.descricao}>{i.descricao}</div>
                        {i.recorrente && (
                          <span className="ml-2 inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                            {i.recorrente === 'fixa' ? 'Fixa (mês)' : `Parcela ${i.parcelaAtual}/${i.parcelas}`}
                          </span>
                        )}
                      </td>
                      <td className="p-2">
                        <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700">{i.categoria || '—'}</span>
                      </td>
                      <td className={`p-2 font-semibold ${isDespesa ? 'text-red-700' : 'text-green-700'}`}>{valorFmt}</td>
                      <td className="p-2 text-gray-700">{i.forma_pagamento ?? '-'}</td>
                      <td className="p-2 text-gray-700">{i.recorrente === 'parcelada' ? `${i.parcelaAtual}/${i.parcelas}` : (i.parcelas ?? '—')}</td>
                      <td className="p-2">
                        <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs ${i.status==='pago' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>{i.status}</span>
                      </td>
                      <td className="p-2">{i.fixa ? 'Sim' : 'Não'}</td>
                      <td className="p-2">
                        {i.synthetic ? (
                          <div className="flex gap-2">
                            <button className="btn btn-primary" disabled={payLoadingId === i.id} onClick={() => payOccurrence(i)}>
                              {payLoadingId === i.id ? 'Pagando...' : 'Pagar este mês'}
                            </button>
                            <button className="btn btn-secondary opacity-60 cursor-not-allowed" disabled title="Ocorrência automática do mês">Editar</button>
                            <button className="btn btn-secondary opacity-60 cursor-not-allowed" disabled title="Ocorrência automática do mês">Excluir</button>
                          </div>
                        ) : (
                          <>
                            <Link className="btn btn-secondary mr-2" to={isDespesa ? `/financas/despesa-editar/${i.id}` : `/financas/receita-editar/${i.id}`}>Editar</Link>
                            <button className="btn btn-secondary" onClick={() => remove(i.id)}>Excluir</button>
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Gráficos de despesas por categoria */}
      {!loading && (
        <div className="card">
          <h3 className="mb-2 text-lg font-semibold">Despesas por categoria</h3>
          {(() => {
            const totals = items.filter((i) => i.tipo === 'despesa').reduce((acc, i) => {
              const key = i.categoria || 'Outros'
              const val = Number(i.valor) || 0
              acc[key] = (acc[key] || 0) + val
              return acc
            }, {})
            const entries = Object.entries(totals).sort((a, b) => b[1] - a[1])
            const max = Math.max(1, ...entries.map(([, v]) => v))
            return entries.length === 0 ? (
              <p className="text-sm text-gray-600">Sem despesas cadastradas.</p>
            ) : (
              <div className="space-y-3">
                {entries.map(([cat, val]) => (
                  <div key={cat} className="flex items-center gap-3">
                    <div className="w-32 text-sm text-gray-700 truncate" title={cat}>{cat}</div>
                    <div className="flex-1 h-3 rounded bg-gray-100">
                      <div className="h-3 rounded bg-red-300" style={{ width: `${(val / max) * 100}%` }}></div>
                    </div>
                    <div className="w-24 text-right text-sm font-medium text-gray-700">{val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                  </div>
                ))}
              </div>
            )
          })()}
        </div>
      )}
    </div>
  )
}