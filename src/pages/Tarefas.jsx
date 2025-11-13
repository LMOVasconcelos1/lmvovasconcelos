import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuthStore } from '../store/auth'
import { normalizeBRInput, parseBRToISO, formatDateBRFromISO } from '../lib/date'

export default function Tarefas() {
  const { user, init } = useAuthStore()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ titulo: '', descricao: '', anotacoes: '', data: '', prioridade: 'média', status: 'pendente' })
  const [filtro, setFiltro] = useState('hoje')
  const [editId, setEditId] = useState(null)
  const [notesModalOpen, setNotesModalOpen] = useState(false)
  const [selectedTask, setSelectedTask] = useState(null)
  const [notesText, setNotesText] = useState('')

  useEffect(() => { init() }, [init])

  useEffect(() => {
    if (!user) return
    loadData()
  }, [user])

  

  function inRange(dateStr) {
    if (!dateStr) return false
    const [yyyy, mm, dd] = String(dateStr).split('-')
    const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd)) // data local, sem deslocamento UTC
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const startOfWeek = new Date(startOfToday)
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay())
    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(endOfWeek.getDate() + 7)
    if (filtro === 'hoje') return d >= startOfToday && d < endOfToday
    if (filtro === 'semana') return d >= startOfWeek && d < endOfWeek
    if (filtro === 'concluidas') return false
    return true
  }

  async function loadData() {
    setLoading(true)
    const { data, error } = await supabase
      .from('tarefas')
      .select('*')
      .eq('user_id', user.id)
      .order('data', { ascending: true })
    if (!error) setItems(data ?? [])
    setLoading(false)
  }

  async function addOrUpdate(e) {
    e.preventDefault()
    if (!user) return
    const dataISO = parseBRToISO(form.data) || null
    const payload = { titulo: form.titulo, descricao: form.descricao, anotacoes: form.anotacoes, prioridade: form.prioridade, status: form.status, data: dataISO, user_id: user.id }
    let res
    if (editId) res = await supabase.from('tarefas').update(payload).eq('id', editId)
    else res = await supabase.from('tarefas').insert(payload)
    if (!res.error) {
      setForm({ titulo: '', descricao: '', anotacoes: '', data: '', prioridade: 'média', status: 'pendente' })
      setEditId(null)
      await loadData()
    } else {
      alert(res.error.message)
    }
  }

  async function toggleStatus(item) {
    const next = item.status === 'concluida' ? 'pendente' : 'concluida'
    const { error } = await supabase.from('tarefas').update({ status: next }).eq('id', item.id)
    if (!error) loadData()
  }

  function openNotes(task) {
    if (!task || task.status !== 'pendente') return
    setSelectedTask(task)
    setNotesText(task.anotacoes || '')
    setNotesModalOpen(true)
  }

  async function saveNotes() {
    if (!selectedTask) return
    const { error } = await supabase.from('tarefas').update({ anotacoes: notesText }).eq('id', selectedTask.id)
    if (!error) {
      setNotesModalOpen(false)
      setSelectedTask(null)
      setNotesText('')
      await loadData()
    } else {
      if (error.code === '42703') {
        alert('A coluna "anotacoes" não existe. Execute o script de migração para criar o campo antes de salvar anotações.')
      } else {
        alert(error.message)
      }
    }
  }

  async function remove(id) {
    const { error } = await supabase.from('tarefas').delete().eq('id', id)
    if (!error) loadData()
  }

  const filtered = items.filter((i) => {
    if (filtro === 'concluidas') return i.status === 'concluida'
    return inRange(i.data)
  })

  if (!user) return <p className="mt-24">Faça login para acessar Tarefas.</p>

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Tarefas</h2>

      <div className="card">
        <form onSubmit={addOrUpdate} className="grid grid-cols-1 gap-3 sm:grid-cols-6">
          <div className="sm:col-span-2">
            <label className="block text-sm">Título</label>
            <input value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm">Descrição</label>
            <input value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm">Anotações</label>
            <textarea rows={3} value={form.anotacoes} onChange={(e) => setForm({ ...form, anotacoes: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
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
            <label className="block text-sm">Prioridade</label>
            <select value={form.prioridade} onChange={(e) => setForm({ ...form, prioridade: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2">
              <option>baixa</option>
              <option>média</option>
              <option>alta</option>
            </select>
          </div>
          
          <div className="sm:col-span-6">
            <button className="btn btn-primary" type="submit">{editId ? 'Atualizar' : 'Inserir'}</button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="mb-3 flex gap-2">
          <button className={`btn ${filtro==='hoje'?'btn-primary':'btn-secondary'}`} onClick={() => setFiltro('hoje')}>Hoje</button>
          <button className={`btn ${filtro==='semana'?'btn-primary':'btn-secondary'}`} onClick={() => setFiltro('semana')}>Semana</button>
          <button className={`btn ${filtro==='concluidas'?'btn-primary':'btn-secondary'}`} onClick={() => setFiltro('concluidas')}>Concluídas</button>
        </div>
        {loading ? <p>Carregando...</p> : (
          <ul className="space-y-2">
            {filtered.map((i) => (
              <li key={i.id} className="flex items-center justify-between rounded border p-2">
                <div className={i.status==='pendente' ? 'cursor-pointer' : ''} onClick={() => openNotes(i)}>
                  <p className="font-medium">{i.titulo}</p>
                  <p className="text-xs text-gray-600">{i.descricao}</p>
                  {i.anotacoes && i.anotacoes.length > 0 && (
                    <p className="mt-1 text-xs text-gray-500">Anotações presentes</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs">{i.prioridade}</span>
                  {i.status==='pendente' && <button className="btn btn-secondary" onClick={() => openNotes(i)}>Anotações</button>}
                  <button className="btn btn-secondary" onClick={() => setEditId(i.id) || setForm({ titulo: i.titulo, descricao: i.descricao, anotacoes: i.anotacoes ?? '', data: formatDateBRFromISO(i.data) ?? '', prioridade: i.prioridade, status: i.status })}>Editar</button>
                  <button className="btn btn-secondary" onClick={() => toggleStatus(i)}>{i.status==='concluida'?'Reabrir':'Concluir'}</button>
                  <button className="btn btn-secondary" onClick={() => remove(i.id)}>Excluir</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {notesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setNotesModalOpen(false)}>
          <div className="w-full max-w-lg rounded bg-white p-4 shadow-lg" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold">Anotações da tarefa</h3>
            <p className="mt-1 text-sm text-gray-600">{selectedTask?.titulo}</p>
            <textarea className="mt-3 w-full rounded-md border border-gray-300 p-2" rows={6} value={notesText} onChange={(e) => setNotesText(e.target.value)} placeholder="Escreva suas anotações aqui..." />
            <div className="mt-3 flex justify-end gap-2">
              <button className="btn btn-secondary" onClick={() => setNotesModalOpen(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={saveNotes}>Salvar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}