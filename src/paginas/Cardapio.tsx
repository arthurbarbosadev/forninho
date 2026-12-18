import { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, closestCenter, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, type CollisionDetection, type DragEndEvent, type DragOverEvent, type DragStartEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowLeft, AtSign, Image as ImageIcon, Check, ChevronRight, CircleAlert, Copy, CopyPlus, Download, ExternalLink, Eye, EyeOff, Globe, GripVertical, Layers, Lock, MapPin, Megaphone, MessageCircle, Monitor, Palette, Pencil, Phone, Plus, QrCode, RefreshCw, Search, Smartphone, Trash2 } from 'lucide-react'
import { useEstado } from '../store'
import { ICONE_TIPO, temaNoPedaco } from '../marca'
import { Foto, Modal, Titulo } from '../ui'
import { BotaoWhats, ICONE_SITE, IconeWhats } from '../sites'
import { BLOCOS, ORDEM_BIBLIOTECA, Pagina, resumoBloco } from '../blocos'
import { EdContato, EdCores, EdFormato, EdLetras, EdPedidos, EdTextos, type AlvoEstilo } from './editores'
import { Chave, EdBloco } from './editoresBlocos'
import { AbaGoogle } from './SeoSite'
import { MAX_SITES, TIPOS_SITE, UNICOS, arrumaBlocos, menuAutomatico, novoBloco, novoSite, temaDe } from '../presets'
import { SLUG_OK, assinatura, enderecoLivre, linkPublico, montarPublicacao, novoToken, SELOS, precoTexto, publicar, recorte, slugDe, tirarDoAr } from '../online'
import type { Bloco, Site, TemaSite, TipoBloco, TipoSite } from '../tipos'
import { uid } from '../util'
import type { Vai } from '../App'

function useSites() {
  const { estado, muda } = useEstado()
  const mudaSite = (id: string, p: Partial<Site>) => muda((e) => ({ ...e, sites: e.sites.map((s) => (s.id === id ? { ...s, ...p } : s)) }))
  return { sites: estado.sites, mudaSite, muda }
}

