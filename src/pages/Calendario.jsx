import { useEffect, useMemo, useState } from 'react'
import { dateFromISOLocal } from '../lib/date'
import { supabase } from '../lib/supabaseClient'
import { useAuthStore } from '../store/auth'

function formatYMD(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function Calendario() {
  const { user, init } = useAuthStore()
  const [current, setCurrent] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [loading, setLoading] = useState(true)
  const [tx, setTx] = useState([])
  const [tasks, setTasks] = useState([])

  useEffect(() => { init() }, [init])

  useEffect(() => {
    if (!user) return
    loadMonth()
  }, [user, current])

  async function loadMonth() {
    setLoading(true)
    const monthStart = new Date(current.getFullYear(), current.getMonth(), 1)
    const monthEnd = new Date(current.getFullYear(), current.getMonth() + 1, 1)
    const startStr = formatYMD(monthStart)
    const endStr = formatYMD(monthEnd)
    const [txRes, tasksRes] = await Promise.all([
      supabase
        .from('transacoes')
        .select('*')
        .eq('user_id', user.id)
        .order('data', { ascending: true }),
      supabase
        .from('tarefas')
        .select('*')
        .eq('user_id', user.id)
        .gte('data', startStr)
        .lt('data', endStr)
        .order('data', { ascending: true })
    ])
    setTx(txRes.data ?? [])
    setTasks(tasksRes.data ?? [])
    setLoading(false)
  }

  // Helpers de recorrência para distribuir fixas e parceladas ao longo dos meses
  function getDaysInMonth(y, mIndex) {
    return new Date(y, mIndex + 1, 0).getDate()
  }
  function isoInMonth(y, mIndex, day) {
    const d = Math.min(day, getDaysInMonth(y, mIndex))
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

      // Fixas: todo mês a partir da data inicial
      if (i.fixa) {
        if (diff < 0) continue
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

      // Parceladas: conforme número de parcelas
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

      // Demais: apenas se estiver no mês
      if (inThisMonth) out.push({ ...i, synthetic: false, recorrente: null, parcelaAtual: null })
    }
    // Ordenar por data
    out.sort((a, b) => String(a.data).localeCompare(String(b.data)))
    return out
  }

  const monthIdx = current.getMonth()
  const yearVal = current.getFullYear()
  const txMonth = useMemo(() => buildMonthEntries(tx, monthIdx, yearVal), [tx, monthIdx, yearVal])

  const byDate = useMemo(() => {
    const map = new Map()
    for (const t of txMonth) {
      const d = String(t.data).slice(0, 10)
      if (!map.has(d)) map.set(d, { receitas: [], despesas: [], tarefas: [] })
      const bucket = map.get(d)
      if (t.tipo === 'receita') bucket.receitas.push(t)
      else if (t.tipo === 'despesa') bucket.despesas.push(t)
    }
    for (const k of tasks) {
      const d = String(k.data).slice(0, 10)
      if (!map.has(d)) map.set(d, { receitas: [], despesas: [], tarefas: [] })
      map.get(d).tarefas.push(k)
    }
    return map
  }, [txMonth, tasks])

  const monthLabel = useMemo(() => {
    return current.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  }, [current])

  function prevMonth() {
    setCurrent(new Date(current.getFullYear(), current.getMonth() - 1, 1))
  }
  function nextMonth() {
    setCurrent(new Date(current.getFullYear(), current.getMonth() + 1, 1))
  }

  // Build grid from Sunday to Saturday
  const firstDayIdx = new Date(current.getFullYear(), current.getMonth(), 1).getDay()
  const daysInMonth = new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < firstDayIdx; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(current.getFullYear(), current.getMonth(), d))
  while (cells.length % 7 !== 0) cells.push(null)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Calendário</h2>
        <div className="flex items-center gap-2">
          <button className="btn btn-secondary" onClick={prevMonth}>Mês anterior</button>
          <span className="text-sm text-gray-700">{monthLabel}</span>
          <button className="btn btn-secondary" onClick={nextMonth}>Próximo mês</button>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <p>Carregando...</p>
        ) : (
          <div>
            <div className="grid grid-cols-7 gap-2 text-xs text-gray-600 mb-2">
              <div>Dom</div><div>Seg</div><div>Ter</div><div>Qua</div><div>Qui</div><div>Sex</div><div>Sáb</div>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {cells.map((date, idx) => {
                if (!date) return <div key={idx} className="rounded border p-2 bg-gray-50"></div>
                const ymd = formatYMD(date)
                const bucket = byDate.get(ymd) || { receitas: [], despesas: [], tarefas: [] }
                const isToday = (() => {
                  const n = new Date()
                  return ymd === formatYMD(new Date(n.getFullYear(), n.getMonth(), n.getDate()))
                })()
                return (
                  <div key={idx} className={`group relative rounded border p-2 ${isToday ? 'border-blue-500' : 'border-gray-200'}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{date.getDate()}</span>
                      <div className="flex items-center gap-1">
                        {bucket.receitas.length > 0 && <span className="inline-flex items-center rounded bg-green-100 px-1 text-[10px] text-green-700">R {bucket.receitas.length}</span>}
                        {bucket.despesas.length > 0 && <span className="inline-flex items-center rounded bg-red-100 px-1 text-[10px] text-red-700">D {bucket.despesas.length}</span>}
                        {bucket.tarefas.length > 0 && <span className="inline-flex items-center rounded bg-blue-100 px-1 text-[10px] text-blue-700">T {bucket.tarefas.length}</span>}
                      </div>
                    </div>
                    {(bucket.receitas.length + bucket.despesas.length + bucket.tarefas.length) > 0 && (
                      <div className="absolute left-0 top-full mt-1 hidden group-hover:block z-20 w-64 rounded border bg-white p-2 text-xs shadow">
                        {bucket.receitas.slice(0,4).map((r) => (
                          <div key={`r_${r.id}`} className="flex items-center justify-between">
                            <span className="font-medium text-green-700">Receita</span>
                            <span className="ml-2 truncate max-w-[10rem]">{r.descricao || '—'}</span>
                          </div>
                        ))}
                        {bucket.despesas.slice(0,4).map((d) => (
                          <div key={`d_${d.id}`} className="flex items-center justify-between">
                            <span className="font-medium text-red-700">Despesa</span>
                            <span className="ml-2 truncate max-w-[10rem]">{d.descricao || '—'}</span>
                          </div>
                        ))}
                        {bucket.tarefas.slice(0,4).map((t) => (
                          <div key={`t_${t.id}`} className="flex items-center justify-between">
                            <span className="font-medium text-blue-700">Tarefa</span>
                            <span className="ml-2 truncate max-w-[10rem]">{t.titulo || t.descricao || '—'}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            <div className="mt-3 flex items-center gap-3 text-xs">
              <span className="inline-flex items-center rounded bg-green-100 px-1 text-green-700">R = Receitas</span>
              <span className="inline-flex items-center rounded bg-red-100 px-1 text-red-700">D = Despesas</span>
              <span className="inline-flex items-center rounded bg-blue-100 px-1 text-blue-700">T = Tarefas</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}