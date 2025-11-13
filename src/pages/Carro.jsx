import { useState } from 'react'
import { normalizeBRInput } from '../lib/date'

export default function Carro() {
  const [abastecimentos, setAbastecimentos] = useState([])
  const [manutencoes, setManutencoes] = useState([])
  const [formAbast, setFormAbast] = useState({ data: '', odometro: '', litros: '', valor: '' })
  const [formManut, setFormManut] = useState({ data: '', tipo: '', odometro: '', valor: '' })

  function addAbastecimento(e) {
    e.preventDefault()
    const novo = { ...formAbast, id: crypto.randomUUID() }
    setAbastecimentos((prev) => [novo, ...prev])
    setFormAbast({ data: '', odometro: '', litros: '', valor: '' })
  }
  function removeAbastecimento(id) {
    setAbastecimentos((prev) => prev.filter((i) => i.id !== id))
  }
  function addManutencao(e) {
    e.preventDefault()
    const novo = { ...formManut, id: crypto.randomUUID() }
    setManutencoes((prev) => [novo, ...prev])
    setFormManut({ data: '', tipo: '', odometro: '', valor: '' })
  }
  function removeManutencao(id) {
    setManutencoes((prev) => prev.filter((i) => i.id !== id))
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Carro</h2>

      <div className="card">
        <h3 className="mb-2 text-lg font-semibold">Ideias de gerenciamento</h3>
        <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
          <li>Agenda de manutenção preventiva por tempo/km (óleo, filtros, freios, pneus).</li>
          <li>Registro de abastecimentos e cálculo de consumo médio (km/l).</li>
          <li>Controle de despesas: combustível, manutenção, impostos (IPVA/licenciamento) e seguro.</li>
          <li>Lembretes de vencimentos (documentos, seguro, inspeções) e revisões.</li>
          <li>Checklist de viagem (estepe, ferramentas, triângulo, níveis, luzes).</li>
          <li>Histórico de serviços (data, tipo, odômetro, valor, oficina e notas).</li>
        </ul>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card">
          <h3 className="mb-2 text-lg font-semibold">Abastecimentos</h3>
          <form className="grid grid-cols-1 sm:grid-cols-2 gap-2" onSubmit={addAbastecimento}>
            <div>
              <label className="block text-sm">Data</label>
              <input type="text" placeholder="DD/MM/YYYY" pattern="\d{2}/\d{2}/\d{4}" value={formAbast.data} onChange={(e) => setFormAbast({ ...formAbast, data: normalizeBRInput(e.target.value) })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
            </div>
            <div>
              <label className="block text-sm">Odômetro (km)</label>
              <input type="number" value={formAbast.odometro} onChange={(e) => setFormAbast({ ...formAbast, odometro: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
            </div>
            <div>
              <label className="block text-sm">Litros</label>
              <input type="number" step="0.01" value={formAbast.litros} onChange={(e) => setFormAbast({ ...formAbast, litros: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
            </div>
            <div>
              <label className="block text-sm">Valor (R$)</label>
              <input type="number" step="0.01" value={formAbast.valor} onChange={(e) => setFormAbast({ ...formAbast, valor: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
            </div>
            <div className="sm:col-span-2">
              <button className="btn btn-primary" type="submit">Adicionar abastecimento</button>
            </div>
          </form>
          {abastecimentos.length === 0 ? (
            <p className="mt-2 text-sm text-gray-600">Sem registros ainda.</p>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="min-w-full text-sm whitespace-nowrap">
                <thead>
                  <tr className="text-left">
                    <th className="p-2">Data</th>
                    <th className="p-2">Odômetro</th>
                    <th className="p-2">Litros</th>
                    <th className="p-2">Valor</th>
                    <th className="p-2">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {abastecimentos.map((i) => (
                    <tr key={i.id} className="border-t">
                      <td className="p-2">{i.data || '-'}</td>
                      <td className="p-2">{i.odometro || '-'}</td>
                      <td className="p-2">{i.litros || '-'}</td>
                      <td className="p-2">{i.valor || '-'}</td>
                      <td className="p-2"><button className="btn btn-secondary" onClick={() => removeAbastecimento(i.id)}>Excluir</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="mb-2 text-lg font-semibold">Manutenções</h3>
          <form className="grid grid-cols-1 sm:grid-cols-2 gap-2" onSubmit={addManutencao}>
            <div>
              <label className="block text-sm">Data</label>
              <input type="text" placeholder="DD/MM/YYYY" pattern="\d{2}/\d{2}/\d{4}" value={formManut.data} onChange={(e) => setFormManut({ ...formManut, data: normalizeBRInput(e.target.value) })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
            </div>
            <div>
              <label className="block text-sm">Tipo</label>
              <input type="text" placeholder="Troca de óleo, filtros..." value={formManut.tipo} onChange={(e) => setFormManut({ ...formManut, tipo: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
            </div>
            <div>
              <label className="block text-sm">Odômetro (km)</label>
              <input type="number" value={formManut.odometro} onChange={(e) => setFormManut({ ...formManut, odometro: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
            </div>
            <div>
              <label className="block text-sm">Valor (R$)</label>
              <input type="number" step="0.01" value={formManut.valor} onChange={(e) => setFormManut({ ...formManut, valor: e.target.value })} className="mt-1 w-full rounded-md border border-gray-300 p-2" />
            </div>
            <div className="sm:col-span-2">
              <button className="btn btn-primary" type="submit">Adicionar manutenção</button>
            </div>
          </form>
          {manutencoes.length === 0 ? (
            <p className="mt-2 text-sm text-gray-600">Sem registros ainda.</p>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="min-w-full text-sm whitespace-nowrap">
                <thead>
                  <tr className="text-left">
                    <th className="p-2">Data</th>
                    <th className="p-2">Tipo</th>
                    <th className="p-2">Odômetro</th>
                    <th className="p-2">Valor</th>
                    <th className="p-2">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {manutencoes.map((i) => (
                    <tr key={i.id} className="border-t">
                      <td className="p-2">{i.data || '-'}</td>
                      <td className="p-2">{i.tipo || '-'}</td>
                      <td className="p-2">{i.odometro || '-'}</td>
                      <td className="p-2">{i.valor || '-'}</td>
                      <td className="p-2"><button className="btn btn-secondary" onClick={() => removeManutencao(i.id)}>Excluir</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <p className="text-sm text-gray-600">Próximos passos: integrar estes registros com o banco para histórico, lembretes por km/tempo e dashboards de consumo e custos.</p>
      </div>
    </div>
  )
}