export default function Cardapio({ vai }: { vai: Vai }) {
  const { estado } = useEstado()
  const { sites, muda } = useSites()
  const { marca } = estado
  const [atualId, setAtualId] = useState(() => sessionStorage.getItem('fornada-site') ?? sites[0].id)
  const site = sites.find((s) => s.id === atualId) ?? sites[0]
  useEffect(() => { sessionStorage.setItem('fornada-site', site.id) }, [site.id])
  const [criando, setCriando] = useState(false)

  const criar = (tipo: TipoSite) => {
    const novo = novoSite(tipo, sites, marca)
    muda((e) => ({ ...e, sites: [...e.sites, novo].slice(0, MAX_SITES) }))
    setAtualId(novo.id)
    setCriando(false)
  }

  return (
    <div>
      <Titulo titulo={marca.rotulos.cardapio} sub={`Você pode ter até ${MAX_SITES} sites: um cardápio pra pedidos, uma página de links pro Instagram, uma vitrine da sua loja.`} />

      {/* os sites */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6" role="tablist" aria-label="Seus sites">
        {sites.map((s, i) => {
          const I = ICONE_SITE[s.tipo]
          const sel = s.id === site.id
          return (
            <button key={s.id} role="tab" aria-selected={sel} className="site-aba" onClick={() => setAtualId(s.id)}>
              <span className="site-aba-icone"><I size={20} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[.7rem] font-extrabold uppercase tracking-wider muted">Site {i + 1} · {TIPOS_SITE[s.tipo].nome}</span>
                <span className="block font-extrabold truncate">{s.nome}</span>
              </span>
              <span className={`site-aba-status ${s.pub ? 'no-ar' : ''}`}>{s.pub ? <><span className="no-ar-ponto" /> No ar</> : 'Rascunho'}</span>
            </button>
          )
        })}
        {sites.length < MAX_SITES && (
          <button className="site-aba novo" onClick={() => setCriando(true)}>
            <span className="site-aba-icone"><Plus size={20} /></span>
            <span className="min-w-0 flex-1 text-left">
              <span className="block font-extrabold">Criar outro site</span>
              <span className="block muted text-xs">Você ainda pode criar {MAX_SITES - sites.length}</span>
            </span>
          </button>
        )}
      </div>

      <EditorSite key={site.id} site={site} numero={sites.indexOf(site) + 1} vai={vai} />

      {criando && <NovoSite fecha={() => setCriando(false)} criar={criar} />}
    </div>
  )
}

/* ---------- escolher o tipo do site novo ---------- */

function NovoSite({ fecha, criar }: { fecha: () => void; criar: (t: TipoSite) => void }) {
  return (
    <Modal titulo="Que site você quer criar?" fecha={fecha}>
      <div className="grid gap-3">
        {(Object.keys(TIPOS_SITE) as TipoSite[]).map((t) => (
          <button key={t} className="tipo-site" onClick={() => criar(t)}>
            <Miniatura tipo={t} />
            <span className="flex-1 min-w-0 text-left">
              <span className="block titulo font-extrabold text-lg">{TIPOS_SITE[t].nome}</span>
              <span className="block muted text-sm mt-0.5">{TIPOS_SITE[t].desc}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="dica">Cada site tem a sua logo e as suas cores. O contato e os produtos são os mesmos em todos.</p>
    </Modal>
  )
}

/** desenho pequeno de como cada tipo de site fica */
function Miniatura({ tipo }: { tipo: TipoSite }) {
  return (
    <span className="mini" aria-hidden>
      {tipo === 'cardapio' && <>
        <span className="mini-capa" />
        <span className="mini-bola" style={{ marginTop: -9 }} />
        {[0, 1, 2, 3].map((i) => <span key={i} className="mini-linha"><span /><i /><b /></span>)}
      </>}
      {tipo === 'links' && <>
        <span className="mini-bola" style={{ marginTop: 10, width: 20, height: 20 }} />
        <span className="mini-texto" />
        {[0, 1, 2, 3].map((i) => <span key={i} className={`mini-botao ${i === 0 ? 'cheio' : ''}`} />)}
      </>}
      {tipo === 'vitrine' && <>
        <span className="mini-capa escura"><span className="mini-texto claro" /><span className="mini-pilula" /></span>
        <span className="mini-grade">{[0, 1, 2, 3].map((i) => <span key={i} />)}</span>
      </>}
    </span>
  )
}

/* ---------- editor de um site ---------- */

type Aba = 'blocos' | 'estilo' | 'contato' | 'google'
const fixo = (b: Bloco) => b.tipo === 'cabecalho' || b.tipo === 'rodape'
const idBloco = (id: string | number) => String(id).slice(2)

/** se o ponteiro está em cima de algo, usa isso; senão, o mais perto */
const colisao: CollisionDetection = (args) => {
  const p = pointerWithin(args)
  return p.length ? p : closestCenter(args)
}

function EditorSite({ site, numero, vai }: { site: Site; numero: number; vai: Vai }) {
  const { estado, muda } = useEstado()
  const { mudaSite } = useSites()
  const { marca } = estado
  const [aba, setAba] = useState<Aba>('blocos')
  const [selId, setSelId] = useState<string | null>(null)
  const [arrastando, setArrastando] = useState<string | null>(null)
  const [sobre, setSobre] = useState<string | null>(null)
  const [capturando, setCapturando] = useState(false)
  const [modo, setModo] = useState<'celular' | 'pc'>(() => (sessionStorage.getItem('fornada-previa') === 'pc' ? 'pc' : 'celular'))
  const trocaModo = (m: 'celular' | 'pc') => { setModo(m); sessionStorage.setItem('fornada-previa', m) }
  // a imagem do cardápio sempre sai no formato do celular
  const noPc = modo === 'pc' && !capturando
  const painel = useRef<HTMLDivElement>(null)
  const ref = useRef<HTMLDivElement>(null)
  const dados = useMemo(() => recorte(estado, site, true), [estado, site])
  const blocos = site.blocos
  const sel = blocos.find((b) => b.id === selId) ?? null

  const setBlocos = (f: (b: Bloco[]) => Bloco[]) => muda((e) => ({ ...e, sites: e.sites.map((s) => (s.id === site.id ? { ...s, blocos: arrumaBlocos(f(s.blocos)) } : s)) }))
  const abrir = (id: string, rolarPainel = false) => {
    setAba('blocos'); setSelId(id)
    if (rolarPainel && window.innerWidth < 1024) painel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    if (!rolarPainel && window.innerWidth >= 1024) requestAnimationFrame(() => document.getElementById(`b-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
  }
  const criar = (tipo: TipoBloco, antes?: number) => {
    if (UNICOS.includes(tipo) && blocos.some((b) => b.tipo === tipo)) return
    let novo = novoBloco(tipo, { marca, sites: estado.sites })
    if (novo.tipo === 'cabecalho') novo = { ...novo, menu: menuAutomatico(blocos) }
    setBlocos((b) => {
      const rod = b.findIndex((x) => x.tipo === 'rodape')
      const i = antes ?? (rod >= 0 ? rod : b.length)
      return [...b.slice(0, i), novo, ...b.slice(i)]
    })
    abrir(novo.id)
  }
  const apagar = (b: Bloco) => {
    if (!confirm(`Tirar o bloco "${BLOCOS[b.tipo].nome}" da página?`)) return
    setBlocos((l) => l.filter((x) => x.id !== b.id))
    setSelId(null)
  }
  const duplicar = (b: Bloco) => {
    const copia = { ...structuredClone(b), id: uid() }
    setBlocos((l) => { const i = l.findIndex((x) => x.id === b.id); return [...l.slice(0, i + 1), copia, ...l.slice(i + 1)] })
    abrir(copia.id)
  }

  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const posicao = (overId: string) => (overId === 'fim' ? (blocos.findIndex((b) => b.tipo === 'rodape') + 1 || blocos.length + 1) - 1 : blocos.findIndex((b) => b.id === idBloco(overId)))
  const fimArrasto = ({ active, over }: DragEndEvent) => {
    setArrastando(null); setSobre(null)
    if (!over) return
    const a = String(active.id), o = String(over.id)
    const para = posicao(o)
    if (para < 0) return
    if (a.startsWith('n:')) { criar(a.slice(2) as TipoBloco, para); return }
    const de = blocos.findIndex((b) => b.id === idBloco(a))
    if (de < 0 || de === para) return
    setBlocos((l) => arrayMove(l, de, Math.min(para, l.length - 1)))
  }
  const novoArrastado = arrastando?.startsWith('n:') ? (arrastando.slice(2) as TipoBloco) : null
  const blocoArrastado = arrastando && !novoArrastado ? blocos.find((b) => b.id === idBloco(arrastando)) : undefined
  const inserindoAntes = (id: string) => !!novoArrastado && sobre !== null && idBloco(sobre) === id

  const mudaTema = (p: Partial<TemaSite>) => muda((e) => ({ ...e, sites: e.sites.map((s) => (s.id === site.id ? { ...s, tema: { ...s.tema, ...p } } : s)) }))
  const alvo: AlvoEstilo = { v: site.tema, set: mudaTema }
  const tema = temaNoPedaco(site.tema)

  const preparar = async () => {
    setCapturando(true)
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    return () => setCapturando(false)
  }

  return (
    <DndContext
      sensors={sensores}
      collisionDetection={colisao}
      onDragStart={({ active }: DragStartEvent) => setArrastando(String(active.id))}
      onDragOver={({ over }: DragOverEvent) => setSobre(over ? String(over.id) : null)}
      onDragEnd={fimArrasto}
      onDragCancel={() => { setArrastando(null); setSobre(null) }}
    >
      <PainelSite site={site} numero={numero} vai={vai} />

      <div className={`lg:grid ${noPc ? 'lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]' : 'lg:grid-cols-[minmax(0,1fr)_25rem] xl:grid-cols-[minmax(0,1fr)_27rem]'} lg:gap-8 items-start`}>
        <div className="space-y-5 mb-6 min-w-0">
          <section ref={painel} className="card overflow-hidden scroll-mt-20">
            <div className="flex border-b linha" role="tablist" style={{ background: 'color-mix(in oklab, var(--bg) 55%, var(--card))' }}>
              {([['blocos', 'Blocos', Layers], ['estilo', 'Estilo', Palette], ['contato', 'Contato', Phone], ['google', 'Google', Search]] as const).map(([v, t, I]) => (
                <button key={v} role="tab" aria-selected={aba === v} className="ed-aba" onClick={() => { setAba(v); if (v !== 'blocos') setSelId(null) }}><I size={17} /> {t}</button>
              ))}
            </div>

            {aba === 'blocos' && !sel && (
              <div className="p-4 sm:p-5 space-y-6">
                <div>
                  <h2 className="titulo text-lg font-extrabold">Sua página, de cima pra baixo</h2>
                  <p className="muted text-sm mt-0.5">Arraste pelo <GripVertical size={14} className="inline -mt-0.5" /> pra mudar a ordem. Toque num bloco pra editar.</p>
                </div>
                <SortableContext items={blocos.map((b) => `l:${b.id}`)} strategy={verticalListSortingStrategy}>
                  <ul className="space-y-2">
                    {blocos.map((b) => (
                      <ItemBloco key={b.id} b={b} inserir={inserindoAntes(b.id)} abrir={() => abrir(b.id)} ocultar={() => setBlocos((l) => l.map((x) => (x.id === b.id ? { ...x, oculto: !x.oculto } : x)))} />
                    ))}
                    <FimDaLista ativo={!!novoArrastado && sobre === 'fim'} />
                  </ul>
                </SortableContext>

                <div>
                  <h3 className="font-extrabold flex items-center gap-2"><Plus size={18} className="tinta-c" /> Adicionar bloco</h3>
                  <p className="muted text-sm mt-0.5 mb-3">Toque pra pôr no fim, ou arraste até o lugar certo (na lista ou na prévia do celular).</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {ORDEM_BIBLIOTECA.map((t) => {
                      const ja = UNICOS.includes(t) && blocos.some((b) => b.tipo === t)
                      return <Peca key={t} tipo={t} desabilitado={ja} adicionar={() => criar(t)} />
                    })}
                  </div>
                </div>
              </div>
            )}

            {aba === 'blocos' && sel && (
              <div>
                <div className="flex items-center gap-2 px-3 py-2.5 border-b linha">
                  <button className="btn btn-g !min-h-9 !px-2.5 text-sm" onClick={() => setSelId(null)}><ArrowLeft size={17} /> Blocos</button>
                  <span className="flex-1 min-w-0 font-extrabold flex items-center gap-2 truncate">{(() => { const I = BLOCOS[sel.tipo].I; return <I size={18} className="tinta-c shrink-0" /> })()} {BLOCOS[sel.tipo].nome}</span>
                  <button className="ed-seta !w-9 !h-9" onClick={() => setBlocos((l) => l.map((x) => (x.id === sel.id ? { ...x, oculto: !x.oculto } : x)))} title={sel.oculto ? 'Mostrar na página' : 'Esconder da página'} aria-label={sel.oculto ? 'Mostrar na página' : 'Esconder da página'}>{sel.oculto ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                  {!UNICOS.includes(sel.tipo) && <button className="ed-seta !w-9 !h-9" onClick={() => duplicar(sel)} title="Duplicar" aria-label="Duplicar bloco"><CopyPlus size={16} /></button>}
                  <button className="ed-seta !w-9 !h-9" onClick={() => apagar(sel)} title="Tirar da página" aria-label="Tirar bloco da página"><Trash2 size={16} /></button>
                </div>
                {sel.oculto && <p className="status-fazer text-sm font-bold px-5 py-2.5 flex items-center gap-2"><EyeOff size={15} /> Escondido: não aparece no site até você mostrar de novo.</p>}
                <div className="p-5"><EdBloco b={sel} site={site} vai={vai} /></div>
              </div>
            )}

            {aba === 'estilo' && (
              <div className="p-5 space-y-8">
                <div className="rounded-[var(--r-sm)] p-4 flex gap-3 items-start" style={{ background: 'var(--bg)' }}>
                  <Palette size={20} className="tinta-c shrink-0 mt-0.5" />
                  <div className="text-sm space-y-2.5">
                    <p><b>Este estilo é só deste site.</b> As cores do painel ficam em {marca.rotulos.personalizar} e não mudam aqui.</p>
                    <div className="flex flex-wrap gap-2">
                      <button className="btn btn-g !min-h-9 text-sm" onClick={() => mudaTema(temaDe(marca))}>Usar as cores do painel</button>
                      {estado.sites.filter((s) => s.id !== site.id).map((s) => <button key={s.id} className="btn btn-g !min-h-9 text-sm" onClick={() => mudaTema(s.tema)}><span className="size-4 rounded-full" style={{ background: s.tema.cor }} /> Copiar de “{s.nome}”</button>)}
                    </div>
                  </div>
                </div>
                <div className="space-y-4"><h3 className="font-extrabold">Cores</h3><EdCores alvo={alvo} /></div>
                <div className="space-y-4"><h3 className="font-extrabold">Letras</h3><EdLetras alvo={alvo} /></div>
                <div className="space-y-4"><h3 className="font-extrabold">Cantos</h3><EdFormato alvo={alvo} /></div>
                <div className="space-y-2 border-t linha pt-5">
                  <h3 className="font-extrabold">Botão do WhatsApp</h3>
                  <Chave rotulo="Botão redondo no canto da tela" dica="Fica sempre à mão enquanto a cliente olha o site." valor={site.whatsFlutuante} muda={(v) => mudaSite(site.id, { whatsFlutuante: v })} />
                </div>
                <div className="space-y-4 border-t linha pt-5">
                  <h3 className="font-extrabold">Logo deste site</h3>
                  <Foto rotulo="Logo" valor={site.logo} muda={(v) => mudaSite(site.id, { logo: v })} redondo max={640} dica="Só deste site. O logo do painel fica em Personalizar." />
                  {marca.logo && marca.logo !== site.logo && <button className="btn btn-g !min-h-9 text-sm" onClick={() => mudaSite(site.id, { logo: marca.logo })}>Usar o logo do painel</button>}
                </div>
                <div className="space-y-4 border-t linha pt-5"><h3 className="font-extrabold">Nome e frase <span className="muted font-bold text-sm">(iguais em todos os sites)</span></h3><EdTextos /></div>
              </div>
            )}

            {aba === 'google' && (
              <AbaGoogle site={site} dados={dados} acoes={{
                aba: (a) => setAba(a),
                bloco: (t) => { const b = blocos.find((x) => x.tipo === t); if (b) abrir(b.id, true); else criar(t) },
                vai,
              }} />
            )}

            {aba === 'contato' && (
              <div className="p-5 space-y-8">
                <div className="space-y-4"><h3 className="font-extrabold">Contato e redes</h3><EdContato /></div>
                <div className="space-y-4"><h3 className="font-extrabold">Pedidos pelo site</h3><EdPedidos /></div>
              </div>
            )}
          </section>

          {site.tipo === 'cardapio' ? <DivulgarCardapio site={site} previa={ref} preparar={preparar} /> : <OndeUsar tipo={site.tipo} />}
        </div>

        {/* prévia: celular ou computador */}
        <div className="lg:sticky lg:top-6 min-w-0">
          <div className="flex items-center justify-center gap-3 mb-3 flex-wrap">
            <p className="muted text-sm font-bold flex items-center gap-1.5"><Eye size={16} /> Assim as clientes veem</p>
            <div className="previa-modos" role="group" aria-label="Ver a prévia como">
              <button aria-pressed={modo === 'celular'} onClick={() => trocaModo('celular')} title="Ver no celular"><Smartphone size={15} /> Celular</button>
              <button aria-pressed={modo === 'pc'} onClick={() => trocaModo('pc')} title="Ver no computador"><Monitor size={15} /> Computador</button>
            </div>
          </div>
          {(() => {
            const pagina = (
              <SortableContext items={(dados.blocos ?? []).map((b) => `p:${b.id}`)} strategy={verticalListSortingStrategy}>
                <Pagina
                  ref={ref}
                  dados={dados}
                  blocos={dados.blocos}
                  previa
                  vazio={<div><button className="btn btn-s mt-3" onClick={() => vai('produtos')}>Cadastrar produtos</button></div>}
                  envolver={capturando ? undefined : (b, conteudo) => <BlocoNaPrevia b={b} sel={b.id === selId} inserir={inserindoAntes(b.id)} abrir={() => abrir(b.id, true)}>{conteudo}</BlocoNaPrevia>}
                  depois={capturando ? undefined : <FimDaPrevia ativo={!!novoArrastado && sobre === 'fim'} />}
                />
              </SortableContext>
            )
            const whats = site.whatsFlutuante ? <BotaoWhats marca={dados.marca} previa /> : null
            return noPc ? (
              <TelaPc links={site.tipo === 'links'} tema={tema} recebendo={!!novoArrastado} endereco={site.pub ? linkPublico(site.pub.slug).replace(/^https?:\/\//, '') : 'seu-site'} whats={whats}>{pagina}</TelaPc>
            ) : (
              <div {...tema} className={`celular ${tema.className} ${novoArrastado ? 'recebendo' : ''}`}>
                <div className="celular-tela">{pagina}</div>
                {whats}
              </div>
            )
          })()}
          <p className="muted text-xs text-center mt-3">Toque num bloco pra editar. Segure e arraste pra mudar de lugar.</p>
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {novoArrastado ? <Fantasma tipo={novoArrastado} /> : blocoArrastado ? <Fantasma tipo={blocoArrastado.tipo} /> : null}
      </DragOverlay>
    </DndContext>
  )
}

/** largura de computador que a prévia simula (a página é desenhada nesse tamanho e reduzida pra caber) */
const LARGURA_PC = 1280

/** prévia no computador: janela de navegador com a página em tamanho real de computador, reduzida */
function TelaPc({ links, tema, recebendo, endereco, whats, children }: { links: boolean; tema: ReturnType<typeof temaNoPedaco>; recebendo: boolean; endereco: string; whats: React.ReactNode; children: React.ReactNode }) {
  const tela = useRef<HTMLDivElement>(null)
  const [medida, setMedida] = useState({ z: 0.4, h: 0 })
  useEffect(() => {
    const el = tela.current
    if (!el) return
    const mede = () => setMedida({ z: el.clientWidth / LARGURA_PC, h: el.clientHeight })
    mede()
    const ro = new ResizeObserver(mede)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div {...tema} className={`pc ${tema.className} ${recebendo ? 'recebendo' : ''}`}>
      <div className="pc-barra" aria-hidden><i /><i /><i /><span>{endereco}</span></div>
      <div ref={tela} className="pc-tela">
        <div className="pc-pagina" style={{ width: LARGURA_PC, zoom: medida.z, minHeight: medida.h ? medida.h / medida.z : undefined }}>{links ? <div className="casca-links">{children}</div> : children}</div>
      </div>
      {whats && <div style={{ zoom: Math.max(medida.z * 1.6, 0.55) }}>{whats}</div>}
    </div>
  )
}

function Fantasma({ tipo }: { tipo: TipoBloco }) {
  const { I, nome } = BLOCOS[tipo]
  return <div className="fantasma"><I size={18} /> {nome}</div>
}

/** um bloco da lista do editor */
function ItemBloco({ b, inserir, abrir, ocultar }: { b: Bloco; inserir: boolean; abrir: () => void; ocultar: () => void }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: `l:${b.id}`, disabled: fixo(b) })
  const { I, nome } = BLOCOS[b.tipo]
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={`bloco-item ${isDragging ? 'arrastando' : ''} ${inserir ? 'inserir' : ''} ${b.oculto ? 'oculto' : ''}`}>
      {fixo(b)
        ? <span className="bloco-alca" title={b.tipo === 'cabecalho' ? 'Fica sempre no topo' : 'Fica sempre no fim'}><Lock size={15} /></span>
        : <button className="bloco-alca" {...attributes} {...listeners} aria-label={`Arrastar ${nome}`}><GripVertical size={18} /></button>}
      <button className="flex-1 min-w-0 flex items-center gap-3 text-left py-1" onClick={abrir}>
        <span className="bloco-item-icone"><I size={18} /></span>
        <span className="min-w-0">
          <span className="block font-extrabold leading-tight truncate">{nome}</span>
          <span className="block muted text-xs truncate">{b.oculto ? 'Escondido' : resumoBloco(b)}</span>
        </span>
      </button>
      <button className="ed-seta !w-9 !h-9 shrink-0" onClick={ocultar} aria-label={b.oculto ? `Mostrar ${nome}` : `Esconder ${nome}`} title={b.oculto ? 'Mostrar na página' : 'Esconder da página'}>{b.oculto ? <EyeOff size={16} /> : <Eye size={16} />}</button>
      <ChevronRight size={18} className="muted shrink-0" />
    </li>
  )
}

/** área no fim da lista pra soltar um bloco novo */
function FimDaLista({ ativo }: { ativo: boolean }) {
  const { setNodeRef } = useDroppable({ id: 'fim' })
  return <li ref={setNodeRef} className={`bloco-fim ${ativo ? 'ativo' : ''}`}>Solte aqui pra pôr no fim</li>
}
function FimDaPrevia({ ativo }: { ativo: boolean }) {
  const { setNodeRef } = useDroppable({ id: 'fim-p' })
  return <div ref={setNodeRef} className={`previa-fim ${ativo ? 'ativo' : ''}`} />
}

/** peça da biblioteca: toque pra adicionar, ou arraste */
function Peca({ tipo, desabilitado, adicionar }: { tipo: TipoBloco; desabilitado: boolean; adicionar: () => void }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: `n:${tipo}`, disabled: desabilitado })
  const { onKeyDown: _teclado, ...ponteiro } = listeners ?? {}
  void _teclado
  const { I, nome, desc } = BLOCOS[tipo]
  return (
    <button ref={setNodeRef} {...ponteiro} className={`peca ${isDragging ? 'arrastando' : ''}`} onClick={adicionar} disabled={desabilitado} title={desabilitado ? 'Já está na página' : `Adicionar ${nome}`}>
      <span className="peca-icone"><I size={19} /></span>
      <span className="min-w-0">
        <span className="block font-extrabold text-sm leading-tight">{nome}</span>
        <span className="block muted text-[.72rem] leading-snug mt-0.5">{desabilitado ? 'Já está na página' : desc}</span>
      </span>
    </button>
  )
}

/** bloco dentro da prévia: clica pra editar, segura e arrasta pra mudar de lugar */
function BlocoNaPrevia({ b, sel, inserir, abrir, children }: { b: Bloco; sel: boolean; inserir: boolean; abrir: () => void; children: React.ReactNode }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: `p:${b.id}`, disabled: fixo(b) })
  const { I, nome } = BLOCOS[b.tipo]
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`bloco-ed ${sel ? 'sel' : ''} ${isDragging ? 'arrastando' : ''} ${inserir ? 'inserir' : ''}`}
      {...attributes}
      {...listeners}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); abrir() }}
      aria-label={`Editar ${nome}`}
    >
      <span className="bloco-ed-rotulo"><I size={13} /> {nome}</span>
      {children}
    </div>
  )
}

/* ---------- divulgar ---------- */

function OndeUsar({ tipo }: { tipo: TipoSite }) {
  const dicas = tipo === 'links'
    ? [
      { I: AtSign, t: 'Na bio do Instagram', s: 'Editar perfil → Links → Adicionar link externo. Cole o endereço.' },
      { I: MessageCircle, t: 'No perfil do WhatsApp Business', s: 'Configurações → Perfil da empresa → Site.' },
      { I: QrCode, t: 'No cartão e na embalagem', s: 'Baixe o QR Code ali em cima e imprima.' },
    ]
    : [
      { I: MapPin, t: 'No Google Maps', s: 'No seu Perfil de Empresa do Google, coloque o endereço como site.' },
      { I: AtSign, t: 'Na bio do Instagram', s: 'Quem chega pela primeira vez conhece a sua história.' },
      { I: QrCode, t: 'No balcão e nos panfletos', s: 'Baixe o QR Code ali em cima e imprima.' },
    ]
  return (
    <section className="card p-5">
      <h2 className="titulo text-lg font-extrabold flex items-center gap-2"><Megaphone size={20} className="tinta-c" /> Onde colocar esse link</h2>
      <div className="grid sm:grid-cols-3 gap-3 mt-4">
        {dicas.map(({ I, t, s }) => (
          <div key={t} className="rounded-[var(--r-sm)] p-4" style={{ background: 'var(--bg)' }}>
            <span className="w-9 h-9 rounded-full grid place-items-center suave"><I size={17} className="tinta-c" /></span>
            <p className="font-extrabold mt-2 leading-tight">{t}</p>
            <p className="muted text-xs mt-1">{s}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function DivulgarCardapio({ site, previa, preparar }: { site: Site; previa: React.RefObject<HTMLDivElement | null>; preparar: () => Promise<() => void> }) {
  const { estado } = useEstado()
  const { marca, produtos } = estado
  const [baixando, setBaixando] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const story = useRef<HTMLDivElement>(null)
  const visiveis = produtos.filter((p) => p.noCardapio)
  const url = site.pub ? linkPublico(site.pub.slug) : ''

  const texto = () => {
    const cats = [...new Set([...marca.catProdutos, ...visiveis.map((p) => p.categoria)])]
    return [
      `*${marca.nome}*`,
      marca.descricao,
      '',
      ...cats.flatMap((c) => {
        const it = visiveis.filter((p) => p.categoria === c && p.selo !== 'esgotado')
        return it.length ? [`*${c}*`, ...it.map((p) => `• ${p.nome}: ${precoTexto(p)}`), ''] : []
      }),
      marca.recado,
      url ? `Peça pelo link: ${url}` : '',
      marca.whatsapp ? `WhatsApp: ${marca.whatsapp}` : '',
      marca.instagram ? `Instagram: @${marca.instagram.replace('@', '')}` : '',
    ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n').trim()
  }
  const gerar = async (qual: () => HTMLElement | null, nome: string, escala: number, limpa = false) => {
    setBaixando(true)
    const volta = limpa ? await preparar() : () => {}
    try {
      const el = qual()
      if (!el) return
      const png = await toPng(el, { pixelRatio: escala, cacheBust: true, backgroundColor: getComputedStyle(el).backgroundColor })
      const a = document.createElement('a')
      a.href = png
      a.download = `${nome}-${slugDe(marca.nome)}.png`
      a.click()
    } catch { alert('Não consegui gerar a imagem. Tente de novo.') } finally { volta(); setBaixando(false) }
  }
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto()); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } catch { alert(texto()) }
  }

  return (
    <section className="card p-5">
      <h2 className="titulo text-lg font-extrabold flex items-center gap-2"><Megaphone size={20} className="tinta-c" /> Divulgar o cardápio</h2>
      <p className="muted text-sm mt-0.5 mb-4">Pra mandar em grupo, postar no Status ou no Instagram.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Divulgar I={Download} t={baixando ? 'Gerando…' : 'Imagem do cardápio'} s="Foto com tudo, pra mandar ou postar" onClick={() => gerar(() => previa.current, 'cardapio', 2, true)} disabled={baixando} />
        <Divulgar I={Smartphone} t="Arte pro Story" s="No tamanho certo do Status e Instagram" onClick={() => gerar(() => story.current, 'story', 3)} disabled={baixando} />
        <Divulgar I={MessageCircle} t="Mandar em texto" s="Abre o WhatsApp com a lista e os preços" href={`https://wa.me/?text=${encodeURIComponent(texto())}`} />
        <Divulgar I={copiado ? Check : Copy} t={copiado ? 'Copiado!' : 'Copiar texto'} s="Pra colar onde quiser" onClick={copiar} />
      </div>
      {/* arte do Story (fica fora da tela, só pra gerar a imagem) */}
      <div aria-hidden style={{ position: 'fixed', left: -9999, top: 0 }}>
        <div {...temaNoPedaco(site.tema)}><Story ref={story} logo={site.logo} link={url.replace(/^https?:\/\//, '')} /></div>
      </div>
    </section>
  )
}

function Divulgar({ I, t, s, onClick, href, disabled }: { I: typeof ImageIcon; t: string; s: string; onClick?: () => void; href?: string; disabled?: boolean }) {
  const dentro = (
    <>
      <span className="w-10 h-10 rounded-full grid place-items-center suave shrink-0"><I size={19} className="tinta-c" /></span>
      <span className="min-w-0"><span className="block font-extrabold leading-tight">{t}</span><span className="block muted text-xs mt-0.5">{s}</span></span>
    </>
  )
  return href
    ? <a className="divulgar" href={href} target="_blank" rel="noreferrer">{dentro}</a>
    : <button className="divulgar" onClick={onClick} disabled={disabled}>{dentro}</button>
}

/* ---------- endereço e publicação ---------- */

function slugSugerido(nome: string, site: Site, sites: Site[]) {
  const base = slugDe(nome)
  const iguais = sites.filter((s) => s.tipo === site.tipo)
  const n = iguais.indexOf(site)
  return `${base}${TIPOS_SITE[site.tipo].sufixo}${n > 0 ? n + 1 : ''}`
}

function PainelSite({ site, numero, vai }: { site: Site; numero: number; vai: Vai }) {
  const { estado } = useEstado()
  const { mudaSite, muda } = useSites()
  const { marca } = estado
  const link = site.pub
  const [slug, setSlug] = useState(() => link?.slug ?? slugSugerido(marca.nome, site, estado.sites))
  const [livre, setLivre] = useState<null | boolean | 'checando'>(null)
  const [motivo, setMotivo] = useState('')
  const [trabalhando, setTrabalhando] = useState<'' | 'publicando' | 'apagando'>('')
  const [erro, setErro] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [qr, setQr] = useState(false)
  const assin = useMemo(() => assinatura(estado, site), [estado, site])
  const mudou = !!link && link.assinatura !== assin
  const precisaWhats = site.tipo === 'cardapio'
  const I = ICONE_SITE[site.tipo]

  // confere se o endereço está livre enquanto ela digita
  useEffect(() => {
    if (link) return
    setErro('')
    if (!SLUG_OK.test(slug)) { setLivre(false); setMotivo('Use de 3 a 40 letras ou números, sem espaço.'); return }
    setLivre('checando')
    const t = setTimeout(() => {
      enderecoLivre(slug).then((r) => { setLivre(r.livre); setMotivo(r.livre ? '' : r.motivo || 'Esse endereço já está em uso. Tente outro.') }).catch(() => { setLivre(null); setMotivo('') })
    }, 450)
    return () => clearTimeout(t)
  }, [slug, link])

  const publicarAgora = async (novo: boolean) => {
    if (precisaWhats && !marca.whatsapp.replace(/\D/g, '')) { setErro('Coloque seu WhatsApp em Contato antes. É pra ele que os pedidos vão chegar.'); return }
    setTrabalhando('publicando'); setErro('')
    try {
      const token = link?.token ?? novoToken()
      const alvo = novo ? slug : link!.slug
      await publicar(alvo, token, await montarPublicacao(estado, site))
      mudaSite(site.id, { pub: { slug: alvo, token, publicadoEm: new Date().toISOString(), assinatura: assin } })
    } catch (e) {
      setErro((e as Error).message)
    } finally {
      setTrabalhando('')
    }
  }
  const tirar = async () => {
    if (!link || !confirm('Tirar este site do ar? O link para de funcionar pras clientes.')) return
    setTrabalhando('apagando'); setErro('')
    try { await tirarDoAr(link.slug, link.token); mudaSite(site.id, { pub: null }) } catch (e) { setErro((e as Error).message) } finally { setTrabalhando('') }
  }
  const apagarSite = () => {
    if (!confirm(`Apagar o site "${site.nome}"? Os botões e textos dele somem. Os produtos e o contato continuam.`)) return
    sessionStorage.removeItem('fornada-site')
    muda((e) => ({ ...e, sites: e.sites.filter((s) => s.id !== site.id) }))
  }

  const cabecalho = (
    <div className="flex flex-wrap items-center gap-3">
      <span className="w-11 h-11 rounded-full grid place-items-center shrink-0" style={{ background: 'var(--c)', color: 'var(--c-ink)' }}><I size={21} /></span>
      <div className="flex-1 min-w-[12rem]">
        <p className="text-[.7rem] font-extrabold uppercase tracking-wider muted">Site {numero} · {TIPOS_SITE[site.tipo].nome}</p>
        <label className="nome-site">
          <input value={site.nome} onChange={(e) => mudaSite(site.id, { nome: e.target.value })} maxLength={40} aria-label="Nome do site (só você vê)" />
          <Pencil size={15} className="muted shrink-0" />
        </label>
      </div>
      {link ? <span className="no-ar"><span className="no-ar-ponto" /> No ar</span> : <span className="site-aba-status">Rascunho</span>}
    </div>
  )

  if (!link) {
    return (
      <section className="card p-5 mb-6 space-y-4" style={{ borderColor: 'var(--c)', borderWidth: 2 }}>
        {cabecalho}
        <div>
          <label className="rot">Endereço do site</label>
          <div className="flex items-stretch rounded-[var(--r-sm)] overflow-hidden border-[1.5px] linha focus-within:border-[var(--c)]" style={{ background: 'var(--campo)' }}>
            <span className="px-3 grid place-items-center muted text-sm font-bold whitespace-nowrap" style={{ background: 'var(--bg)' }}>{location.host}/</span>
            <input className="flex-1 min-w-0 px-3 py-3 outline-none bg-transparent font-bold" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} maxLength={40} aria-label="Endereço do site" />
          </div>
          <p className="dica min-h-5 font-bold" style={{ color: livre === true ? '#1d6a3f' : livre === false ? '#c62f2f' : undefined }}>
            {livre === 'checando' ? 'Conferindo…' : livre === true ? '✓ Esse endereço está livre!' : motivo}
          </p>
        </div>
        {precisaWhats && !marca.whatsapp && (
          <div className="rounded-[var(--r-sm)] p-3 flex items-center gap-2 text-sm status-fazer"><CircleAlert size={18} className="shrink-0" /> <span className="flex-1">Falta o seu WhatsApp, pra onde os pedidos vão.</span><button className="btn btn-g !min-h-9 text-sm" onClick={() => vai('personalizar')}>Colocar</button></div>
        )}
        {erro && <p className="text-sm font-bold" style={{ color: '#c62f2f' }}>{erro}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-p flex-1 sm:flex-none" onClick={() => publicarAgora(true)} disabled={livre !== true || !!trabalhando}>
            <Globe size={20} /> {trabalhando ? 'Colocando no ar…' : 'Colocar no ar'}
          </button>
          {estado.sites.length > 1 && <button className="btn btn-perigo sm:ml-auto" onClick={apagarSite}><Trash2 size={16} /> Apagar este site</button>}
        </div>
      </section>
    )
  }

  const url = linkPublico(link.slug)
  const msg = site.tipo === 'cardapio' ? `Olá! Veja o cardápio de ${marca.nome} e faça seu pedido por aqui: ${url}` : `Olá! Conheça ${marca.nome}: ${url}`
  return (
    <section className="card p-5 mb-6 space-y-4">
      {cabecalho}
      <div className="barra-endereco">
        <Globe size={16} className="muted shrink-0" />
        <a href={url} target="_blank" rel="noreferrer" className="flex-1 min-w-0 truncate font-bold hover:underline">{url.replace(/^https?:\/\//, '')}</a>
        <button className="barra-endereco-btn" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } catch { prompt('Copie o link:', url) } }}>{copiado ? <><Check size={15} /> Copiado</> : <><Copy size={15} /> Copiar</>}</button>
      </div>
      {mudou ? (
        <div className="rounded-[var(--r-sm)] p-3 flex flex-wrap items-center gap-2 status-fazer">
          <RefreshCw size={18} /> <span className="flex-1 font-bold text-sm">Você mudou coisas neste site. Atualize pra suas clientes verem.</span>
          <button className="btn btn-p !min-h-10" onClick={() => publicarAgora(false)} disabled={!!trabalhando}>{trabalhando === 'publicando' ? 'Atualizando…' : 'Atualizar site'}</button>
        </div>
      ) : (
        <p className="text-sm font-bold flex items-center gap-1.5" style={{ color: '#1d6a3f' }}><Check size={16} /> Tudo atualizado. O que você vê na prévia é o que está no ar.</p>
      )}
      {erro && <p className="text-sm font-bold" style={{ color: '#c62f2f' }}>{erro}</p>}
      <div className="flex flex-wrap gap-2">
        <a className="btn btn-p" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer"><IconeWhats size={20} /> Mandar no WhatsApp</a>
        <a className="btn btn-s" href={url} target="_blank" rel="noreferrer"><ExternalLink size={19} /> Abrir site</a>
        <button className="btn btn-g" onClick={() => setQr((q) => !q)} aria-pressed={qr}><QrCode size={19} /> QR Code</button>
        <button className="btn btn-perigo sm:ml-auto" onClick={tirar} disabled={!!trabalhando}><Trash2 size={16} /> Tirar do ar</button>
      </div>
      {qr && (
        <div className="rounded-[var(--r-sm)] border linha p-4 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
          <img src={`https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=10&data=${encodeURIComponent(url)}`} alt="QR Code do site" className="size-36 rounded-lg bg-white shrink-0" />
          <div className="space-y-2">
            <p className="muted text-sm">Imprima e cole no balcão, na caixinha ou no cartão. A cliente aponta a câmera e abre o seu site.</p>
            <a className="btn btn-g" href={`https://api.qrserver.com/v1/create-qr-code/?size=1000x1000&margin=20&format=png&data=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" download><Download size={18} /> Baixar QR Code</a>
          </div>
        </div>
      )}
    </section>
  )
}

/** arte 9:16 pro Story do Instagram/WhatsApp (gerada em 1080×1920) */
const Story = forwardRef<HTMLDivElement, { link: string; logo: string | null }>(function Story({ link, logo }, ref) {
  const { marca, produtos } = useEstado().estado
  const Icone = ICONE_TIPO[marca.tipo] ?? ICONE_TIPO.outro
  const itens = produtos.filter((p) => p.noCardapio && p.selo !== 'esgotado').sort((a, b) => (b.selo ? 1 : 0) - (a.selo ? 1 : 0)).slice(0, 6)
  return (
    <div ref={ref} style={{ width: 360, height: 640, background: 'var(--c)', color: 'var(--c-ink)', fontFamily: 'var(--fonte)' }} className="relative overflow-hidden flex flex-col">
      <div className="relative h-[190px] shrink-0">
        {marca.capa ? <img src={marca.capa} alt="" className="size-full object-cover" /> : <div className="size-full" style={{ background: 'linear-gradient(135deg, var(--c), color-mix(in oklab, var(--c) 55%, #000))' }} />}
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, transparent 45%, var(--c))' }} />
      </div>
      <div className="-mt-12 relative flex flex-col items-center text-center px-6">
        {logo ? <img src={logo} alt="" className="size-20 rounded-full object-cover" style={{ border: '4px solid var(--card)' }} /> : <div className="size-20 rounded-full grid place-items-center" style={{ background: 'var(--card)', color: 'var(--c)' }}><Icone size={38} /></div>}
        <div className="titulo text-[1.7rem] font-extrabold leading-tight mt-2">{marca.nome}</div>
        {marca.descricao && <div className="text-[.8rem] opacity-90 mt-1 line-clamp-2">{marca.descricao}</div>}
      </div>
      <div className="mx-5 mt-4 rounded-2xl p-4 flex-1 min-h-0" style={{ background: 'var(--card)', color: 'var(--ink)' }}>
        <div className="titulo text-center font-extrabold tinta-c mb-2">Cardápio</div>
        <ul className="space-y-1.5 text-[.82rem]">
          {itens.map((p) => (
            <li key={p.id} className="flex items-baseline gap-2">
              <span className="font-bold truncate">{p.nome}</span>
              {p.selo && <span className="text-[.6rem] font-extrabold px-1.5 rounded-full shrink-0" style={{ background: SELOS[p.selo].bg, color: SELOS[p.selo].cor }}>{SELOS[p.selo].t}</span>}
              <span className="flex-1 border-b border-dotted" style={{ borderColor: 'var(--line)' }} />
              <span className="font-extrabold tinta-c whitespace-nowrap">{precoTexto(p)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="px-5 py-4 text-center">
        <div className="text-[.75rem] font-bold opacity-90">{link ? 'Peça pelo link' : 'Peça pelo WhatsApp'}</div>
        <div className="mt-1 rounded-full px-4 py-2 font-extrabold text-[.95rem] truncate" style={{ background: 'var(--card)', color: 'var(--c)' }}>{link || marca.whatsapp || marca.instagram}</div>
        <div className="text-[.6rem] opacity-75 mt-2">feito com seuforninho.com.br</div>
      </div>
    </div>
  )
})
