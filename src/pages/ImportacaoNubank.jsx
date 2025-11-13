import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuthStore } from '../store/auth'
import { formatDateBRFromISO } from '../lib/date'

function parseCSV(text) {
  const delimiter = (text.match(/;/g) || []).length > (text.match(/,/g) || []).length ? ';' : ','
  const rows = []
  let current = []
  let token = ''
  let inQuotes = false
  const pushToken = () => { current.push(token); token = '' }
  const pushRow = () => { rows.push(current); current = [] }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i+1]
    if (ch === '"') {
      if (inQuotes && next === '"') { token += '"'; i++ } else { inQuotes = !inQuotes }
    } else if (!inQuotes && ch === delimiter) {
      pushToken()
    } else if (!inQuotes && (ch === '\n' || ch === '\r')) {
      if (token !== '' || current.length > 0) pushToken()
      if (current.length > 0) pushRow()
    } else {
      token += ch
    }
  }
  if (token !== '' || current.length > 0) { pushToken(); pushRow() }
  // trim cells
  return rows.map((r) => r.map((c) => c.trim()))
}

function normalizeHeader(h) {
  return h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function parseBRMoney(str) {
  if (str == null) return 0
  // Aceitar ponto como separador decimal. Remover quaisquer caracteres exceto dígitos, ponto e sinal.
  // Também remove vírgulas usadas como separador de milhares (ex: 1,234.56 -> 1234.56).
  const s = String(str)
    .replace(/,/g, '')
    .replace(/[^0-9.\-]/g, '')
  const n = Number(s)
  return isNaN(n) ? 0 : n
}

function parseDateDDMMYYYY(s) {
  if (!s) return null
  const m = String(s).match(/(\d{2})\/(\d{2})\/(\d{4})/)
  if (!m) return null
  const dd = Number(m[1]); const mm = Number(m[2]); const yyyy = Number(m[3])
  const date = new Date(yyyy, mm - 1, dd)
  const iso = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
  return iso
}

export default function ImportacaoNubank() {
  const { user, init } = useAuthStore()
  const [rows, setRows] = useState([])
  const [catsReceita, setCatsReceita] = useState([])
  const [catsDespesa, setCatsDespesa] = useState([])
  const [catsLoading, setCatsLoading] = useState(false)
  const [catError, setCatError] = useState(null)
  const [catTableMissing, setCatTableMissing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [parseError, setParseError] = useState(null)

  useEffect(() => { init() }, [init])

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
      const err = rec.error || des.error
      if (err) {
        if (err.code === '42P01') setCatTableMissing(true)
        setCatError(err.message)
      } else {
        setCatsReceita((rec.data ?? []).map((c) => c.nome))
        setCatsDespesa((des.data ?? []).map((c) => c.nome))
      }
      setCatsLoading(false)
    }
    loadCats()
  }, [user])

  function onFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const text = String(reader.result || '')
        const raw = parseCSV(text).filter((r) => r.length > 0)
        if (raw.length < 2) throw new Error('CSV vazio ou com formato inválido')
        const header = raw[0].map(normalizeHeader)
        const idx = {
          data: header.findIndex((h) => h.includes('data')),
          descricao: header.findIndex((h) => h.includes('descricao') || h.includes('descricao') || h.includes('descricao do lançamento') || h.includes('descricao da compra')),
          valor: header.findIndex((h) => h.includes('valor') || h.includes('amount') || h.includes('total')),
          categoria: header.findIndex((h) => h.includes('categoria')),
        }
        const out = []
        for (let i = 1; i < raw.length; i++) {
          const r = raw[i]
          const valorRaw = idx.valor >= 0 ? r[idx.valor] : '0'
          const valorParsed = parseBRMoney(valorRaw)
          const tipo = valorParsed < 0 ? 'despesa' : 'receita'
          const valorAbs = Math.abs(valorParsed)
          const dataISO = idx.data >= 0 ? parseDateDDMMYYYY(r[idx.data]) : null
          const descricao = idx.descricao >= 0 ? r[idx.descricao] : ''
          const catInicial = idx.categoria >= 0 ? r[idx.categoria] : ''
          out.push({
            data: dataISO,
            descricao,
            valor: valorAbs,
            tipo,
            categoria: catInicial,
            fixa: false,
          })
        }
        setRows(out)
        setParseError(null)
      } catch (err) {
        setParseError(err.message)
        setRows([])
      }
    }
    reader.readAsText(file, 'utf-8')
  }

  async function salvarImportacao() {
    if (!user || rows.length === 0) return
    setSaving(true)
    const payloads = rows.map((r) => ({
      descricao: r.descricao,
      valor: Number(r.valor),
      tipo: r.tipo,
      categoria: r.categoria || null,
      fixa: !!r.fixa,
      status: 'pago',
      forma_pagamento: 'cartao',
      data: r.data,
      user_id: user.id,
    }))
    const { error } = await supabase.from('transacoes').insert(payloads)
    setSaving(false)
    if (error) alert(error.message)
    else alert('Importação concluída!')
  }

  if (!user) return <p className="mt-24">Faça login para importar CSV.</p>

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Importar CSV do Nubank</h2>

      <div className="card">
        <div className="sm:flex sm:items-center sm:justify-between">
          <div>
            <label className="block text-sm">Selecione o arquivo CSV</label>
            <input type="file" accept=".csv,text/csv" onChange={onFileChange} className="mt-1" />
            {parseError && <p className="mt-2 text-sm text-red-600">{parseError}</p>}
            {catTableMissing && <p className="mt-2 text-sm text-red-600">Tabela de categorias ausente. Crie em Supabase para selecionar categorias.</p>}
            {catError && <p className="mt-1 text-xs text-red-600">{catError}</p>}
          </div>
          <div className="mt-3 sm:mt-0">
            <button className="btn btn-primary" disabled={rows.length===0 || saving} onClick={salvarImportacao}>Salvar importação</button>
          </div>
        </div>
      </div>

      {rows.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="px-2 py-1">Data</th>
                <th className="px-2 py-1">Descrição (editável)</th>
                <th className="px-2 py-1">Tipo</th>
                <th className="px-2 py-1">Valor</th>
                <th className="px-2 py-1">Categoria</th>
                <th className="px-2 py-1">Fixa?</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={idx} className="border-t">
                  <td className="px-2 py-1">{r.data ? formatDateBRFromISO(r.data) : '—'}</td>
                  <td className="px-2 py-1">
                    <input value={r.descricao} onChange={(e) => {
                      const v = e.target.value
                      setRows((prev) => prev.map((row, i) => i===idx ? { ...row, descricao: v } : row))
                    }} className="w-full rounded-md border border-gray-300 p-1" />
                  </td>
                  <td className="px-2 py-1">
                    <span className={`inline-block rounded px-2 py-1 text-xs ${r.tipo==='despesa'?'bg-red-100 text-red-700':'bg-green-100 text-green-700'}`}>{r.tipo}</span>
                  </td>
                  <td className="px-2 py-1">R$ {Number(r.valor).toFixed(2)}</td>
                  <td className="px-2 py-1">
                    <select value={r.categoria || ''} onChange={(e) => {
                      const v = e.target.value
                      setRows((prev) => prev.map((row, i) => i===idx ? { ...row, categoria: v } : row))
                    }} className="w-full rounded-md border border-gray-300 p-1">
                      {catsLoading && <option>Carregando...</option>}
                      {!catsLoading && catTableMissing && <option value="">Tabela de categorias ausente</option>}
                      {!catsLoading && !catTableMissing && (
                        <>
                          {(r.tipo==='receita' ? catsReceita : catsDespesa).length===0 && <option value="">Selecionar…</option>}
                          {(r.tipo==='receita' ? catsReceita : catsDespesa).map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                          {r.categoria && !(r.tipo==='receita' ? catsReceita : catsDespesa).includes(r.categoria) && (
                            <option value={r.categoria}>{r.categoria}</option>
                          )}
                        </>
                      )}
                    </select>
                  </td>
                  <td className="px-2 py-1">
                    <input type="checkbox" checked={r.fixa} onChange={(e) => {
                      const v = e.target.checked
                      setRows((prev) => prev.map((row, i) => i===idx ? { ...row, fixa: v } : row))
                    }} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-gray-600">Ao salvar, cada linha será inserida com status pago e forma de pagamento 'cartão'.</p>
        </div>
      )}
    </div>
  )
}