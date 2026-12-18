import { forwardRef, useState, type ReactNode } from 'react'
import { AlignLeft, Clock, ShoppingBag, Images, LayoutPanelTop, Link2, MapPin, Megaphone, Menu, Navigation, PanelBottom, Phone, Sparkles, Store, UtensilsCrossed, X, Image as ImageIcon, type LucideIcon } from 'lucide-react'
import { ICONE_TIPO } from './marca'
import { SELOS, linkFacebook, linkInstagram, linkMapa, linkTiktok, tipoDe, type CardapioPublico, type MarcaPublica } from './online'
import { blocosModelo } from './presets'
import type { Bloco, BlocoBanner, BlocoBotoes, BlocoCabecalho, BlocoChamada, BlocoDestaques, BlocoGaleria, BlocoInfo, BlocoProdutos, BlocoRodape, BlocoTexto, BlocoApresentacao, TipoBloco, TipoBotao } from './tipos'
import { ListaProdutos, Preco, type Carrinho } from './VisualCardapio'
import { Acao, Avatar, IconeFacebook, IconeInstagram, IconeTiktok, IconeWhats } from './sites'
import { linkWhats, uid } from './util'

/* ---------- catálogo: o que aparece na biblioteca de blocos ---------- */

export const BLOCOS: Record<TipoBloco, { nome: string; desc: string; I: LucideIcon }> = {
  cabecalho: { nome: 'Cabeçalho', desc: 'Logo, nome e menu no topo', I: LayoutPanelTop },
  banner: { nome: 'Banner', desc: 'Foto grande com título e botão', I: ImageIcon },
  apresentacao: { nome: 'Apresentação', desc: 'Logo, nome e frase da marca', I: Store },
  produtos: { nome: 'Cardápio', desc: 'Produtos com preço e pedido', I: UtensilsCrossed },
  destaques: { nome: 'Destaques', desc: 'Alguns produtos com foto', I: Sparkles },
  texto: { nome: 'Texto', desc: 'Título e texto livre', I: AlignLeft },
  botoes: { nome: 'Botões de link', desc: 'Lista de botões grandes', I: Link2 },
  galeria: { nome: 'Galeria', desc: 'Até 6 fotos em grade', I: Images },
  info: { nome: 'Horário e endereço', desc: 'Quando abre e onde fica', I: Clock },
  chamada: { nome: 'Chamada', desc: 'Faixa com botão do WhatsApp', I: Megaphone },
  rodape: { nome: 'Rodapé', desc: 'Redes, contato e infos no fim', I: PanelBottom },
}
export const ORDEM_BIBLIOTECA: TipoBloco[] = ['cabecalho', 'banner', 'apresentacao', 'produtos', 'destaques', 'texto', 'galeria', 'botoes', 'info', 'chamada', 'rodape']

/** um resumo curto do bloco, pra lista do editor */
export function resumoBloco(b: Bloco): string {
  switch (b.tipo) {
    case 'cabecalho': return b.menu.length ? `Menu com ${b.menu.length} ${b.menu.length === 1 ? 'item' : 'itens'}` : 'Sem menu'
    case 'banner': return b.titulo || (b.imagem ? 'Com foto' : 'Sem foto ainda')
    case 'produtos': return b.estilo === 'grade' ? 'Com fotos grandes' : 'Em lista'
    case 'destaques': return b.produtos.length ? `${b.produtos.length} escolhidos` : 'Escolhe sozinho'
    case 'texto': return b.titulo || b.texto.slice(0, 30) || 'Vazio'
    case 'botoes': return `${b.botoes.filter((x) => x.ativo).length} botões`
    case 'galeria': return `${b.fotos.length} de 6 fotos`
    case 'info': return b.horario || 'Endereço e mapa'
    case 'chamada': return b.titulo
    case 'rodape': return 'Redes e contato'
    default: return BLOCOS[b.tipo].desc
  }
}

/* ---------- sites publicados antes dos blocos ---------- */

