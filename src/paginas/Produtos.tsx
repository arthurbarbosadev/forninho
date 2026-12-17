import { useMemo, useState } from 'react'
import { Calculator, Check, Eye, EyeOff, Package, Pencil, Plus, Search, Trash2, Lightbulb } from 'lucide-react'
import { useEstado } from '../store'
import type { Produto, Selo, VendePor } from '../tipos'
import { SELOS, VENDE, precoTexto } from '../online'
import { AreaTexto, Foto, Modal, Numero, Texto, Titulo, Vazio } from '../ui'
import { custoBase, custoReceita, custoUnidade, dinheiro, precoSugerido, uid, unidadeBase } from '../util'
import { ICONE_TIPO, type Vai } from '../App'

export default function Produtos({ vai }: { vai: Vai }) {
  const { estado, muda } = useEstado()
  const { produtos, materiais, marca } = estado
  const [busca, setBusca] = useState('')
  const [cat, setCat] = useState<string>('')
  const [editando, setEditando] = useState<Produto | null>(null)
  const Icone = ICONE_TIPO[marca.tipo]

  const novo = (): Produto => ({ id: uid(), nome: '', categoria: cat || marca.catProdutos[0] || '', descricao: '', foto: null, rende: 1, itens: [], embalagem: 0, margem: 100, preco: 0, noCardapio: true, selo: '', vendePor: 'unidade' })
  const lista = useMemo(
    () => produtos.filter((p) => (!cat || p.categoria === cat) && p.nome.toLowerCase().includes(busca.toLowerCase())),
    [produtos, cat, busca],
  )
  const salvar = (p: Produto) => {
    muda((s) => {
      const cats = p.categoria && !s.marca.catProdutos.includes(p.categoria) ? [...s.marca.catProdutos, p.categoria] : s.marca.catProdutos
      return { ...s, marca: { ...s.marca, catProdutos: cats }, produtos: s.produtos.some((x) => x.id === p.id) ? s.produtos.map((x) => (x.id === p.id ? p : x)) : [...s.produtos, p] }
    })
    setEditando(null)
  }
  const apagar = (id: string) => {
    if (!confirm('Apagar este produto?')) return
    muda((s) => ({ ...s, produtos: s.produtos.filter((x) => x.id !== id) }))
    setEditando(null)
  }
  const alterna = (id: string) => muda((s) => ({ ...s, produtos: s.produtos.map((x) => (x.id === id ? { ...x, noCardapio: !x.noCardapio } : x)) }))

  return (
    <div>
      <Titulo titulo={marca.rotulos.produtos} sub="Cadastre o que você vende. O app calcula quanto custa e quanto você ganha em cada um." acao={<button className="btn btn-p" onClick={() => setEditando(novo())}><Plus size={20} /> Novo produto</button>} />

      {produtos.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search size={20} className="absolute left-3.5 top-1/2 -translate-y-1/2 muted" />
            <input className="inp !pl-11" placeholder="Procurar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <div className="flex gap-2 overflow-x-auto sem-barra">
            <button className="chip shrink-0" aria-pressed={!cat} onClick={() => setCat('')}>Todos</button>
            {marca.catProdutos.map((c) => <button key={c} className="chip shrink-0" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
          </div>
        </div>
      )}

      {lista.length === 0 ? (
        <Vazio icone={Icone} titulo={produtos.length ? 'Nada encontrado' : 'Cadastre seu primeiro produto'} texto="Coloque o nome, uma foto bonita e os ingredientes. A gente calcula o custo e sugere o preço certo pra você não ter prejuízo." acao={<button className="btn btn-p mt-2" onClick={() => setEditando(novo())}><Plus size={20} /> Novo produto</button>} />
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {lista.map((p) => {
            const custo = custoUnidade(p, materiais)
            const lucro = p.preco - custo
            const temReceita = p.itens.length > 0 || p.embalagem > 0
            return (
              <article key={p.id} className="card overflow-hidden flex flex-col">
                <button className="relative aspect-[16/9] sm:aspect-square suave grid place-items-center overflow-hidden" onClick={() => setEditando(structuredClone(p))} aria-label={`Editar ${p.nome}`}>
                  {p.foto ? <img src={p.foto} alt="" className="size-full object-cover" /> : <Icone size={48} className="tinta-c opacity-60" />}
                  {p.selo && <span className="absolute top-2 left-2 text-[.72rem] font-extrabold px-2 py-0.5 rounded-full shadow" style={{ background: SELOS[p.selo].bg, color: SELOS[p.selo].cor }}>{SELOS[p.selo].t}</span>}
                </button>
                <div className="p-4 flex flex-col gap-2 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-extrabold text-lg leading-tight">{p.nome}</div>
                      {p.categoria && <div className="muted text-sm">{p.categoria}</div>}
                    </div>
                    <div className="text-right shrink-0"><div className="font-extrabold text-xl tinta-c tabular-nums">{dinheiro(p.preco)}</div>{p.vendePor !== 'unidade' && <div className="muted text-xs font-bold whitespace-nowrap">{precoTexto(p)}</div>}</div>
                  </div>
                  {temReceita ? (
                    <div className="grid grid-cols-2 gap-2 text-sm mt-1">
                      <div className="rounded-lg px-3 py-2" style={{ background: 'var(--bg)' }}><span className="muted">Custa</span><div className="font-bold tabular-nums">{dinheiro(custo)}</div></div>
                      <div className="rounded-lg px-3 py-2" style={{ background: lucro >= 0 ? 'color-mix(in oklab, #2f8a57 14%, var(--card))' : 'color-mix(in oklab, #d23a3a 14%, var(--card))' }}>
                        <span className="muted">{lucro >= 0 ? 'Você ganha' : 'Prejuízo'}</span>
                        <div className="font-bold tabular-nums" style={{ color: lucro >= 0 ? '#1d6a3f' : '#c62f2f' }}>{dinheiro(Math.abs(lucro))}</div>
                      </div>
                    </div>
                  ) : (
                    <button className="text-sm text-left tinta-c font-bold flex items-center gap-1.5" onClick={() => setEditando(structuredClone(p))}><Calculator size={16} /> Calcular quanto custa</button>
                  )}
                  <div className="flex gap-2 mt-auto pt-2">
                    <button className="btn btn-g flex-1 text-sm !min-h-10" onClick={() => alterna(p.id)} title="Mostrar ou esconder no cardápio">
                      {p.noCardapio ? <><Eye size={17} /> No cardápio</> : <><EyeOff size={17} /> Escondido</>}
                    </button>
                    <button className="btn btn-s !min-h-10 !px-3" onClick={() => setEditando(structuredClone(p))} aria-label="Editar"><Pencil size={18} /></button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {editando && <EditarProduto inicial={editando} salvar={salvar} apagar={produtos.some((x) => x.id === editando.id) ? () => apagar(editando.id) : undefined} fecha={() => setEditando(null)} vai={vai} />}
    </div>
  )
}

function EditarProduto({ inicial, salvar, apagar, fecha, vai }: { inicial: Produto; salvar: (p: Produto) => void; apagar?: () => void; fecha: () => void; vai: Vai }) {
  const { estado } = useEstado()
  const { materiais, marca } = estado
  const [p, setP] = useState(inicial)
  const [novaCat, setNovaCat] = useState(false)
  const set = (x: Partial<Produto>) => setP((v) => ({ ...v, ...x }))
  const custoR = custoReceita(p, materiais)
  const custoU = custoUnidade(p, materiais)
  const sugerido = precoSugerido(p, materiais)
  const lucro = p.preco - custoU

  return (
    <Modal titulo={apagar ? 'Editar produto' : 'Novo produto'} fecha={fecha} rodape={
      <>
        {apagar && <button className="btn btn-perigo mr-auto" onClick={apagar}><Trash2 size={18} /> <span className="txt">Apagar</span></button>}
        <button className="btn btn-g" onClick={fecha}>Cancelar</button>
        <button className="btn btn-p" onClick={() => salvar({ ...p, nome: p.nome.trim() || 'Produto sem nome' })}><Check size={20} /> Salvar</button>
      </>
    }>
      <Foto rotulo="Foto" valor={p.foto} muda={(v) => set({ foto: v })} max={1200} dica="Uma foto bonita vende mais no cardápio." />
      <Texto rotulo="Nome" valor={p.nome} muda={(v) => set({ nome: v })} placeholder="Ex.: Brigadeiro gourmet" />
      <div>
        <label className="rot">Tipo</label>
        {novaCat ? (
          <div className="flex gap-2">
            <input className="inp" autoFocus placeholder="Nome do novo tipo" value={p.categoria} onChange={(e) => set({ categoria: e.target.value })} />
            <button className="btn btn-g" onClick={() => setNovaCat(false)}>Ok</button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {marca.catProdutos.map((c) => <button key={c} className="chip !py-2" aria-pressed={p.categoria === c} onClick={() => set({ categoria: c })}>{c}</button>)}
            <button className="chip !py-2" onClick={() => { set({ categoria: '' }); setNovaCat(true) }}><Plus size={14} /> Novo tipo</button>
          </div>
        )}
      </div>
      <AreaTexto rotulo="Descrição (aparece no cardápio)" valor={p.descricao} muda={(v) => set({ descricao: v })} placeholder="Ex.: Feito com chocolate belga." />

      <section className="card p-4 space-y-4" style={{ background: 'var(--bg)' }}>
        <h3 className="titulo font-extrabold text-lg flex items-center gap-2"><Calculator size={20} className="tinta-c" /> Quanto custa fazer</h3>
        {materiais.length === 0 ? (
          <div className="card suave p-4">
            <p>Primeiro cadastre os <b>materiais</b> que você compra (leite condensado, farinha, embalagens…) com o preço que pagou.</p>
            <button className="btn btn-p mt-3" onClick={() => { fecha(); vai('materiais') }}><Package size={18} /> Cadastrar materiais</button>
          </div>
        ) : (
          <>
            <Numero rotulo="Essa receita rende quantas unidades?" valor={p.rende} muda={(n) => set({ rende: Math.max(1, Math.round(n) || 1) })} dica="Ex.: uma panela de brigadeiro rende 25 docinhos. Um bolo rende 1." />
            <div>
              <label className="rot">O que vai na receita</label>
              <div className="space-y-2">
                {p.itens.map((it, k) => {
                  const m = materiais.find((x) => x.id === it.materialId)
                  return (
                    <div key={k} className="card p-3 flex flex-wrap items-end gap-2">
                      <select className="inp flex-1 min-w-40" value={it.materialId} onChange={(e) => set({ itens: p.itens.map((x, i) => (i === k ? { ...x, materialId: e.target.value } : x)) })}>
                        {materiais.map((mm) => <option key={mm.id} value={mm.id}>{mm.nome}</option>)}
                      </select>
                      <div className="w-32"><Numero rotulo="Quanto usa" sufixo={m ? unidadeBase(m.unidade) : ''} valor={it.qtd} muda={(n) => set({ itens: p.itens.map((x, i) => (i === k ? { ...x, qtd: n } : x)) })} /></div>
                      <div className="text-right min-w-20"><span className="muted text-sm">Custa</span><div className="font-bold tabular-nums">{dinheiro(m ? custoBase(m) * it.qtd : 0)}</div></div>
                      <button className="btn btn-g !px-3" onClick={() => set({ itens: p.itens.filter((_, i) => i !== k) })} aria-label="Tirar"><Trash2 size={18} /></button>
                    </div>
                  )
                })}
                <button className="btn btn-s w-full" onClick={() => set({ itens: [...p.itens, { materialId: materiais[0].id, qtd: 0 }] })}><Plus size={18} /> Adicionar ingrediente</button>
              </div>
            </div>
          </>
        )}
        <Numero rotulo="Embalagem de cada unidade" prefixo="R$" valor={p.embalagem} muda={(n) => set({ embalagem: n })} dica="Forminha, caixinha, sacola, etiqueta… quanto custa por unidade." />
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="card p-3"><span className="muted">Receita inteira</span><div className="font-extrabold text-base tabular-nums">{dinheiro(custoR)}</div></div>
          <div className="card p-3"><span className="muted">Cada unidade custa</span><div className="font-extrabold text-base tabular-nums">{dinheiro(custoU)}</div></div>
        </div>
      </section>

      <section className="card suave p-4 space-y-4">
        <h3 className="titulo font-extrabold text-lg flex items-center gap-2"><Lightbulb size={20} className="tinta-c" /> Preço de venda</h3>
        <Numero rotulo="Quanto você quer ganhar em cima do custo?" sufixo="%" valor={p.margem} muda={(n) => set({ margem: n })} dica="100% = vende pelo dobro do que custa. Doces costumam ficar entre 100% e 200%." />
        <div className="flex flex-wrap items-center gap-3">
          <div><span className="muted text-sm font-bold">Preço sugerido</span><div className="text-2xl font-extrabold tabular-nums">{dinheiro(sugerido)}</div></div>
          <button className="btn btn-p" onClick={() => set({ preco: Math.ceil(sugerido * 10) / 10 })} disabled={sugerido <= 0}>Usar esse preço</button>
        </div>
        <Numero rotulo="Preço que você cobra (cada unidade)" prefixo="R$" valor={p.preco} muda={(n) => set({ preco: n })} />
        {custoU > 0 && (
          <p className="font-bold" style={{ color: lucro >= 0 ? '#1d6a3f' : '#c62f2f' }}>
            {lucro >= 0 ? `Você ganha ${dinheiro(lucro)} em cada unidade.` : `Atenção: você perde ${dinheiro(-lucro)} em cada unidade!`}
            {p.rende > 1 && lucro > 0 && <span className="muted font-normal"> ({dinheiro(lucro * p.rende)} por receita)</span>}
          </p>
        )}
      </section>

      <section className="card p-4 space-y-4">
        <h3 className="titulo font-extrabold text-lg">No cardápio</h3>
        <div>
          <label className="rot">Como você vende</label>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(VENDE) as VendePor[]).map((v) => (
              <button key={v} type="button" className="chip" aria-pressed={p.vendePor === v} onClick={() => set({ vendePor: v })}>{VENDE[v].t}</button>
            ))}
          </div>
          {p.vendePor !== 'unidade' && p.preco > 0 && <p className="dica">Aparece no cardápio como <b>{precoTexto(p)}</b> ({dinheiro(p.preco)} cada × {VENDE[p.vendePor].fator}).</p>}
        </div>
        <div>
          <label className="rot">Selo (opcional)</label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="chip" aria-pressed={!p.selo} onClick={() => set({ selo: '' })}>Nenhum</button>
            {(Object.keys(SELOS) as Exclude<Selo, ''>[]).map((s) => (
              <button key={s} type="button" className="chip" aria-pressed={p.selo === s} onClick={() => set({ selo: s })}>
                <span className="size-2.5 rounded-full" style={{ background: SELOS[s].bg }} /> {SELOS[s].t}
              </button>
            ))}
          </div>
          <p className="dica">“Esgotado” continua aparecendo, mas a cliente não consegue pedir.</p>
        </div>
      </section>

      <label className="card p-4 flex items-center gap-3 cursor-pointer">
        <input type="checkbox" className="size-6 accent-[var(--c)]" checked={p.noCardapio} onChange={(e) => set({ noCardapio: e.target.checked })} />
        <span><b>Mostrar no cardápio</b><br /><span className="muted text-sm">Desmarque para esconder sem apagar.</span></span>
      </label>
    </Modal>
  )
}
