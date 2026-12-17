import { useMemo, useState } from 'react'
import { Check, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useEstado } from '../store'
import type { Material, Unidade } from '../tipos'
import { Escolha, Modal, Numero, Texto, Titulo, Vazio } from '../ui'
import { custoBase, dinheiro, uid, unidadeBase } from '../util'

const UNIDADES: { v: Unidade; t: string }[] = [
  { v: 'g', t: 'gramas (g)' }, { v: 'kg', t: 'quilos (kg)' }, { v: 'ml', t: 'mililitros (ml)' }, { v: 'L', t: 'litros (L)' }, { v: 'un', t: 'unidades' },
]
const nomeUn = (u: Unidade, n: number) => (u === 'un' ? (n === 1 ? 'unidade' : 'unidades') : u)

export default function Materiais() {
  const { estado, muda } = useEstado()
  const [busca, setBusca] = useState('')
  const [editando, setEditando] = useState<Material | null>(null)
  const novo = (): Material => ({ id: uid(), nome: '', unidade: 'g', qtdEmbalagem: 0, preco: 0 })
  const lista = useMemo(() => estado.materiais.filter((m) => m.nome.toLowerCase().includes(busca.toLowerCase())).sort((a, b) => a.nome.localeCompare(b.nome)), [estado.materiais, busca])
  const usos = (id: string) => estado.produtos.filter((p) => p.itens.some((i) => i.materialId === id)).length

  const salvar = (m: Material) => {
    muda((s) => ({ ...s, materiais: s.materiais.some((x) => x.id === m.id) ? s.materiais.map((x) => (x.id === m.id ? m : x)) : [...s.materiais, m] }))
    setEditando(null)
  }
  const apagar = (id: string) => {
    const n = usos(id)
    if (!confirm(n ? `Esse material está em ${n} produto(s). Apagar mesmo assim? Ele sai das receitas.` : 'Apagar este material?')) return
    muda((s) => ({ ...s, materiais: s.materiais.filter((x) => x.id !== id), produtos: s.produtos.map((p) => ({ ...p, itens: p.itens.filter((i) => i.materialId !== id) })) }))
    setEditando(null)
  }

  return (
    <div>
      <Titulo titulo={estado.marca.rotulos.materiais} sub="Tudo o que você compra pra produzir. Quando o preço mudar no mercado, atualize aqui e os custos dos produtos mudam sozinhos." acao={<button className="btn btn-p" onClick={() => setEditando(novo())}><Plus size={20} /> Novo material</button>} />
      {estado.materiais.length > 0 && (
        <div className="relative mb-4">
          <Search size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 muted" />
          <input className="inp !pl-11" placeholder="Procurar material…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
      )}
      {lista.length === 0 ? (
        <Vazio icone={Package} titulo={estado.materiais.length ? 'Nada encontrado' : 'Cadastre o que você compra'} texto="Ex.: Leite condensado, caixinha de 395 g, paguei R$ 7,49. Só isso! O app descobre quanto custa cada grama." acao={<button className="btn btn-p mt-2" onClick={() => setEditando(novo())}><Plus size={20} /> Novo material</button>} />
      ) : (
        <div className="card divide-y" style={{ borderColor: 'var(--line)' }}>
          {lista.map((m) => {
            const n = usos(m.id)
            return (
              <button key={m.id} className="w-full flex items-center gap-3 p-4 text-left border-t linha first:border-t-0 hover:bg-[var(--c-suave)]" onClick={() => setEditando({ ...m })}>
                <div className="suave tinta-c rounded-full p-2.5 shrink-0"><Package size={20} /></div>
                <div className="flex-1 min-w-0">
                  <div className="font-extrabold truncate">{m.nome}</div>
                  <div className="muted text-sm">Paguei {dinheiro(m.preco)} em {String(m.qtdEmbalagem).replace('.', ',')} {nomeUn(m.unidade, m.qtdEmbalagem)}{n ? ` · usado em ${n} produto${n > 1 ? 's' : ''}` : ''}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-bold tabular-nums">{dinheiro(custoBase(m) * (unidadeBase(m.unidade) === 'un' ? 1 : 100))}</div>
                  <div className="muted text-xs">{unidadeBase(m.unidade) === 'un' ? 'cada unidade' : `cada 100 ${unidadeBase(m.unidade)}`}</div>
                </div>
                <Pencil size={18} className="muted shrink-0" />
              </button>
            )
          })}
        </div>
      )}
      {editando && <EditarMaterial inicial={editando} salvar={salvar} apagar={estado.materiais.some((x) => x.id === editando.id) ? () => apagar(editando.id) : undefined} fecha={() => setEditando(null)} />}
    </div>
  )
}

function EditarMaterial({ inicial, salvar, apagar, fecha }: { inicial: Material; salvar: (m: Material) => void; apagar?: () => void; fecha: () => void }) {
  const [m, setM] = useState(inicial)
  const set = (x: Partial<Material>) => setM((v) => ({ ...v, ...x }))
  const base = unidadeBase(m.unidade)
  return (
    <Modal titulo={apagar ? 'Editar material' : 'Novo material'} fecha={fecha} rodape={
      <>
        {apagar && <button className="btn btn-perigo mr-auto" onClick={apagar}><Trash2 size={18} /> <span className="txt">Apagar</span></button>}
        <button className="btn btn-g" onClick={fecha}>Cancelar</button>
        <button className="btn btn-p" onClick={() => salvar({ ...m, nome: m.nome.trim() || 'Material' })} disabled={!m.nome.trim()}><Check size={20} /> Salvar</button>
      </>
    }>
      <Texto rotulo="Nome" valor={m.nome} muda={(v) => set({ nome: v })} placeholder="Ex.: Leite condensado" autoFocus />
      <div className="grid sm:grid-cols-2 gap-4">
        <Escolha rotulo="Como é medido" valor={m.unidade} muda={(v) => set({ unidade: v })} opcoes={UNIDADES} />
        <Numero rotulo="Quanto vem na embalagem" sufixo={m.unidade} valor={m.qtdEmbalagem} muda={(n) => set({ qtdEmbalagem: n })} />
      </div>
      <Numero rotulo="Quanto você pagou" prefixo="R$" valor={m.preco} muda={(n) => set({ preco: n })} />
      {m.qtdEmbalagem > 0 && m.preco > 0 && (
        <div className="card suave p-4">
          <b>Cada {base === 'un' ? 'unidade' : `1 ${base}`} custa {dinheiro(custoBase(m))}</b>
          {base !== 'un' && <span className="muted"> · 100 {base} custam {dinheiro(custoBase(m) * 100)}</span>}
        </div>
      )}
    </Modal>
  )
}