/** página publicada antes dos blocos: monta os blocos do jeito que ela aparecia */
export function blocosDe(d: CardapioPublico): Bloco[] {
  if (d.blocos) return d.blocos
  const m = d.marca
  const whats = m.whatsapp ? linkWhats(m.whatsapp, `Olá, ${m.nome}! Vim pelo seu site.`) : ''
  const tipo = tipoDe(d)
  const blocos = blocosModelo(tipo, { marca: m }, {
    botoes: d.botoes?.map((b) => ({ ...b, id: uid(), ativo: true })),
    sobre: d.sobre, horario: d.horario, destaques: d.produtos.map((p) => p.id),
  }).filter((b) => b.tipo !== 'cabecalho')
  return blocos.map((b) => {
    if (b.tipo === 'banner') return { ...b, imagem: m.capa, alvo: d.pedirEm || whats }
    if (b.tipo === 'produtos') return { ...b, estilo: m.estiloCardapio }
    return b
  })
}

/* ---------- a página ---------- */

/** a sacolinha do cabeçalho: quantos itens tem e o que fazer ao tocar */
export type Sacola = { n: number; abrir: () => void }

type Ctx = { dados: CardapioPublico; previa: boolean; carrinho?: Carrinho; sacola?: Sacola; vende: boolean; vazio?: ReactNode; anterior?: Bloco; proximo?: Bloco }

/** envolver: o editor usa pra deixar cada bloco clicável e arrastável */
export type Envolver = (b: Bloco, conteudo: ReactNode) => ReactNode

export const Pagina = forwardRef<HTMLDivElement, { dados: CardapioPublico; blocos?: Bloco[]; carrinho?: Carrinho; sacola?: Sacola; previa?: boolean; envolver?: Envolver; vazio?: ReactNode; depois?: ReactNode }>(
  function Pagina({ dados, blocos: lista, carrinho, sacola, previa = false, envolver, vazio, depois }, ref) {
    const blocos = lista ?? blocosDe(dados)
    const vende = blocos.some((b) => b.tipo === 'produtos' && b.pedidos && !b.oculto)
    // o espaço que sobra até o selo pega a cor do último bloco: nada de faixa de outra cor no fim
    const ultimo = blocos.filter((b) => !b.oculto).at(-1)
    const links = tipoDe(dados) === 'links'
    const fundo = !ultimo ? undefined : links && (ultimo.tipo === 'apresentacao' || ultimo.tipo === 'botoes') ? 'var(--bg)' : FUNDO[ultimo.tipo]
    return (
      <div ref={ref} className={`pg ${links ? 'pg-links' : ''}`} id="topo" style={{ background: fundo }}>
        {/* o corpo cresce e empurra o selo pro fim da tela, mesmo em página curta */}
        <div className="pg-corpo">
          {blocos.map((b, i) => {
            const c: Ctx = { dados, previa, carrinho, sacola, vende, vazio, anterior: blocos[i - 1], proximo: blocos[i + 1] }
            const conteudo = <UmBloco b={b} c={c} />
            return <div key={b.id} className="contents">{envolver ? envolver(b, conteudo) : conteudo}</div>
          })}
          {depois}
        </div>
        <Credito />
      </div>
    )
  },
)

/** a cor de fundo de cada bloco (a mesma que ele usa lá embaixo) */
const FUNDO: Record<TipoBloco, string> = {
  cabecalho: 'var(--card)', banner: 'var(--card)', apresentacao: 'var(--card)', produtos: 'var(--card)', destaques: 'var(--card)',
  texto: 'var(--card)', botoes: 'var(--bg)', galeria: 'var(--card)', info: 'var(--card)', chamada: 'var(--c)', rodape: 'var(--rodape)',
}

function UmBloco({ b, c }: { b: Bloco; c: Ctx }) {
  switch (b.tipo) {
    case 'cabecalho': return <Cabecalho b={b} c={c} />
    case 'banner': return <Banner b={b} c={c} />
    case 'apresentacao': return <Apresentacao b={b} c={c} />
    case 'produtos': return <Produtos b={b} c={c} />
    case 'destaques': return <Destaques b={b} c={c} />
    case 'texto': return <Texto b={b} />
    case 'botoes': return <Botoes b={b} c={c} />
    case 'galeria': return <Galeria b={b} c={c} />
    case 'info': return <Info b={b} c={c} />
    case 'chamada': return <Chamada b={b} c={c} />
    case 'rodape': return <Rodape b={b} c={c} />
  }
}

