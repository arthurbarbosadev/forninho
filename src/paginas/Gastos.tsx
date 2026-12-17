import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { useEstado } from '../store'
import type { Gasto } from '../tipos'
import { BarrasCategorias } from '../graficos'
import { Modal, Numero, Texto, Titulo, Vazio } from '../ui'
import { chaveMes, dataBonita, dinheiro, hojeISO, MESES_LONGOS, uid } from '../util'

export default function Gastos() {
  const { estado, muda } = useEstado()
  const [mes, setMes] = useState(chaveMes(hojeISO()))
  const [editando, setEditando] = useState<Gasto | null>(null)
  const novo = (): Gasto => ({ id: uid(), data: hojeISO(), descricao: '', categoria: estado.marca.catGastos[0] ?? 'Outros', valor: 0 })

  useEffect(() => {
    if (sessionStorage.getItem('fornada-nova') === 'gasto') { sessionStorage.removeItem('fornada-nova'); setEditando(novo()) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [ano, m] = mes.split('-').map(Number)
  const anda = (n: number) => { const d = new Date(ano, m - 1 + n, 1); setMes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`) }
  const doMes = useMemo(() => estado.gastos.filter((g) => chaveMes(g.data) === mes).sort((a, b) => b.data.localeCompare(a.data)), [estado.gastos, mes])
  const total = doMes.reduce((s, g) => s + g.valor, 0)
  const cats = useMemo(() => {
    const c = new Map<string, number>()
    doMes.forEach((g) => c.set(g.categoria, (c.get(g.categoria) ?? 0) + g.valor))
    return [...c].map(([nome, valor]) => ({ nome, valor }))
  }, [doMes])

  const salvar = (g: Gasto) => {
    muda((s) => {
      const cg = g.categoria && !s.marca.catGastos.includes(g.categoria) ? [...s.marca.catGastos, g.categoria] : s.marca.catGastos
      return { ...s, marca: { ...s.marca, catGastos: cg }, gastos: s.gastos.some((x) => x.id === g.id) ? s.gastos.map((x) => (x.id === g.id ? g : x)) : [...s.gastos, g] }
    })
    setMes(chaveMes(g.data))
    setEditando(null)
  }
  const apagar = (id: string) => {
    if (!confirm('Apagar este gasto?')) return
    muda((s) => ({ ...s, gastos: s.gastos.filter((x) => x.id !== id) }))
    setEditando(null)
  }

  return (
    <div>
      <Titulo titulo={estado.marca.rotulos.gastos} sub="Anote tudo o que sai do bolso: compras, gás, embalagens, entrega…" acao={<button className="btn btn-p" onClick={() => setEditando(novo())}><Plus size={20} /> Anotar gasto</button>} />

      <div className="card p-3 flex items-center justify-between gap-2 mb-4">
        <button className="btn btn-g !px-3" onClick={() => anda(-1)} aria-label="Mês anterior"><ChevronLeft size={22} /></button>
        <div className="text-center">
          <div className="titulo font-extrabold text-lg">{MESES_LONGOS[m - 1][0].toUpperCase() + MESES_LONGOS[m - 1].slice(1)} de {ano}</div>
          <div className="muted text-sm">Total gasto: <b className="tabular-nums" style={{ color: 'var(--ink)' }}>{dinheiro(total)}</b></div>
        </div>
        <button className="btn btn-g !px-3" onClick={() => anda(1)} aria-label="Próximo mês"><ChevronRight size={22} /></button>
      </div>

      {doMes.length === 0 ? (
        <Vazio icone={Wallet} titulo="Nenhum gasto neste mês" texto="Toque em “Anotar gasto” sempre que comprar alguma coisa pro negócio. Assim você sabe quanto realmente sobra." acao={<button className="btn btn-p mt-2" onClick={() => setEditando(novo())}><Plus size={20} /> Anotar gasto</button>} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <div className="card lg:col-span-3 divide-y order-2 lg:order-1 self-start">
            {doMes.map((g) => (
              <button key={g.id} className="w-full flex items-center gap-3 p-4 text-left border-t linha first:border-t-0 hover:bg-[var(--c-suave)]" onClick={() => setEditando({ ...g })}>
                <div className="flex-1 min-w-0">
                  <div className="font-extrabold truncate">{g.descricao || g.categoria}</div>
                  <div className="muted text-sm">{dataBonita(g.data)} · {g.categoria}</div>
                </div>
                <div className="font-extrabold tabular-nums">{dinheiro(g.valor)}</div>
                <Pencil size={18} className="muted" />
              </button>
            ))}
          </div>
          <section className="card p-5 lg:col-span-2 order-1 lg:order-2 self-start">
            <h2 className="titulo font-extrabold text-lg mb-4">Pra onde foi o dinheiro</h2>
            <BarrasCategorias dados={cats} />
          </section>
        </div>
      )}

      {editando && <EditarGasto inicial={editando} salvar={salvar} apagar={estado.gastos.some((x) => x.id === editando.id) ? () => apagar(editando.id) : undefined} fecha={() => setEditando(null)} />}
    </div>
  )
}

function EditarGasto({ inicial, salvar, apagar, fecha }: { inicial: Gasto; salvar: (g: Gasto) => void; apagar?: () => void; fecha: () => void }) {
  const { estado } = useEstado()
  const [g, setG] = useState(inicial)
  const [nova, setNova] = useState(false)
  const set = (x: Partial<Gasto>) => setG((v) => ({ ...v, ...x }))
  return (
    <Modal titulo={apagar ? 'Editar gasto' : 'Anotar gasto'} fecha={fecha} rodape={
      <>
        {apagar && <button className="btn btn-perigo mr-auto" onClick={apagar}><Trash2 size={18} /> <span className="txt">Apagar</span></button>}
        <button className="btn btn-g" onClick={fecha}>Cancelar</button>
        <button className="btn btn-p" onClick={() => salvar(g)} disabled={g.valor <= 0}><Check size={20} /> Salvar</button>
      </>
    }>
      <Numero rotulo="Quanto gastou" prefixo="R$" valor={g.valor} muda={(n) => set({ valor: n })} />
      <div>
        <label className="rot">Com o quê</label>
        {nova ? (
          <div className="flex gap-2"><input className="inp" autoFocus value={g.categoria} placeholder="Novo tipo de gasto" onChange={(e) => set({ categoria: e.target.value })} /><button className="btn btn-g" onClick={() => setNova(false)}>Ok</button></div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {estado.marca.catGastos.map((c) => <button key={c} className="chip !py-2 !px-4 !text-base" aria-pressed={g.categoria === c} onClick={() => set({ categoria: c })}>{c}</button>)}
            <button className="chip !py-2" onClick={() => { set({ categoria: '' }); setNova(true) }}><Plus size={14} /> Outro</button>
          </div>
        )}
      </div>
      <Texto rotulo="Descrição (opcional)" valor={g.descricao} muda={(v) => set({ descricao: v })} placeholder="Ex.: Compra no atacadão" />
      <Texto rotulo="Data" type="date" valor={g.data} muda={(v) => set({ data: v || hojeISO() })} />
    </Modal>
  )
}
