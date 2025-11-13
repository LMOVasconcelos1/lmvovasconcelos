import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuthStore } from '../store/auth'

export default function Categorias() {
  const { user } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [items, setItems] = useState([])
  const [form, setForm] = useState({ nome: '', tipo: 'despesa', cor: '#64748b' })
  const [editId, setEditId] = useState(null)
  const [missingTable, setMissingTable] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)

  async function load() {
    setLoading(true)
    const { data, error } = await supabase
      .from('categorias')
      .select('*')
      .eq('user_id', user?.id)
      .order('nome', { ascending: true })
    if (error) {
      console.error(error)
      setErrorMsg(error.message || 'Erro ao carregar categorias')
      const msg = `${error.message || ''}`
      if (error.code === 'PGRST205' || msg.includes("Could not find the table 'public.categorias'")) {
        setMissingTable(true)
        setItems([])
        setLoading(false)
        return
      }
    }
    if (!error) setItems(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  function reset() {
    setForm({ nome: '', tipo: 'despesa', cor: '#64748b' })
    setEditId(null)
  }

  async function save(e) {
    e.preventDefault()
    if (missingTable) { alert('A tabela categorias não existe. Crie-a no Supabase para utilizar este cadastro.'); return }
    const payload = { ...form, user_id: user?.id }
    if (editId) {
      const { error } = await supabase.from('categorias').update(payload).eq('id', editId)
      if (error) { alert('Erro ao atualizar categoria'); return }
    } else {
      const { error } = await supabase.from('categorias').insert(payload)
      if (error) { alert('Erro ao criar categoria'); return }
    }
    reset()
    await load()
  }

  function edit(item) {
    setEditId(item.id)
    setForm({ nome: item.nome || '', tipo: item.tipo || 'despesa', cor: item.cor || '#64748b' })
  }

  async function remove(id) {
    if (missingTable) { alert('A tabela categorias não existe. Crie-a no Supabase para utilizar este cadastro.'); return }
    if (!confirm('Excluir esta categoria?')) return
    const { error } = await supabase.from('categorias').delete().eq('id', id)
    if (error) { alert('Erro ao excluir categoria'); return }
    await load()
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Categorias</h2>

      {missingTable && (
        <div className="card">
          <h3 className="mb-2 text-lg font-semibold">Configuração necessária</h3>
          <p className="text-sm text-gray-700">A tabela <code>public.categorias</code> não foi encontrada no banco. Crie a tabela e políticas no Supabase para usar este cadastro.</p>
          {errorMsg && <p className="mt-2 text-xs text-gray-500">Erro: {errorMsg}</p>}
          <ul className="mt-3 list-disc pl-5 text-sm text-gray-700">
            <li>Crie a tabela com colunas: <code>id</code> (identity), <code>user_id</code> (uuid), <code>nome</code> (text), <code>tipo</code> ('receita'|'despesa'), <code>cor</code> (text), <code>created_at</code> (timestamp default now()).</li>
            <li>Habilite RLS e crie políticas de acesso: somente o usuário dono (<code>user_id = auth.uid()</code>) pode ler/escrever.</li>
          </ul>
        </div>
      )}

      {!missingTable && (
      <div className="card">
        <h3 className="mb-2 text-lg font-semibold">Cadastrar categoria</h3>
        <form onSubmit={save} className="grid md:grid-cols-4 gap-3">
          <div>
            <label className="block text-sm">Nome</label>
            <input className="mt-1 w-full rounded-md border border-gray-300 p-2" value={form.nome} onChange={(e)=>setForm({...form, nome:e.target.value})} required />
          </div>
          <div>
            <label className="block text-sm">Tipo</label>
            <select className="mt-1 w-full rounded-md border border-gray-300 p-2" value={form.tipo} onChange={(e)=>setForm({...form, tipo:e.target.value})}>
              <option value="despesa">Despesa</option>
              <option value="receita">Receita</option>
            </select>
          </div>
          <div>
            <label className="block text-sm">Cor</label>
            <div className="mt-1 flex items-center gap-3">
              <div className="h-8 w-8 rounded border" style={{ backgroundColor: form.cor }} title={form.cor} />
              <select className="w-full rounded-md border border-gray-300 p-2" value={form.cor} onChange={(e)=>setForm({...form, cor:e.target.value})}>
                <option value="#64748b">Cinza</option>
                <option value="#ef4444">Vermelho</option>
                <option value="#f97316">Laranja</option>
                <option value="#f59e0b">Âmbar</option>
                <option value="#22c55e">Verde</option>
                <option value="#06b6d4">Ciano</option>
                <option value="#3b82f6">Azul</option>
                <option value="#a855f7">Roxo</option>
                <option value="#ec4899">Rosa</option>
              </select>
            </div>
          </div>
          <div className="flex items-end gap-2">
            <button className="btn btn-primary" type="submit">{editId ? 'Salvar' : 'Adicionar'}</button>
            {editId && <button type="button" className="btn btn-secondary" onClick={reset}>Cancelar</button>}
          </div>
        </form>
      </div>
      )}

      {!missingTable && (
      <div className="card">
        <h3 className="mb-2 text-lg font-semibold">Minhas categorias</h3>
        {loading ? <p>Carregando...</p> : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.length === 0 && (
              <p className="text-sm text-gray-600">Nenhuma categoria cadastrada.</p>
            )}
            {items.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded border p-3">
                <div className="flex items-center gap-3">
                  <div className="h-6 w-6 rounded" style={{ backgroundColor: c.cor || '#64748b' }} />
                  <div>
                    <div className="font-medium">{c.nome}</div>
                    <div className="text-xs text-gray-600">{c.tipo}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn btn-secondary" onClick={()=>edit(c)}>Editar</button>
                  <button className="btn btn-secondary" onClick={()=>remove(c.id)}>Excluir</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </div>
  )
}