const idDe = (b: Bloco) => `b-${b.id}`
const whatsDe = (m: MarcaPublica, txt = `Olá, ${m.nome}! Vim pelo seu site.`) => (m.whatsapp ? linkWhats(m.whatsapp, txt) : '')

/** faixinha fina "Feito com Seu Forninho", depois do rodapé do cliente (separada dele) */
function Credito() {
  return (
    <a href="/?utm_source=site&utm_medium=rodape" target="_blank" rel="noopener" className="credito-fim">
      <img src="/marca/selo.webp" alt="" width={16} height={16} loading="lazy" />
      <span>Feito com <b>Seu Forninho</b></span>
    </a>
  )
}

function Titulo({ texto, rotulo }: { texto: string; rotulo?: string }) {
  if (!texto && !rotulo) return null
  return (
    <div className="mb-4">
      {rotulo && <p className="blk-rotulo">{rotulo}</p>}
      {texto && <h2 className="titulo text-[1.4rem] font-extrabold leading-tight mt-1">{texto}</h2>}
    </div>
  )
}

/* ---------- cada bloco ---------- */

function Cabecalho({ b, c }: { b: BlocoCabecalho; c: Ctx }) {
  const { marca } = c.dados
  const [aberto, setAberto] = useState(false)
  const whats = b.botaoWhats ? whatsDe(marca) : ''
  return (
    <header id={idDe(b)} className={`blk-cab ${b.estilo} ${b.fixo ? 'fixo' : ''}`}>
      <div className="blk-cab-barra">
        <Acao href="#topo" previa={c.previa} className="flex items-center gap-2.5 min-w-0 flex-1">
          {b.logo && <Avatar marca={marca} foto={b.foto} tamanho={40} borda="none" />}
          {b.nome && <span className="titulo font-extrabold text-[1.1rem] leading-tight truncate">{marca.nome || 'Meu negócio'}</span>}
        </Acao>
        {b.menu.length > 0 && (
          <nav className="blk-cab-menu">
            {b.menu.map((i) => <Acao key={i.id} href={i.alvo} previa={c.previa} className="blk-cab-link">{i.texto}</Acao>)}
          </nav>
        )}
        {whats && <Acao href={whats} previa={c.previa} className="blk-cab-whats" rotulo="Pedir pelo WhatsApp"><IconeWhats size={18} /><span>Pedir</span></Acao>}
        {b.sacola !== false && c.vende && (c.sacola || c.previa) && (
          <button className="blk-cab-sacola" onClick={(e) => { if (c.previa) return; e.stopPropagation(); c.sacola?.abrir() }} aria-label={c.sacola?.n ? `Ver pedido (${c.sacola.n} ${c.sacola.n === 1 ? "item" : "itens"})` : 'Ver pedido'}>
            <ShoppingBag size={22} />
            {!!c.sacola?.n && <span className="blk-cab-sacola-n">{c.sacola.n > 99 ? '99+' : c.sacola.n}</span>}
          </button>
        )}
        {b.menu.length > 0 && (
          <button className="blk-cab-sanduiche" onClick={(e) => { if (c.previa) return; e.stopPropagation(); setAberto((a) => !a) }} aria-expanded={aberto} aria-label="Menu">
            {aberto ? <X size={22} /> : <Menu size={22} />}
          </button>
        )}
      </div>
      {aberto && (
        <nav className="blk-cab-gaveta" onClick={() => setAberto(false)}>
          {b.menu.map((i) => <Acao key={i.id} href={i.alvo} className="blk-cab-gaveta-item">{i.texto}</Acao>)}
        </nav>
      )}
    </header>
  )
}

