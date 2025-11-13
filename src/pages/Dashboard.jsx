import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuthStore } from '../store/auth'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { Card } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { formatDateBRFromISO } from '../lib/date'

export default function Dashboard() {
  const { user, init } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [receitasHoje, setReceitasHoje] = useState([])
  const [despesasHoje, setDespesasHoje] = useState([])
  const [tarefasHoje, setTarefasHoje] = useState([])
  const [itemsAll, setItemsAll] = useState([])
  const [quickTipo, setQuickTipo] = useState('despesa')
  const [quickForm, setQuickForm] = useState({ descricao: '', categoria: '', forma_pagamento: 'dinheiro', valor: '' })
  const [catsReceita, setCatsReceita] = useState([])
  const [catsDespesa, setCatsDespesa] = useState([])
  const [catsLoading, setCatsLoading] = useState(false)
  const [catError, setCatError] = useState(null)
  const [catTableMissing, setCatTableMissing] = useState(false)
  const [savingQuick, setSavingQuick] = useState(false)
  const [apiError, setApiError] = useState(null)

  useEffect(() => { init() }, [init])

  useEffect(() => {
    if (!user) return
    loadData()
  }, [user])

  useEffect(() => {
    async function loadCats() {
      if (!user) return
      setCatsLoading(true)
      setCatError(null)
      setCatTableMissing(false)
      const [rec, des] = await Promise.all([
        supabase
          .from('categorias')
          .select('nome')
          .eq('user_id', user.id)
          .eq('tipo', 'receita')
          .order('nome', { ascending: true }),
        supabase
          .from('categorias')
          .select('nome')
          .eq('user_id', user.id)
          .eq('tipo', 'despesa')
          .order('nome', { ascending: true }),
      ])
      const recErr = rec.error
      const desErr = des.error
      const err = recErr || desErr
      if (err) {
        if (err.code === '42P01') setCatTableMissing(true)
        setCatError(err.message)
        if (String(err.message || '').toLowerCase().includes('unavailable')) {
          setApiError('Serviço Supabase indisponível: ' + err.message)
        }
      } else {
        setCatsReceita((rec.data ?? []).map((c) => c.nome))
        setCatsDespesa((des.data ?? []).map((c) => c.nome))
      }
      setCatsLoading(false)
    }
    loadCats()
  }, [user])

  async function loadData() {
    setLoading(true)
    setApiError(null)
    const nowLocal = new Date()
    const todayStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`

    const [txRes, tarefasRes] = await Promise.all([
      supabase
        .from('transacoes')
        .select('*')
        .eq('user_id', user.id)
        .order('data', { ascending: false }),
      supabase
        .from('tarefas')
        .select('*')
        .eq('user_id', user.id)
        .eq('data', todayStr)
        .order('data', { ascending: true }),
    ])

    const anyError = txRes.error || tarefasRes.error
    if (anyError) {
      const msg = String(anyError.message || '')
      if (msg.toLowerCase().includes('unavailable') || anyError.code === '503') {
        setApiError('Serviço Supabase indisponível: ' + msg)
      }
    }

    const tx = txRes.data ?? []
    setItemsAll(tx)
    setReceitasHoje(tx.filter((t) => t.tipo === 'receita' && String(t.data).slice(0,10) === todayStr))
    setDespesasHoje(tx.filter((t) => t.tipo === 'despesa' && String(t.data).slice(0,10) === todayStr))

    const tarefas = tarefasRes.data ?? []
    setTarefasHoje(tarefas)
    setLoading(false)
  }

  async function markTransactionPaid(id) {
    if (!user) return
    const { error } = await supabase.from('transacoes').update({ status: 'pago' }).eq('id', id)
    if (!error) {
      await loadData()
    } else {
      const msg = String(error.message || '')
      if (msg.includes("updated_at")) {
        alert(
          "Erro de gatilho no banco: falta a coluna 'updated_at' na tabela 'transacoes'.\n" +
          "Corrija no Supabase adicionando a coluna: \n" +
          "ALTER TABLE transacoes ADD COLUMN updated_at timestamptz;\n" +
          "(Se houver trigger de moddatetime, ele passará a funcionar.)"
        )
      } else {
        alert(msg)
      }
    }
  }

  async function markTaskConcluded(id) {
    if (!user) return
    const { error } = await supabase.from('tarefas').update({ status: 'concluida' }).eq('id', id)
    if (!error) {
      await loadData()
    } else {
      const msg = String(error.message || '')
      if (msg.includes("updated_at")) {
        alert(
          "Erro de gatilho no banco: falta a coluna 'updated_at' na tabela 'tarefas'.\n" +
          "Corrija no Supabase adicionando a coluna: \n" +
          "ALTER TABLE tarefas ADD COLUMN updated_at timestamptz;"
        )
      } else {
        alert(msg)
      }
    }
  }

  async function addQuickTransaction(e) {
    e.preventDefault()
    if (!user) return
    setSavingQuick(true)
    const nowLocal = new Date()
    const todayStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`
    const payload = {
      descricao: quickForm.descricao,
      categoria: quickForm.categoria,
      forma_pagamento: quickForm.forma_pagamento,
      valor: Number(quickForm.valor),
      tipo: quickTipo,
      status: 'pago',
      data: todayStr,
      user_id: user.id,
    }
    const { error } = await supabase.from('transacoes').insert(payload)
    setSavingQuick(false)
    if (error) {
      alert(error.message)
    } else {
      setQuickForm({ descricao: '', categoria: '', forma_pagamento: 'dinheiro', valor: '' })
      await loadData()
    }
  }

  if (!user) return <p className="mt-24">Faça login para ver o Dashboard.</p>

  const totalReceitasPagasAll = itemsAll.reduce((acc, t) => acc + (t.tipo === 'receita' && t.status === 'pago' ? Number(t.valor || 0) : 0), 0)
  const totalDespesasPagasAll = itemsAll.reduce((acc, t) => acc + (t.tipo === 'despesa' && t.status === 'pago' ? Number(t.valor || 0) : 0), 0)
  const saldo = totalReceitasPagasAll - totalDespesasPagasAll
  const pendenciasReceitas = itemsAll.filter((t) => t.tipo === 'receita' && t.status !== 'pago').length
  const pendenciasDespesas = itemsAll.filter((t) => t.tipo === 'despesa' && t.status !== 'pago').length
  const pendentesHoje = tarefasHoje.filter((t) => t.status !== 'concluida').length
  const despesasPendentesHoje = despesasHoje.filter((d) => d.status !== 'pago').length
  const now = new Date()
  const horaAtual = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const um = user?.user_metadata || {}
  const displayName = um.name || um.username || user?.email || 'usuário'
  const hora = now.getHours()
  const saudacao = hora < 12 ? 'Bom dia' : (hora < 18 ? 'Boa tarde' : 'Boa noite')
  const mensagem = (() => {
    const partes = []
    // Tarefas
    if (pendentesHoje === 0) {
      partes.push('Sem tarefas pendentes por agora.')
    } else if (pendentesHoje <= 2) {
      partes.push(`Você tem ${pendentesHoje} ${pendentesHoje === 1 ? 'tarefa' : 'tarefas'} pendente${pendentesHoje === 1 ? '' : 's'} hoje.`)
    } else if (pendentesHoje <= 5) {
      partes.push(`Algumas tarefas para hoje: ${pendentesHoje} pendentes. Foque nas prioridades.`)
    } else {
      partes.push(`Muitas tarefas (${pendentesHoje}) hoje. Quebre em blocos e avance por etapas.`)
    }
    // Pendências de pagamento (geral)
    const pendenciasTotal = pendenciasReceitas + pendenciasDespesas
    if (pendenciasTotal > 0) {
      partes.push(`Pendências de pagamento: ${pendenciasDespesas} despesas e ${pendenciasReceitas} receitas em aberto.`)
    } else {
      partes.push('Sem pendências de pagamento no momento.')
    }
    // Saldo
    if (saldo < 0) {
      partes.push('Saldo negativo. Considere adiar gastos e priorizar recebimentos.')
    } else if (saldo === 0) {
      partes.push('Saldo zerado. Planeje entradas e controle saídas.')
    } else {
      partes.push('Saldo positivo. Mantenha constância e revise objetivos.')
    }
    // Boost por horário
    let boost
    if (hora < 8) boost = 'Comece leve e defina prioridades.'
    else if (hora < 12) boost = 'Avance com foco nas prioridades do dia.'
    else if (hora < 15) boost = 'Mantenha o ritmo com pausas leves.'
    else if (hora < 18) boost = 'Revise seu progresso e ajuste o plano.'
    else if (hora < 22) boost = 'Finalize com calma e prepare o essencial para amanhã.'
    else boost = 'Descanse bem: recarregar é parte do bom gerenciamento.'
    partes.push(boost)
    return partes.join(' ')
  })()

  return (
    <div className="space-y-6">
      {apiError && (
        <Card>
          <p className="text-sm text-red-700">
            {apiError}. Verifique sua conexão, as variáveis do `.env` e o status do projeto no Supabase.
          </p>
        </Card>
      )}
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-semibold">{saudacao}, {displayName}!</h2>
          <p className="text-sm text-gray-600">São {horaAtual}</p>
        </div>
        <div className="hidden sm:flex gap-2">
          <Link className="btn btn-secondary" to="/financas">Ir para Finanças</Link>
          <Link className="btn btn-secondary" to="/tarefas">Ir para Tarefas</Link>
        </div>
      </div>

      <Card>
        <p className="text-sm text-gray-700">{mensagem}</p>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Lançamento rápido</h3>
          <div className="flex gap-2">
            <Button variant={quickTipo==='receita'?'default':'secondary'} type="button" onClick={() => setQuickTipo('receita')}>Receita</Button>
            <Button variant={quickTipo==='despesa'?'default':'secondary'} type="button" onClick={() => setQuickTipo('despesa')}>Despesa</Button>
          </div>
        </div>
        <form onSubmit={addQuickTransaction} className="grid grid-cols-1 gap-3 sm:grid-cols-6">
          <div className="sm:col-span-2">
            <label className="block text-sm">Descrição</label>
            <Input required value={quickForm.descricao} onChange={(e) => setQuickForm({ ...quickForm, descricao: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm">Categoria</label>
            <select required value={quickForm.categoria} onChange={(e) => setQuickForm({ ...quickForm, categoria: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2">
              {catsLoading && <option>Carregando categorias...</option>}
              {!catsLoading && catTableMissing && <option value="">Tabela de categorias ausente</option>}
              {!catsLoading && !catTableMissing && (quickTipo==='receita' ? catsReceita.length===0 : catsDespesa.length===0) && (
                <option value="">Nenhuma categoria encontrada</option>
              )}
              {!catsLoading && !catTableMissing && (
                <>
                  {(quickTipo==='receita' ? catsReceita : catsDespesa).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </>
              )}
            </select>
            {catError && <p className="mt-1 text-xs text-red-600">{catError}</p>}
          </div>
          <div>
            <label className="block text-sm">Forma de Pagamento</label>
            <select required value={quickForm.forma_pagamento} onChange={(e) => setQuickForm({ ...quickForm, forma_pagamento: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2">
              <option value="cartao">Cartão</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="pix">Pix</option>
              <option value="debito">Débito</option>
              <option value="credito">Crédito</option>
            </select>
          </div>
          <div>
            <label className="block text-sm">Valor</label>
            <Input required type="number" step="0.01" value={quickForm.valor} onChange={(e) => setQuickForm({ ...quickForm, valor: e.target.value })} />
          </div>
          <div className="sm:col-span-6">
            <Button type="submit" disabled={savingQuick || catsLoading}>Inserir {quickTipo}</Button>
            <span className="ml-2 text-xs text-gray-600">Data atual e status pago serão aplicados automaticamente.</span>
          </div>
        </form>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="card">
          <h3 className="text-sm font-medium">Saldo</h3>
          <p className={`mt-2 text-2xl font-semibold ${saldo < 0 ? 'text-red-600' : 'text-green-700'}`}>R$ {saldo.toFixed(2)}</p>
        </div>
        <div className="card">
          <h3 className="text-sm font-medium">Tarefas de hoje</h3>
          <p className="mt-2 text-2xl font-semibold">{tarefasHoje.length} total • {pendentesHoje} pendentes</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Receitas</h3>
            <Link className="btn btn-secondary" to="/financas/receita-nova">Nova Receita</Link>
          </div>
          {loading ? <p>Carregando...</p> : (
            receitasHoje.length === 0 ? <p className="text-sm text-gray-600">Sem receitas para hoje.</p> : (
              <ul className="space-y-2">
                {receitasHoje.map((r) => (
                  <li key={r.id} className="flex items-center justify-between rounded border p-2">
                    <div>
                      <p className="font-medium">{r.descricao}</p>
                      <p className="text-xs text-gray-600">{r.categoria || '—'} • {formatDateBRFromISO(r.data)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-green-700">R$ {Number(r.valor).toFixed(2)}</div>
                      {r.status !== 'pago' && (
                        <button className="btn btn-primary btn-sm" onClick={() => markTransactionPaid(r.id)}>Pagar</button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>

        <div className="card">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Despesas</h3>
            <Link className="btn btn-secondary" to="/financas/despesa-nova">Nova Despesa</Link>
          </div>
          {loading ? <p>Carregando...</p> : (
            despesasHoje.length === 0 ? <p className="text-sm text-gray-600">Sem despesas para hoje.</p> : (
              <ul className="space-y-2">
                {despesasHoje.map((d) => (
                  <li key={d.id} className="flex items-center justify-between rounded border p-2">
                    <div>
                      <p className="font-medium">{d.descricao}</p>
                      <p className="text-xs text-gray-600">{d.categoria || '—'} • {formatDateBRFromISO(d.data)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-red-600">R$ {Number(d.valor).toFixed(2)}</div>
                      {d.status !== 'pago' && (
                        <button className="btn btn-primary btn-sm" onClick={() => markTransactionPaid(d.id)}>Pagar</button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>

        <div className="card">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Tarefas</h3>
            <Link className="btn btn-secondary" to="/tarefas">Abrir Tarefas</Link>
          </div>
          {loading ? <p>Carregando...</p> : (
            tarefasHoje.length === 0 ? <p className="text-sm text-gray-600">Sem tarefas hoje.</p> : (
              <ul className="space-y-2">
                {tarefasHoje.map((t) => (
                  <li key={t.id} className="flex items-center justify-between rounded border p-2">
                    <div>
                      <p className="font-medium">{t.titulo}</p>
                      <p className="text-xs text-gray-600">{t.descricao || '—'} • {t.prioridade}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-xs text-gray-600">{t.status}</div>
                      {t.status !== 'concluida' && (
                        <button className="btn btn-primary btn-sm" onClick={() => markTaskConcluded(t.id)}>Concluir</button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      </div>
    </div>
  )
}