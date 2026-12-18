import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Minus, MessageCircle, Plus, ShoppingBag } from 'lucide-react'
import { Modal } from '../ui'
import type { Carrinho } from '../VisualCardapio'
import { Pagina, blocosDe } from '../blocos'
import { tituloSeo } from '../../api/_seo'
import { aplicarTema } from '../marca'
import { buscarCardapio, precoPacote, precoTexto, qtdTexto, tipoDe, type CardapioPublico } from '../online'
import { BotaoWhats } from '../sites'
import { dinheiro, hojeISO, linkWhats, somaDias } from '../util'

const CHAVE = (slug: string) => `fornada-carrinho-${slug}`

export default function Publico({ slug }: { slug: string }) {
  const [dados, setDados] = useState<CardapioPublico | null | 'carregando' | 'erro'>('carregando')
  const [qtds, setQtds] = useState<Record<string, number>>(() => {
    try { return JSON.parse(sessionStorage.getItem(CHAVE(slug)) || '{}') } catch { return {} }
  })
  const [aberto, setAberto] = useState(false)
  const [mais, setMais] = useState(false)
  const [nome, setNome] = useState('')
  const [data, setData] = useState('')
  const [obs, setObs] = useState('')
  const [entrega, setEntrega] = useState<'retirar' | 'entregar'>('retirar')

  useEffect(() => {
    buscarCardapio(slug).then((r) => {
      if (!r) { setDados(null); return }
      aplicarTema(r.dados.marca)
      document.title = tituloSeo(r.dados)
      setDados(r.dados)
    }).catch(() => setDados('erro'))
  }, [slug])

  useEffect(() => { sessionStorage.setItem(CHAVE(slug), JSON.stringify(qtds)) }, [qtds, slug])

  const carrinho: Carrinho = useMemo(() => ({
    qtd: (id) => qtds[id] ?? 0,
    muda: (id, d) => setQtds((q) => {
      const n = Math.max(0, (q[id] ?? 0) + d)
      const c = { ...q }
      if (n) c[id] = n; else delete c[id]
      return c
    }),
  }), [qtds])

  if (dados === 'carregando') return <div className="min-h-dvh grid place-items-center muted font-bold">Abrindo…</div>
  if (dados === 'erro') return <Aviso titulo="Sem conexão" texto="Não consegui abrir a página. Confira a internet e tente de novo." botao={<button className="btn btn-p" onClick={() => location.reload()}>Tentar de novo</button>} />
  if (!dados) return <Aviso titulo="Página não encontrada" texto="Esse link não existe ou foi tirado do ar. Confira o endereço com quem te mandou." botao={<a className="btn btn-s" href="/">Conhecer o Seu Forninho</a>} />

  const { marca, produtos } = dados
  const demo = slug === 'exemplo'
  const blocos = blocosDe(dados)
  const vendeAqui = blocos.some((b) => b.tipo === 'produtos' && b.pedidos)
  const aberta = vendeAqui && marca.aceitandoPedidos !== false
  const flutuante = dados.whatsFlutuante ?? tipoDe(dados) !== 'links'
  const entregaOk = marca.fazEntrega !== false
  const modo = entregaOk ? entrega : 'retirar'
  const taxa = modo === 'entregar' ? marca.taxaEntrega || 0 : 0
  const minimo = marca.pedidoMinimo || 0
  const dataMin = somaDias(hojeISO(), marca.antecedencia || 0)
  const itens = produtos.filter((p) => qtds[p.id] && p.selo !== 'esgotado').map((p) => ({ p, n: qtds[p.id] }))
  const subtotal = itens.reduce((s, { p, n }) => s + precoPacote(p) * n, 0)
  const total = subtotal + taxa
  const nItens = itens.reduce((s, { n }) => s + n, 0)
  const outros = produtos.filter((p) => !qtds[p.id] && p.selo !== 'esgotado')
  const abrirSacola = () => { setMais(false); setAberto(true) }
  const faltaMinimo = minimo > 0 && subtotal < minimo
  const dataCedo = !!data && data < dataMin

  const dataTxt = data ? data.split('-').reverse().join('/') : ''
  const mensagem = [
    `Olá, ${marca.nome}! Quero fazer um pedido:`,
    '',
    ...itens.map(({ p, n }) => `• ${qtdTexto(n, p.vendePor)} ${p.nome} — ${dinheiro(precoPacote(p) * n)}`),
    '',
    ...(taxa ? [`Entrega: ${dinheiro(taxa)}`] : []),
    `*Total: ${dinheiro(total)}*`,
    '',
    ...[nome && `Nome: ${nome}`, dataTxt && `Para: ${dataTxt}`, modo === 'retirar' ? 'Vou retirar' : 'Quero entrega', obs && `Obs.: ${obs}`].filter(Boolean),
    '',
    '_Pedido feito pelo cardápio seuforninho.com.br_',
  ].join('\n').trim()

  return (
    // A página vai de ponta a ponta e ocupa no mínimo a tela toda: o selo do fim fica
    // colado embaixo, sem margem. Com a barra "Ver pedido" aberta, o selo ganha folga
    // por baixo dela (em vez de um espaço vazio depois do selo).
    <div className="min-h-dvh flex flex-col" style={{ '--folga-fim': nItens ? 'calc(5.5rem + env(safe-area-inset-bottom))' : 'env(safe-area-inset-bottom)', background: 'var(--card)' } as React.CSSProperties}>
      {/* faixa do exemplo: de ponta a ponta na cor da marca, numa linha só (no celular, texto curto) */}
      {demo && (
        <a href="/" className="demo-faixa">
          <span className="sm:hidden">Cardápio de exemplo · <b>Crie o seu →</b></span>
          <span className="hidden sm:inline">Este é um cardápio de exemplo · <b>Crie o seu com o Seu Forninho →</b></span>
        </a>
      )}
      {vendeAqui && !aberta && (
        <div className="mx-auto w-full max-w-[40rem]">
          <div className="card m-3 p-4 text-center status-fazer">
            <b>No momento não estamos aceitando pedidos.</b>
            {marca.avisoFechado && <p className="text-sm mt-1">{marca.avisoFechado}</p>}
          </div>
        </div>
      )}
      <div className={tipoDe(dados) === 'links' ? 'casca-links' : 'contents'}>
        <Pagina dados={dados} blocos={blocos} carrinho={aberta ? carrinho : undefined} sacola={aberta ? { n: nItens, abrir: abrirSacola } : undefined} />
      </div>

      {flutuante && <BotaoWhats marca={marca} alto={aberta && nItens > 0} />}

      {aberta && nItens > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 p-3" style={{ paddingBottom: 'calc(.75rem + env(safe-area-inset-bottom))' }}>
          <button className="btn btn-p w-full max-w-[34rem] mx-auto !min-h-14 text-lg shadow-xl flex justify-between" onClick={abrirSacola}>
            <span className="flex items-center gap-2"><ShoppingBag size={22} /> Ver pedido ({nItens})</span>
            <span className="tabular-nums">{dinheiro(subtotal)}</span>
          </button>
        </div>
      )}

      {aberto && (
        <Modal
          titulo="Sua sacola"
          fecha={() => setAberto(false)}
          rodape={
            itens.length ? (
              faltaMinimo || dataCedo ? (
                <button className="btn btn-p w-full !min-h-13 text-lg" disabled><MessageCircle size={22} /> Pedir pelo WhatsApp</button>
              ) : (
                <a className="btn btn-p w-full !min-h-13 text-lg" href={linkWhats(marca.whatsapp, mensagem)} target="_blank" rel="noreferrer" onClick={(e) => { if (demo) { e.preventDefault(); alert("Este é um cardápio de exemplo. No seu cardápio, o pedido chega assim no seu WhatsApp:\n\n" + mensagem) } }}>
                  <MessageCircle size={22} /> Pedir pelo WhatsApp
                </a>
              )
            ) : undefined
          }
        >
          {itens.length === 0 && <p className="muted">Sua sacola está vazia. Escolha abaixo o que vai querer.</p>}
          <ul className="divide-y linha">
            {itens.map(({ p, n }) => (
              <li key={p.id} className="py-2.5 flex items-center gap-3">
                {p.foto && <img src={p.foto} alt="" className="size-12 rounded-[var(--r-sm)] object-cover shrink-0" />}
                <div className="flex-1 min-w-0">
                  <div className="font-bold leading-tight">{p.nome}</div>
                  <div className="muted text-sm">{qtdTexto(n, p.vendePor)} {dinheiro(precoPacote(p))} = <b className="tabular-nums">{dinheiro(precoPacote(p) * n)}</b></div>
                </div>
                <Qtd n={n} nome={p.nome} muda={(d) => carrinho.muda(p.id, d)} />
              </li>
            ))}
          </ul>
          {outros.length > 0 && (
            itens.length > 0 && !mais ? (
              <button className="btn btn-s w-full" onClick={() => setMais(true)}><Plus size={18} /> Adicionar mais coisas</button>
            ) : (
              <div className="rounded-[var(--r-sm)] p-3 space-y-1" style={{ background: 'var(--bg)' }}>
                {itens.length > 0 && <button className="flex w-full items-center justify-between font-extrabold text-sm py-1" onClick={() => setMais(false)}>Quer mais alguma coisa? <ChevronDown size={18} /></button>}
                <ul className="divide-y linha">
                  {outros.map((p) => (
                    <li key={p.id} className="py-2 flex items-center gap-3">
                      {p.foto && <img src={p.foto} alt="" className="size-10 rounded-[var(--r-sm)] object-cover shrink-0" />}
                      <div className="flex-1 min-w-0">
                        <div className="font-bold leading-tight text-[.95rem]">{p.nome}</div>
                        <div className="muted text-sm tabular-nums">{precoTexto(p)}</div>
                      </div>
                      <button className="btn btn-p !min-h-9 !px-3 text-sm" onClick={() => carrinho.muda(p.id, 1)} aria-label={`Adicionar ${p.nome}`}><Plus size={16} /> Pôr</button>
                    </li>
                  ))}
                </ul>
              </div>
            )
          )}
          {itens.length > 0 && (
            <>
              {taxa > 0 && <div className="flex justify-between"><span className="muted">Entrega</span><span className="tabular-nums">{dinheiro(taxa)}</span></div>}
              <div className="flex justify-between text-lg font-extrabold pt-1"><span>Total</span><span className="tabular-nums">{dinheiro(total)}</span></div>
              {faltaMinimo && <p className="text-sm font-bold" style={{ color: '#c62f2f' }}>O pedido mínimo é {dinheiro(minimo)}. Falta {dinheiro(minimo - subtotal)}.</p>}
              <div>
                <label className="rot" htmlFor="pn">Seu nome</label>
                <input id="pn" className="inp" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" />
              </div>
              <div>
                <label className="rot" htmlFor="pd">Pra quando? (opcional)</label>
                <input id="pd" type="date" className="inp" value={data} min={dataMin} onChange={(e) => setData(e.target.value)} />
                {(marca.antecedencia || 0) > 0 && <p className={dataCedo ? 'text-sm font-bold' : 'dica'} style={dataCedo ? { color: '#c62f2f' } : undefined}>Pedidos com pelo menos {marca.antecedencia} {marca.antecedencia === 1 ? 'dia' : 'dias'} de antecedência.</p>}
              </div>
              {entregaOk ? (
                <div className="flex gap-2">
                  <button className="chip flex-1 justify-center" aria-pressed={modo === 'retirar'} onClick={() => setEntrega('retirar')}>Vou retirar</button>
                  <button className="chip flex-1 justify-center" aria-pressed={modo === 'entregar'} onClick={() => setEntrega('entregar')}>Quero entrega{marca.taxaEntrega ? ` (+${dinheiro(marca.taxaEntrega)})` : ''}</button>
                </div>
              ) : (
                <p className="muted text-sm">Somente retirada{marca.endereco ? `: ${marca.endereco}` : '.'}</p>
              )}
              <div>
                <label className="rot" htmlFor="po">Observação (opcional)</label>
                <textarea id="po" className="inp" value={obs} onChange={(e) => setObs(e.target.value)} placeholder={modo === 'entregar' ? 'Seu endereço, sabor, horário…' : 'Sabor, horário, recado…'} />
              </div>
              <p className="muted text-sm">Ao tocar no botão, o WhatsApp abre com o pedido pronto. É só enviar.</p>
            </>
          )}
        </Modal>
      )}
    </div>
  )
}

/** – 3 + : muda a quantidade. No 1, o – vira "tirar" */
function Qtd({ n, nome, muda }: { n: number; nome: string; muda: (d: number) => void }) {
  return (
    <div className="sacola-qtd">
      <button onClick={() => muda(-1)} aria-label={n === 1 ? `Tirar ${nome}` : `Menos ${nome}`}><Minus size={16} /></button>
      <span aria-live="polite">{n}</span>
      <button onClick={() => muda(1)} aria-label={`Mais ${nome}`}><Plus size={16} /></button>
    </div>
  )
}

function Aviso({ titulo, texto, botao }: { titulo: string; texto: string; botao: React.ReactNode }) {
  return (
    <div className="min-h-dvh grid place-items-center p-6">
      <div className="card p-8 max-w-md text-center space-y-3">
        <h1 className="titulo text-2xl font-extrabold">{titulo}</h1>
        <p className="muted">{texto}</p>
        {botao}
      </div>
    </div>
  )
}