function Banner({ b, c }: { b: BlocoBanner; c: Ctx }) {
  const temTexto = !!(b.titulo || b.subtitulo || b.botao)
  // o logo da apresentação sobe por cima do banner: o texto sobe junto pra não ficar embaixo dele
  const logoPorCima = c.proximo?.tipo === 'apresentacao' && c.proximo.logo
  return (
    <section id={idDe(b)} className={`blk-banner ${b.formato}`}>
      {b.imagem ? <img src={b.imagem} alt="" className="absolute inset-0 size-full object-cover" /> : <div className="absolute inset-0 grid place-items-center" style={{ background: 'linear-gradient(135deg, var(--c), color-mix(in oklab, var(--c) 55%, #000))' }}>{c.previa && <span className="text-white/80 text-sm font-bold flex items-center gap-1.5"><ImageIcon size={18} /> Toque pra pôr uma foto</span>}</div>}
      {temTexto && (
        <div className={`blk-banner-txt absolute inset-0 flex flex-col justify-end p-5 text-white ${logoPorCima ? 'com-logo' : ''}`} style={{ background: 'linear-gradient(to bottom, transparent 25%, rgb(0 0 0 / .7))' }}>
          {b.titulo && <h2 className="titulo text-[1.9rem] font-extrabold leading-[1.08]" style={{ textShadow: '0 2px 12px rgb(0 0 0 / .35)' }}>{b.titulo}</h2>}
          {b.subtitulo && <p className="mt-1.5 opacity-90">{b.subtitulo}</p>}
          {b.botao && <Acao href={b.alvo} previa={c.previa} className="btn mt-4 self-start !min-h-11 shadow-lg" style={{ background: 'var(--card)', color: 'var(--c-forte)' }}>{b.botao}</Acao>}
        </div>
      )}
    </section>
  )
}

function Apresentacao({ b, c }: { b: BlocoApresentacao; c: Ctx }) {
  const { marca } = c.dados
  const sobeLogo = b.logo && c.anterior?.tipo === 'banner'
  return (
    <section id={idDe(b)} className="blk blk-apres px-6 pt-6 pb-5 text-center" style={{ background: 'var(--card)' }}>
      {b.logo && <div className={`inline-block relative ${sobeLogo ? '-mt-[4.5rem]' : ''}`}><Avatar marca={marca} foto={b.foto} tamanho={96} borda="var(--card)" /></div>}
      <h1 className={`titulo text-[1.9rem] font-extrabold leading-tight tinta-c ${b.logo ? 'mt-2' : ''}`}>{marca.nome || 'Meu negócio'}</h1>
      {b.frase && marca.descricao && <p className="muted mt-1.5">{marca.descricao}</p>}
    </section>
  )
}

function Produtos({ b, c }: { b: BlocoProdutos; c: Ctx }) {
  const { marca, produtos } = c.dados
  return (
    <section id={idDe(b)} className="blk px-5 py-6" style={{ background: 'var(--card)' }}>
      {b.titulo && <h2 className="titulo text-[1.4rem] font-extrabold text-center mb-4">{b.titulo}</h2>}
      <ListaProdutos produtos={produtos} categorias={marca.catProdutos} estilo={b.estilo} tipo={marca.tipo} carrinho={b.pedidos ? c.carrinho : undefined} vazio={c.vazio} />
    </section>
  )
}

