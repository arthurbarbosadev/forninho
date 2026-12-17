import { useEffect, useMemo, useState } from 'react'
import { ClipboardList, MessageCircle, Minus, Pencil, Plus, Trash2, Check, ClipboardPaste } from 'lucide-react'
import { useEstado } from '../store'
import type { Encomenda, ItemEncomenda, StatusEncomenda } from '../tipos'
import { AreaTexto, Modal, Numero, Texto, Titulo, Vazio } from '../ui'
import { dataBonita, dinheiro, falta, hojeISO, linkWhats, totalEncomenda, uid } from '../util'
import { lerPedido } from '../pedido'

const STATUS: Record<StatusEncomenda, string> = { fazer: 'A fazer', pronto: 'Pronta', entregue: 'Entregue' }
const PROXIMO: Record<StatusEncomenda, StatusEncomenda> = { fazer: 'pronto', pronto: 'entregue', entregue: 'fazer' }

/** etiqueta de status que avança com um toque */
export function StatusBotao({ e, pequeno }: { e: Encomenda; pequeno?: boolean }) {
  const { muda } = useEstado()
  const avanca = () => muda((s) => ({ ...s, encomendas: s.encomendas.map((x) => (x.id === e.id ? { ...x, status: PROXIMO[x.status], sinal: PROXIMO[x.status] === 'entregue' && x.sinal < totalEncomenda(x) && confirm('Já recebeu o pagamento todo?') ? totalEncomenda(x) : x.sinal } : x)) }))
  return (
    <button onClick={avanca} title="Toque para mudar" className={`status-${e.status} rounded-full font-bold inline-flex items-center gap-1 ${pequeno ? 'text-xs px-2.5 py-1 mt-1' : 'text-sm px-3 py-1.5'}`}>
      {e.status === 'entregue' && <Check size={14} />} {STATUS[e.status]}
    </button>
  )
}

const nova = (): Encomenda => ({ id: uid(), cliente: '', telefone: '', data: hojeISO(), hora: '', itens: [], sinal: 0, status: 'fazer', obs: '' })