function Destaques({ b, c }: { b: BlocoDestaques; c: Ctx }) {
  const { marca, produtos } = c.dados
  const Icone = ICONE_TIPO[marca.tipo] ?? ICONE_TIPO.outro
  const lista = b.produtos.map((id) => produtos.find((p) => p.id === id)).filter((p) => !!p)
  return (
    <section id={idDe(b)} className="blk px-6 py-7" style={{ background: 'var(--card)' }}>
      <Titulo texto={b.titulo} />
      {lista.length === 0 ? (
        <div className="rounded-[var(--r-sm)] suave p-6 text-center muted text-sm"><Icone size={30} className="mx-auto mb-2 tinta-c" />Cadastre produtos com foto pra aparecerem aqui.</div>
      ) : (
        <div className="blk-destaques grid grid-cols-2 gap-3">
          {lista.map((p) => (
            <div key={p.id} className="rounded-[var(--r-sm)] overflow-hidden border linha" style={{ background: 'var(--bg)' }}>
              <div className="relative aspect-square suave grid place-items-center overflow-hidden">
                {p.foto ? <img src={p.foto} alt="" className="size-full object-cover" loading="lazy" /> : <Icone size={34} className="tinta-c opacity-50" />}
                {p.selo && <span className="absolute top-2 left-2 text-[.68rem] font-extrabold px-2 py-0.5 rounded-full" style={{ background: SELOS[p.selo].bg, color: SELOS[p.selo].cor }}>{SELOS[p.selo].t}</span>}
              </div>
              <div className="p-3">
                <div className="font-extrabold leading-tight text-[.95rem]">{p.nome}</div>
                {p.preco > 0 && <div className="tinta-c font-extrabold text-sm mt-1 tabular-nums"><Preco p={p} /></div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function Texto({ b }: { b: BlocoTexto }) {
  return (
    <section id={idDe(b)} className={`blk blk-texto px-6 py-7 ${b.centro ? 'text-center' : ''}`} style={{ background: 'var(--card)' }}>
      <Titulo texto={b.titulo} />
      <p className={`leading-relaxed whitespace-pre-line ${b.texto ? '' : 'muted'}`}>{b.texto || 'Escreva aqui: sua história, como começou, o que você faz de especial…'}</p>
    </section>
  )
}

const ICONE_BOTAO: Record<TipoBotao, (p: { size?: number }) => ReactNode> = {
  whatsapp: IconeWhats,
  instagram: IconeInstagram,
  mapa: (p) => <MapPin {...p} />,
  site: (p) => <Link2 {...p} />,
  outro: (p) => <Link2 {...p} />,
}

function Botoes({ b, c }: { b: BlocoBotoes; c: Ctx }) {
  return (
    <section id={idDe(b)} className="blk blk-botoes px-5 py-5 space-y-3" style={{ background: 'var(--bg)' }}>
      {b.botoes.length === 0 && <p className="muted text-center text-sm py-4">Nenhum botão ainda.</p>}
      {b.botoes.map((x, i) => {
        const I = ICONE_BOTAO[x.tipo]
        return (
          <Acao key={x.id} href={x.url} previa={c.previa} className={`site-links-botao ${i === 0 ? 'principal' : ''} ${!x.url ? 'opacity-50' : ''}`}>
            <span className="site-links-botao-icone"><I size={20} /></span>
            <span className="flex-1 text-center font-extrabold leading-tight line-clamp-2">{x.titulo}</span>
            <span className="w-5" />
          </Acao>
        )
      })}
    </section>
  )
}

function Galeria({ b, c }: { b: BlocoGaleria; c: Ctx }) {
  return (
    <section id={idDe(b)} className="blk px-6 py-7" style={{ background: 'var(--card)' }}>
      <Titulo texto={b.titulo} />
      {b.fotos.length === 0 ? (
        <div className="grid grid-cols-3 gap-2">{[0, 1, 2].map((i) => <div key={i} className="aspect-square rounded-[var(--r-sm)] suave grid place-items-center">{c.previa && <Images size={22} className="tinta-c opacity-50" />}</div>)}</div>
      ) : (
        <div className={`grid gap-2 ${b.fotos.length === 1 ? 'grid-cols-1' : b.fotos.length === 2 || b.fotos.length === 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {b.fotos.map((f, i) => <img key={i} src={f} alt="" loading="lazy" className="w-full aspect-square object-cover rounded-[var(--r-sm)]" />)}
        </div>
      )}
    </section>
  )
}

function Linha({ I, t, v }: { I: LucideIcon; t: string; v: string }) {
  return (
    <div className="flex gap-3 items-start">
      <span className="w-9 h-9 rounded-full grid place-items-center shrink-0" style={{ background: 'var(--card)' }}><I size={17} className="tinta-c" /></span>
      <div className="min-w-0"><p className="text-xs font-extrabold muted uppercase tracking-wide">{t}</p><p className="font-bold">{v}</p></div>
    </div>
  )
}

function Info({ b, c }: { b: BlocoInfo; c: Ctx }) {
  const { marca } = c.dados
  const end = b.endereco && marca.endereco
  return (
    <section id={idDe(b)} className="blk px-6 py-7" style={{ background: 'var(--card)' }}>
      <div className="blk-info rounded-[var(--r)] p-5 space-y-4" style={{ background: 'var(--bg)' }}>
        <Titulo texto={b.titulo} />
        {(b.horario || c.previa) && <Linha I={Clock} t="Horário" v={b.horario || 'Ex.: Seg a sáb, das 9h às 18h'} />}
        {(end || (c.previa && b.endereco)) && <Linha I={MapPin} t="Endereço" v={marca.endereco || 'Coloque seu endereço em Contato'} />}
        {end && <Acao href={linkMapa(marca.endereco)} previa={c.previa} className="btn btn-s w-full !min-h-11"><Navigation size={17} /> Como chegar</Acao>}
      </div>
    </section>
  )
}

function Chamada({ b, c }: { b: BlocoChamada; c: Ctx }) {
  const { marca } = c.dados
  const whats = whatsDe(marca, `Olá, ${marca.nome}! Quero fazer um pedido.`)
  return (
    <section id={idDe(b)} className="blk px-6 py-8 text-center" style={{ background: 'var(--c)', color: 'var(--c-ink)' }}>
      {b.titulo && <p className="titulo font-extrabold text-xl leading-tight">{b.titulo}</p>}
      {b.texto && <p className="mt-1.5 opacity-90">{b.texto}</p>}
      {whats && b.botao && <Acao href={whats} previa={c.previa} className="btn mt-4 !min-h-12 !px-6 shadow-lg" style={{ background: 'var(--card)', color: 'var(--c-forte)' }}><IconeWhats size={21} /> {b.botao}</Acao>}
    </section>
  )
}

function Rodape({ b, c }: { b: BlocoRodape; c: Ctx }) {
  const { marca } = c.dados
  const redes = [
    marca.instagram && { k: 'ig', href: linkInstagram(marca.instagram), I: IconeInstagram, t: 'Instagram' },
    marca.facebook && { k: 'fb', href: linkFacebook(marca.facebook), I: IconeFacebook, t: 'Facebook' },
    marca.tiktok && { k: 'tt', href: linkTiktok(marca.tiktok), I: IconeTiktok, t: 'TikTok' },
    marca.whatsapp && { k: 'wa', href: whatsDe(marca), I: IconeWhats, t: 'WhatsApp' },
  ].filter(Boolean) as { k: string; href: string; I: (p: { size?: number }) => ReactNode; t: string }[]
  const ano = new Date().getFullYear()
  return (
    <footer id={idDe(b)} className="blk-rodape">
      <div className="blk px-6 pt-8 pb-6 space-y-5">
        {(b.logo || b.texto) && (
          <div className="space-y-2">
            {b.logo && <div className="flex items-center gap-3"><Avatar marca={marca} foto={b.foto} tamanho={44} borda="none" /><span className="titulo font-extrabold text-lg leading-tight">{marca.nome || 'Meu negócio'}</span></div>}
            {b.texto && <p className="opacity-80 text-sm leading-relaxed whitespace-pre-line">{b.texto}</p>}
          </div>
        )}
        {b.redes && redes.length > 0 && (
          <div className="flex gap-2.5">
            {redes.map(({ k, href, I, t }) => <Acao key={k} href={href} previa={c.previa} className="blk-rodape-rede" rotulo={t}><I size={19} /></Acao>)}
          </div>
        )}
        {b.contato && (marca.whatsapp || marca.endereco || b.horario) && (
          <ul className="space-y-2 text-sm">
            {marca.whatsapp && <li className="flex items-center gap-2.5"><Phone size={15} className="opacity-70 shrink-0" /> {marca.whatsapp}</li>}
            {marca.endereco && <li className="flex items-center gap-2.5"><MapPin size={15} className="opacity-70 shrink-0" /> {marca.endereco}</li>}
            {b.horario && <li className="flex items-center gap-2.5"><Clock size={15} className="opacity-70 shrink-0" /> {b.horario}</li>}
          </ul>
        )}
      </div>
      <div className="blk-rodape-fim">
        {b.copyright || `© ${ano} ${marca.nome || ''}`.trim()}
      </div>
    </footer>
  )
}