export default function Encomendas() {
  const { estado, muda } = useEstado()
  const [filtro, setFiltro] = useState<StatusEncomenda | 'abertas' | 'todas'>('abertas')
  const [editando, setEditando] = useState<Encomenda | null>(null)
  const [colando, setColando] = useState(false)

  useEffect(() => {
    if (sessionStorage.getItem('fornada-nova') === 'encomenda') { sessionStorage.removeItem('fornada-nova'); setEditando(nova()) }
  }, [])

  const lista = useMemo(() => {
    const l = estado.encomendas.filter((e) => (filtro === 'todas' ? true : filtro === 'abertas' ? e.status !== 'entregue' : e.status === filtro))
    l.sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora) * (filtro === 'entregue' || filtro === 'todas' ? -1 : 1))
    const grupos = new Map<string, Encomenda[]>()
    l.forEach((e) => grupos.set(e.data, [...(grupos.get(e.data) ?? []), e]))
    return [...grupos]
  }, [estado.encomendas, filtro])

  const salvar = (e: Encomenda) => {
    muda((s) => ({ ...s, encomendas: s.encomendas.some((x) => x.id === e.id) ? s.encomendas.map((x) => (x.id === e.id ? e : x)) : [...s.encomendas, e] }))
    setEditando(null)
  }
  const apagar = (id: string) => {
    if (!confirm('Apagar esta encomenda?')) return
    muda((s) => ({ ...s, encomendas: s.encomendas.filter((x) => x.id !== id) }))
    setEditando(null)
  }
  const conta = (f: typeof filtro) => estado.encomendas.filter((e) => (f === 'todas' ? true : f === 'abertas' ? e.status !== 'entregue' : e.status === f)).length

  return (
    <div>
      <Titulo titulo={estado.marca.rotulos.encomendas} sub="Anote os pedidos e acompanhe o que falta fazer e receber." acao={<div className="flex flex-wrap gap-2"><button className="btn btn-s" onClick={() => setColando(true)}><ClipboardPaste size={20} /> Colar pedido do WhatsApp</button><button className="btn btn-p" onClick={() => setEditando(nova())}><Plus size={20} /> Nova encomenda</button></div>} />

      <div className="flex gap-2 overflow-x-auto sem-barra pb-2 mb-4">
        {([['abertas', 'Em aberto'], ['fazer', 'A fazer'], ['pronto', 'Prontas'], ['entregue', 'Entregues'], ['todas', 'Todas']] as const).map(([v, t]) => (
          <button key={v} className="chip shrink-0" aria-pressed={filtro === v} onClick={() => setFiltro(v)}>{t} <span className="opacity-70">{conta(v)}</span></button>
        ))}
      </div>

      {lista.length === 0 ? (
        <Vazio icone={ClipboardList} titulo="Nenhuma encomenda aqui" texto="Quando alguém fizer um pedido, toque em “Nova encomenda” e anote tudo: quem pediu, o quê, e pra quando." acao={<button className="btn btn-p mt-2" onClick={() => setEditando(nova())}><Plus size={20} /> Nova encomenda</button>} />
      ) : (
        <div className="space-y-6">
          {lista.map(([data, itens]) => (
            <section key={data}>
              <h2 className="titulo font-extrabold text-lg mb-2" style={{ color: data < hojeISO() && filtro !== 'entregue' ? '#c62f2f' : undefined }}>
                {dataBonita(data)} {data < hojeISO() && itens.some((e) => e.status !== 'entregue') && <span className="text-sm">(atrasada)</span>}
              </h2>
              <div className="grid md:grid-cols-2 gap-3">
                {itens.map((e) => {
                  const tot = totalEncomenda(e)
                  const f = falta(e)
                  return (
                    <article key={e.id} className="card p-4 flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-extrabold text-lg truncate">{e.cliente || 'Sem nome'}</div>
                          <div className="muted text-sm">{e.hora ? `às ${e.hora}` : 'sem horário'}{e.telefone ? ` · ${e.telefone}` : ''}</div>
                        </div>
                        <StatusBotao e={e} />
                      </div>
                      <ul className="text-[.95rem] space-y-0.5">
                        {e.itens.map((i, k) => <li key={k} className="flex justify-between gap-2"><span><b>{i.qtd}×</b> {i.nome}</span><span className="muted tabular-nums">{dinheiro(i.qtd * i.preco)}</span></li>)}
                      </ul>
                      {e.obs && <p className="text-sm suave rounded-lg px-3 py-2">{e.obs}</p>}
                      <div className="flex items-end justify-between gap-2 border-t linha pt-3">
                        <div>
                          <div className="font-extrabold text-lg tabular-nums">{dinheiro(tot)}</div>
                          <div className="text-sm font-bold" style={{ color: f > 0 ? '#b45309' : '#1d6a3f' }}>{f > 0 ? `Falta receber ${dinheiro(f)}` : 'Tudo pago'}</div>
                        </div>
                        <div className="flex gap-2">
                          {e.telefone && (
                            <a className="btn btn-s !px-3" href={linkWhats(e.telefone, `Olá, ${e.cliente.split(' ')[0]}! Sua encomenda de ${estado.marca.nome} ${e.status === 'pronto' ? 'está prontinha' : 'está confirmada'}. 😊`)} target="_blank" rel="noreferrer" aria-label="Mandar mensagem no WhatsApp">
                              <MessageCircle size={20} />
                            </a>
                          )}
                          <button className="btn btn-g !px-3" onClick={() => setEditando(structuredClone(e))} aria-label="Editar"><Pencil size={19} /></button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {editando && <EditarEncomenda inicial={editando} salvar={salvar} apagar={estado.encomendas.some((x) => x.id === editando.id) ? () => apagar(editando.id) : undefined} fecha={() => setEditando(null)} />}
      {colando && <ColarPedido fecha={() => setColando(false)} pronto={(e) => { setColando(false); setEditando(e) }} />}
    </div>
  )
}

function EditarEncomenda({ inicial, salvar, apagar, fecha }: { inicial: Encomenda; salvar: (e: Encomenda) => void; apagar?: () => void; fecha: () => void }) {
  const { estado } = useEstado()
  const [e, setE] = useState(inicial)
  const set = (p: Partial<Encomenda>) => setE((x) => ({ ...x, ...p }))
  const setItem = (k: number, p: Partial<ItemEncomenda>) => set({ itens: e.itens.map((it, i) => (i === k ? { ...it, ...p } : it)) })
  const addProduto = (id: string) => {
    if (id === '__outro') return set({ itens: [...e.itens, { produtoId: null, nome: '', qtd: 1, preco: 0 }] })
    const p = estado.produtos.find((x) => x.id === id)
    if (!p) return
    const ja = e.itens.findIndex((i) => i.produtoId === id)
    if (ja >= 0) return setItem(ja, { qtd: e.itens[ja].qtd + 1 })
    set({ itens: [...e.itens, { produtoId: p.id, nome: p.nome, qtd: p.rende >= 20 ? 25 : 1, preco: p.preco }] })
  }
  const tot = totalEncomenda(e)

  return (
    <Modal titulo={apagar ? 'Editar encomenda' : 'Nova encomenda'} fecha={fecha} rodape={
      <>
        {apagar && <button className="btn btn-perigo mr-auto" onClick={apagar}><Trash2 size={18} /> <span className="txt">Apagar</span></button>}
        <button className="btn btn-g" onClick={fecha}>Cancelar</button>
        <button className="btn btn-p" onClick={() => salvar(e)} disabled={!e.cliente.trim() && e.itens.length === 0}><Check size={20} /> Salvar</button>
      </>
    }>
      <div className="grid sm:grid-cols-2 gap-4">
        <Texto rotulo="Quem pediu" valor={e.cliente} muda={(v) => set({ cliente: v })} placeholder="Nome da cliente" autoFocus />
        <Texto rotulo="WhatsApp (opcional)" valor={e.telefone} muda={(v) => set({ telefone: v })} placeholder="(11) 90000-0000" inputMode="tel" />
        <Texto rotulo="Data da entrega" type="date" valor={e.data} muda={(v) => set({ data: v })} />
        <Texto rotulo="Horário (opcional)" type="time" valor={e.hora} muda={(v) => set({ hora: v })} />
      </div>

      <div>
        <label className="rot">O que foi pedido</label>
        <div className="space-y-2">
          {e.itens.map((it, k) => (
            <div key={k} className="card p-3 space-y-2">
              <div className="flex gap-2">
                <input className="inp flex-1" value={it.nome} placeholder="Nome do item" onChange={(x) => setItem(k, { nome: x.target.value })} />
                <button className="btn btn-g !px-3" onClick={() => set({ itens: e.itens.filter((_, i) => i !== k) })} aria-label="Tirar item"><Trash2 size={18} /></button>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <span className="rot">Quantidade</span>
                  <div className="flex items-center gap-1">
                    <button className="btn btn-s !px-3" onClick={() => setItem(k, { qtd: Math.max(1, it.qtd - (it.qtd > 10 ? 5 : 1)) })} aria-label="Menos"><Minus size={18} /></button>
                    <input className="inp !w-20 text-center font-bold" inputMode="numeric" value={it.qtd || ''} onChange={(x) => setItem(k, { qtd: Math.max(0, parseInt(x.target.value.replace(/\D/g, '')) || 0) })} />
                    <button className="btn btn-s !px-3" onClick={() => setItem(k, { qtd: it.qtd + (it.qtd >= 10 ? 5 : 1) })} aria-label="Mais"><Plus size={18} /></button>
                  </div>
                </div>
                <div className="w-36"><Numero rotulo="Preço de cada" prefixo="R$" valor={it.preco} muda={(n) => setItem(k, { preco: n })} /></div>
                <div className="ml-auto text-right"><span className="muted text-sm">Subtotal</span><div className="font-extrabold tabular-nums">{dinheiro(it.qtd * it.preco)}</div></div>
              </div>
            </div>
          ))}
          <select className="inp" value="" onChange={(x) => addProduto(x.target.value)}>
            <option value="">+ Adicionar item…</option>
            {estado.produtos.map((p) => <option key={p.id} value={p.id}>{p.nome} ({dinheiro(p.preco)})</option>)}
            <option value="__outro">Outro item (digitar)</option>
          </select>
        </div>
      </div>

      <div className="card suave p-4 space-y-3">
        <div className="flex justify-between gap-3">
          <div><span className="muted text-sm font-bold">Total</span><div className="text-2xl font-extrabold tabular-nums">{dinheiro(tot)}</div></div>
          <div className="text-right"><span className="muted text-sm font-bold">Falta receber</span><div className="text-2xl font-extrabold tabular-nums" style={{ color: tot - e.sinal > 0 ? '#b45309' : '#1d6a3f' }}>{dinheiro(Math.max(0, tot - e.sinal))}</div></div>
        </div>
        <div className="flex items-end gap-2">
          <div className="flex-1"><Numero rotulo="Já recebi (sinal ou pagamento)" prefixo="R$" valor={e.sinal} muda={(n) => set({ sinal: n })} /></div>
          <button className="btn btn-g" style={{ background: 'var(--card)' }} onClick={() => set({ sinal: tot })}>Recebi tudo</button>
        </div>
      </div>

      <div>
        <label className="rot">Situação</label>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(STATUS) as StatusEncomenda[]).map((s) => <button key={s} className="chip !py-2 !px-4 !text-base" aria-pressed={e.status === s} onClick={() => set({ status: s })}>{STATUS[s]}</button>)}
        </div>
      </div>
      <AreaTexto rotulo="Observações" valor={e.obs} muda={(v) => set({ obs: v })} placeholder="Ex.: tema da festa, sabor, endereço de entrega…" />
    </Modal>
  )
}

/** cola a mensagem que chegou do cardápio online e vira encomenda */
function ColarPedido({ fecha, pronto }: { fecha: () => void; pronto: (e: Encomenda) => void }) {
  const { estado } = useEstado()
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const ler = (t = texto) => {
    const e = lerPedido(t, estado.produtos)
    if (e) pronto(e)
    else setErro('Não encontrei os itens do pedido nesse texto. Copie a mensagem inteira que a cliente mandou pelo cardápio.')
  }
  const doCopiado = async () => {
    try { const t = await navigator.clipboard.readText(); setTexto(t); ler(t) } catch { setErro('Não consegui ler o que está copiado. Segure no campo abaixo e toque em "Colar".') }
  }
  return (
    <Modal titulo="Colar pedido do WhatsApp" fecha={fecha} rodape={<><button className="btn btn-g" onClick={fecha}>Cancelar</button><button className="btn btn-p" onClick={() => ler()} disabled={!texto.trim()}><Check size={20} /> Criar encomenda</button></>}>
      <ol className="muted text-sm list-decimal pl-5 space-y-1">
        <li>No WhatsApp, segure em cima da mensagem do pedido e toque em <b>Copiar</b>.</li>
        <li>Volte aqui e toque no botão abaixo.</li>
      </ol>
      <button className="btn btn-s w-full" onClick={doCopiado}><ClipboardPaste size={20} /> Usar o que copiei</button>
      <AreaTexto rotulo="Ou cole aqui" valor={texto} muda={(v) => { setTexto(v); setErro('') }} placeholder="Olá! Quero fazer um pedido:…" />
      {erro && <p className="text-sm font-bold" style={{ color: '#c62f2f' }}>{erro}</p>}
      <p className="dica">Funciona com os pedidos feitos pelo seu cardápio online. Você confere tudo antes de salvar e pode colocar o telefone da cliente.</p>
    </Modal>
  )
}
