import { useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, AtSign, CircleAlert, ImagePlus, MapPin, MessageCircle, Plus, Tag, Trash2, Wand2, X } from 'lucide-react'
import { useEstado } from '../store'
import { Foto } from '../ui'
import { AjustarFoto, abrirImagem } from '../AjustarFoto'
import { ICONE_TIPO } from '../marca'
import { BLOCOS } from '../blocos'
import { menuAutomatico } from '../presets'
import { EdTextos, useMarca } from './editores'
import type { Alvo, Bloco, BlocoBanner, BlocoBotoes, BlocoCabecalho, BlocoChamada, BlocoDestaques, BlocoGaleria, BlocoInfo, BlocoProdutos, BlocoRodape, BlocoTexto, BlocoApresentacao, BotaoLink, Site, TipoBotao } from '../tipos'
import type { Vai } from '../App'
import { uid } from '../util'

/* Os formulários de cada bloco do editor de sites. */

export function useBloco(site: Site) {
  const { muda } = useEstado()
  return <B extends Bloco>(b: B, p: Partial<B>) =>
    muda((e) => ({ ...e, sites: e.sites.map((s) => (s.id === site.id ? { ...s, blocos: s.blocos.map((x) => (x.id === b.id ? ({ ...x, ...p } as Bloco) : x)) } : s)) }))
}

/** liga/desliga com explicação */
export function Chave({ rotulo, dica, valor, muda }: { rotulo: string; dica?: string; valor: boolean; muda: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer py-1">
      <span className="flex-1 min-w-0"><span className="block font-bold leading-tight">{rotulo}</span>{dica && <span className="block muted text-xs mt-0.5">{dica}</span>}</span>
      <span className="chave shrink-0"><input type="checkbox" checked={valor} onChange={(e) => muda(e.target.checked)} /><span /></span>
    </label>
  )
}

function Campo({ rotulo, children, dica }: { rotulo: string; children: ReactNode; dica?: string }) {
  return <div><label className="rot">{rotulo}</label>{children}{dica && <p className="dica">{dica}</p>}</div>
}

function Opcoes<T extends string>({ valor, muda, opcoes }: { valor: T; muda: (v: T) => void; opcoes: { v: T; t: string }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {opcoes.map((o) => <button key={o.v} className="chip !py-2" aria-pressed={valor === o.v} onClick={() => muda(o.v)}>{o.t}</button>)}
    </div>
  )
}

const Grupo = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <div className="space-y-3">
    <p className="text-[.7rem] font-extrabold uppercase tracking-wider muted">{titulo}</p>
    {children}
  </div>
)

/** escolher pra onde leva: um bloco da página, WhatsApp, outro site ou link de fora */
function EscolheAlvo({ valor, muda, site }: { valor: Alvo; muda: (a: Alvo) => void; site: Site }) {
  const { estado } = useEstado()
  const outros = estado.sites.filter((s) => s.id !== site.id)
  const externo = !!valor && !valor.startsWith('#') && valor !== 'whats' && !valor.startsWith('site:')
  const [digitando, setDigitando] = useState(externo)
  const sel = digitando || externo ? 'url' : valor
  return (
    <div className="space-y-2">
      <select className="inp !min-h-10 !py-1.5 text-sm" value={sel} onChange={(e) => { const v = e.target.value; if (v === 'url') { setDigitando(true); muda('') } else { setDigitando(false); muda(v) } }}>
        <option value="">Escolha…</option>
        <optgroup label="Nesta página">
          {site.blocos.filter((b) => b.tipo !== 'cabecalho' && !b.oculto).map((b) => <option key={b.id} value={`#${b.id}`}>Rolar até: {BLOCOS[b.tipo].nome}{'titulo' in b && b.titulo ? ` (${b.titulo})` : ''}</option>)}
        </optgroup>
        <option value="whats">Abrir conversa no WhatsApp</option>
        {outros.length > 0 && <optgroup label="Seus outros sites">{outros.map((s) => <option key={s.id} value={`site:${s.id}`}>{s.nome}{s.pub ? '' : ' (fora do ar)'}</option>)}</optgroup>}
        <option value="url">Link de fora (iFood, formulário…)</option>
      </select>
      {sel === 'url' && <input className="inp !min-h-10 !py-1.5 text-sm" value={valor} onChange={(e) => muda(e.target.value)} placeholder="ex.: ifood.com.br/minhaloja" inputMode="url" />}
    </div>
  )
}

/* ---------- cada bloco ---------- */

export function EdBloco({ b, site, vai }: { b: Bloco; site: Site; vai: Vai }) {
  switch (b.tipo) {
    case 'cabecalho': return <EdCabecalho b={b} site={site} />
    case 'banner': return <EdBanner b={b} site={site} />
    case 'apresentacao': return <EdApresentacao b={b} site={site} />
    case 'produtos': return <EdProdutos b={b} site={site} vai={vai} />
    case 'destaques': return <EdDestaques b={b} site={site} vai={vai} />
    case 'texto': return <EdTexto b={b} site={site} />
    case 'botoes': return <EdBotoes b={b} site={site} />
    case 'galeria': return <EdGaleria b={b} site={site} />
    case 'info': return <EdInfo b={b} site={site} />
    case 'chamada': return <EdChamada b={b} site={site} />
    case 'rodape': return <EdRodape b={b} site={site} />
  }
}

/** a foto redonda de um bloco: o logo da marca (o mesmo em todo lugar) ou uma foto só dele */
function FotoDoBloco({ b, site }: { b: BlocoCabecalho | BlocoApresentacao | BlocoRodape; site: Site }) {
  const set = useBloco(site)
  const { muda } = useEstado()
  const mudaLogo = (v: string | null) => muda((e) => ({ ...e, sites: e.sites.map((s) => (s.id === site.id ? { ...s, logo: v } : s)) }))
  const [propria, setPropria] = useState(!!b.foto)
  const escolhe = (v: boolean) => { setPropria(v); if (!v) set(b, { foto: null }) }
  return (
    <Grupo titulo="Foto">
      <Opcoes valor={propria ? 'sim' : 'nao'} muda={(v) => escolhe(v === 'sim')} opcoes={[{ v: 'nao', t: 'Logo do site' }, { v: 'sim', t: 'Outra foto só aqui' }]} />
      {propria
        ? <Foto key={`p-${b.id}`} rotulo="Foto deste bloco" valor={b.foto ?? null} muda={(v) => set(b, { foto: v })} redondo max={640} dica="Só este bloco usa essa foto. O logo do site continua o mesmo." />
        : <Foto key={`l-${b.id}`} rotulo="Logo do site" valor={site.logo} muda={mudaLogo} redondo max={640} dica="Vale pra este site inteiro (cabeçalho, rodapé, ícone no Google). O logo do painel e dos outros sites não muda." />}
    </Grupo>
  )
}

function EdCabecalho({ b, site }: { b: BlocoCabecalho; site: Site }) {
  const set = useBloco(site)
  const menu = b.menu
  const mudaItem = (id: string, p: Partial<BlocoCabecalho['menu'][number]>) => set(b, { menu: menu.map((i) => (i.id === id ? { ...i, ...p } : i)) })
  const move = (i: number, d: number) => { const n = [...menu]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; set(b, { menu: n }) }
  return (
    <div className="space-y-6">
      <Grupo titulo="O que aparece">
        <Chave rotulo="Foto ou logo" valor={b.logo} muda={(v) => set(b, { logo: v })} />
        <Chave rotulo="Nome do negócio" valor={b.nome} muda={(v) => set(b, { nome: v })} />
        <Chave rotulo="Botão “Pedir” do WhatsApp" dica="Fica sempre à mão, no canto do cabeçalho." valor={b.botaoWhats} muda={(v) => set(b, { botaoWhats: v })} />
        <Chave rotulo="Sacolinha do pedido" dica="Mostra quantos itens a cliente já escolheu e abre o pedido. Só aparece se o site tiver produtos com pedido." valor={b.sacola !== false} muda={(v) => set(b, { sacola: v })} />
        <Chave rotulo="Grudar no topo" dica="O cabeçalho acompanha a cliente enquanto ela rola a página." valor={b.fixo} muda={(v) => set(b, { fixo: v })} />
      </Grupo>
      {b.logo && <FotoDoBloco b={b} site={site} />}
      <Grupo titulo="Cor">
        <Opcoes valor={b.estilo} muda={(v) => set(b, { estilo: v })} opcoes={[{ v: 'claro', t: 'Claro' }, { v: 'cor', t: 'Na cor da marca' }]} />
      </Grupo>
      <Grupo titulo="Menu">
        <p className="muted text-sm -mt-1">Cada item leva a uma parte da página (ou a outro lugar). No celular, o menu fica escondido no botão ☰.</p>
        {menu.map((i, n) => (
          <div key={i.id} className="ed-botao">
            <div className="flex flex-col gap-0.5 shrink-0">
              <button className="ed-seta" onClick={() => move(n, -1)} disabled={n === 0} aria-label="Subir"><ArrowUp size={15} /></button>
              <button className="ed-seta" onClick={() => move(n, 1)} disabled={n === menu.length - 1} aria-label="Descer"><ArrowDown size={15} /></button>
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <input className="inp !min-h-10 !py-1.5 font-bold" value={i.texto} onChange={(e) => mudaItem(i.id, { texto: e.target.value })} placeholder="Texto do item" maxLength={24} aria-label="Texto do item" />
              <EscolheAlvo valor={i.alvo} muda={(a) => mudaItem(i.id, { alvo: a })} site={site} />
            </div>
            <button className="ed-seta self-start" onClick={() => set(b, { menu: menu.filter((x) => x.id !== i.id) })} aria-label="Apagar item"><Trash2 size={15} /></button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-s !min-h-10" onClick={() => set(b, { menu: [...menu, { id: uid(), texto: 'Novo item', alvo: '' }] })} disabled={menu.length >= 6}><Plus size={17} /> Item no menu</button>
          <button className="btn btn-g !min-h-10" onClick={() => set(b, { menu: menuAutomatico(site.blocos) })}><Wand2 size={16} /> Montar sozinho</button>
        </div>
      </Grupo>
    </div>
  )
}

const FORMATOS = { largo: { t: 'Largo', p: 3 }, medio: { t: 'Médio', p: 2 }, alto: { t: 'Alto', p: 4 / 3 } } as const

function EdBanner({ b, site }: { b: BlocoBanner; site: Site }) {
  const set = useBloco(site)
  return (
    <div className="space-y-6">
      <Grupo titulo="Formato">
        <Opcoes valor={b.formato} muda={(v) => set(b, { formato: v })} opcoes={(Object.keys(FORMATOS) as BlocoBanner['formato'][]).map((v) => ({ v, t: FORMATOS[v].t }))} />
      </Grupo>
      <Foto key={b.formato} rotulo="Foto do banner" valor={b.imagem} muda={(v) => set(b, { imagem: v })} max={2000} proporcao={FORMATOS[b.formato].p} dica="Ao escolher, você recorta no tamanho certinho do banner. Mudou o formato? Toque em Arrumar pra recortar de novo." />
      <Grupo titulo="Texto por cima (opcional)">
        <Campo rotulo="Título"><input className="inp" value={b.titulo} onChange={(e) => set(b, { titulo: e.target.value })} placeholder="Ex.: Salgados fresquinhos pra sua festa" maxLength={70} /></Campo>
        <Campo rotulo="Frase menor"><input className="inp" value={b.subtitulo} onChange={(e) => set(b, { subtitulo: e.target.value })} placeholder="Ex.: Encomendas a partir de 50 unidades" maxLength={120} /></Campo>
        <Campo rotulo="Texto do botão" dica="Deixe vazio pra não ter botão."><input className="inp" value={b.botao} onChange={(e) => set(b, { botao: e.target.value })} placeholder="Ex.: Fazer pedido" maxLength={30} /></Campo>
        {b.botao && <Campo rotulo="O botão leva pra"><EscolheAlvo valor={b.alvo} muda={(a) => set(b, { alvo: a })} site={site} /></Campo>}
      </Grupo>
    </div>
  )
}

function EdApresentacao({ b, site }: { b: BlocoApresentacao; site: Site }) {
  const set = useBloco(site)
  return (
    <div className="space-y-6">
      <Grupo titulo="O que aparece">
        <Chave rotulo="Foto ou logo" dica="Depois de um banner, ela fica sobreposta a ele." valor={b.logo} muda={(v) => set(b, { logo: v })} />
        <Chave rotulo="Frase de apresentação" valor={b.frase} muda={(v) => set(b, { frase: v })} />
      </Grupo>
      {b.logo && <FotoDoBloco b={b} site={site} />}
      <Grupo titulo="Nome e frase (valem pra todos os sites)"><EdTextos /></Grupo>
    </div>
  )
}

function EdProdutos({ b, site, vai }: { b: BlocoProdutos; site: Site; vai: Vai }) {
  const set = useBloco(site)
  const { estado } = useEstado()
  return (
    <div className="space-y-6">
      <Campo rotulo="Título (opcional)"><input className="inp" value={b.titulo} onChange={(e) => set(b, { titulo: e.target.value })} placeholder="Ex.: Nosso cardápio" maxLength={50} /></Campo>
      <Grupo titulo="Como os produtos aparecem">
        <Opcoes valor={b.estilo} muda={(v) => set(b, { estilo: v })} opcoes={[{ v: 'grade', t: 'Com fotos grandes' }, { v: 'lista', t: 'Em lista' }]} />
      </Grupo>
      <Chave rotulo="A cliente monta o pedido aqui" dica="Aparece o “Adicionar” em cada produto e o pedido chega pronto no seu WhatsApp." valor={b.pedidos} muda={(v) => set(b, { pedidos: v })} />
      <div className="rounded-[var(--r-sm)] p-4 space-y-2" style={{ background: 'var(--bg)' }}>
        <p className="text-sm">Produtos, preços, fotos e selos você muda em <b>{estado.marca.rotulos.produtos}</b>. Entrega, pedido mínimo e antecedência ficam na aba <b>Contato</b>, aqui em cima.</p>
        <button className="btn btn-g !min-h-10" onClick={() => vai('produtos')}><Tag size={17} /> Ir pros produtos</button>
      </div>
    </div>
  )
}

function EdDestaques({ b, site, vai }: { b: BlocoDestaques; site: Site; vai: Vai }) {
  const set = useBloco(site)
  const { estado } = useEstado()
  const Icone = ICONE_TIPO[estado.marca.tipo]
  const produtos = estado.produtos.filter((p) => p.noCardapio)
  const sel = b.produtos.filter((id) => produtos.some((p) => p.id === id))
  const alterna = (id: string) => set(b, { produtos: sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id].slice(0, 8) })
  return (
    <div className="space-y-5">
      <Campo rotulo="Título"><input className="inp" value={b.titulo} onChange={(e) => set(b, { titulo: e.target.value })} maxLength={50} /></Campo>
      {!produtos.length ? (
        <div className="space-y-3"><p className="muted">Você ainda não tem produtos no cardápio.</p><button className="btn btn-p" onClick={() => vai('produtos')}><Tag size={18} /> Cadastrar produtos</button></div>
      ) : (
        <Grupo titulo="Quais produtos">
          <p className="muted text-sm -mt-1">{sel.length ? `${sel.length} de até 8, na ordem que você tocou.` : 'Nenhum escolhido: aparecem sozinhos os 6 primeiros com foto. Toque pra escolher.'}</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {produtos.map((p) => {
              const n = sel.indexOf(p.id)
              return (
                <button key={p.id} className="ed-destaque" aria-pressed={n >= 0} onClick={() => alterna(p.id)}>
                  <span className="aspect-square suave grid place-items-center overflow-hidden rounded-[calc(var(--r-sm)-4px)]">{p.foto ? <img src={p.foto} alt="" className="size-full object-cover" /> : <Icone size={24} className="tinta-c opacity-60" />}</span>
                  <span className="text-xs font-bold truncate mt-1 block">{p.nome}</span>
                  {n >= 0 && <span className="ed-destaque-n">{n + 1}</span>}
                </button>
              )
            })}
          </div>
          {sel.length > 0 && <button className="btn btn-g !min-h-9 text-sm" onClick={() => set(b, { produtos: [] })}><X size={15} /> Limpar e escolher sozinho</button>}
        </Grupo>
      )}
    </div>
  )
}

function EdTexto({ b, site }: { b: BlocoTexto; site: Site }) {
  const set = useBloco(site)
  return (
    <div className="space-y-5">
      <Campo rotulo="Título"><input className="inp" value={b.titulo} onChange={(e) => set(b, { titulo: e.target.value })} placeholder="Ex.: Sobre nós" maxLength={60} /></Campo>
      <Campo rotulo="Texto" dica="Pode pular linha à vontade."><textarea className="inp !min-h-40" value={b.texto} onChange={(e) => set(b, { texto: e.target.value })} placeholder="Ex.: Comecei fazendo coxinha pra família em 2019. Hoje faço tudo fresquinho, com massa caseira e recheio caprichado." maxLength={1500} /></Campo>
      <Chave rotulo="Centralizar" valor={b.centro} muda={(v) => set(b, { centro: v })} />
    </div>
  )
}

const BOTAO_PADRAO: Record<Exclude<TipoBotao, 'outro' | 'site'>, { titulo: string; I: typeof AtSign; t: string }> = {
  whatsapp: { titulo: 'Fazer pedido no WhatsApp', I: MessageCircle, t: 'WhatsApp' },
  instagram: { titulo: 'Instagram', I: AtSign, t: 'Instagram' },
  mapa: { titulo: 'Como chegar', I: MapPin, t: 'Como chegar' },
}

function EdBotoes({ b: bloco, site }: { b: BlocoBotoes; site: Site }) {
  const { estado } = useEstado()
  const setB = useBloco(site)
  const { marca } = estado
  const outros = estado.sites.filter((s) => s.id !== site.id)
  const b = bloco.botoes
  const set = (botoes: BotaoLink[]) => setB(bloco, { botoes })
  const muda = (id: string, p: Partial<BotaoLink>) => set(b.map((x) => (x.id === id ? { ...x, ...p } : x)))
  const move = (i: number, d: number) => { const n = [...b]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; set(n) }
  const add = (tipo: TipoBotao, titulo: string, url = '') => set([...b, { id: uid(), tipo, titulo, url, ativo: true }])
  const faltam = (Object.keys(BOTAO_PADRAO) as (keyof typeof BOTAO_PADRAO)[]).filter((t) => !b.some((x) => x.tipo === t))
  const explica = (x: BotaoLink) => {
    if (x.tipo === 'whatsapp') return marca.whatsapp ? `Abre conversa com ${marca.whatsapp}` : null
    if (x.tipo === 'instagram') return marca.instagram ? `Abre @${marca.instagram.replace('@', '')}` : null
    if (x.tipo === 'mapa') return marca.endereco ? `Abre o mapa em: ${marca.endereco}` : null
    return ''
  }
  return (
    <div className="space-y-3">
      <p className="muted text-sm">O primeiro botão fica em destaque. Use as setas pra mudar a ordem.</p>
      {b.map((x, i) => {
        const falta = explica(x) === null
        const alvo = x.tipo === 'site' ? estado.sites.find((s) => s.id === x.url) : undefined
        return (
          <div key={x.id} className={`ed-botao ${x.ativo ? '' : 'desligado'}`}>
            <div className="flex flex-col gap-0.5 shrink-0">
              <button className="ed-seta" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir"><ArrowUp size={15} /></button>
              <button className="ed-seta" onClick={() => move(i, 1)} disabled={i === b.length - 1} aria-label="Descer"><ArrowDown size={15} /></button>
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <input className="inp !min-h-10 !py-1.5 font-bold" value={x.titulo} onChange={(e) => muda(x.id, { titulo: e.target.value })} aria-label="Texto do botão" placeholder="Texto do botão" />
              {x.tipo === 'outro' && <input className="inp !min-h-10 !py-1.5 text-sm" value={x.url} onChange={(e) => muda(x.id, { url: e.target.value })} placeholder="Endereço do link (ex.: ifood.com.br/minhaloja)" inputMode="url" aria-label="Endereço do link" />}
              {x.tipo === 'site' && (
                <select className="inp !min-h-10 !py-1.5 text-sm" value={x.url} onChange={(e) => muda(x.id, { url: e.target.value })} aria-label="Qual site">
                  <option value="">Escolha um dos seus sites</option>
                  {outros.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
                </select>
              )}
              {x.tipo === 'site' && alvo && !alvo.pub && <p className="text-xs font-bold" style={{ color: '#a26400' }}>Esse site ainda não está no ar. O botão aparece depois que você publicar ele.</p>}
              {falta ? <p className="text-xs font-bold flex items-center gap-1" style={{ color: '#a26400' }}><CircleAlert size={13} /> Falta preencher na aba Contato. Sem isso o botão não aparece.</p> : explica(x) ? <p className="muted text-xs truncate">{explica(x)}</p> : null}
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0">
              <label className="chave" title={x.ativo ? 'Aparecendo' : 'Escondido'}><input type="checkbox" checked={x.ativo} onChange={(e) => muda(x.id, { ativo: e.target.checked })} /><span /><span className="sr-only">Mostrar botão</span></label>
              <button className="ed-seta" onClick={() => set(b.filter((y) => y.id !== x.id))} aria-label="Apagar botão"><Trash2 size={15} /></button>
            </div>
          </div>
        )
      })}
      <div className="flex flex-wrap gap-2 pt-1">
        <button className="btn btn-s !min-h-10" onClick={() => add('outro', 'Novo link')}><Plus size={17} /> Link</button>
        {outros.length > 0 && <button className="btn btn-g !min-h-10" onClick={() => add('site', `Ver ${outros[0].nome.toLowerCase()}`, outros[0].id)}><Plus size={17} /> Outro site seu</button>}
        {faltam.map((t) => { const { I, titulo, t: nome } = BOTAO_PADRAO[t]; return <button key={t} className="btn btn-g !min-h-10" onClick={() => add(t, titulo)}><I size={16} /> {nome}</button> })}
      </div>
    </div>
  )
}

function EdGaleria({ b, site }: { b: BlocoGaleria; site: Site }) {
  const set = useBloco(site)
  const ref = useRef<HTMLInputElement>(null)
  const [ajustando, setAjustando] = useState<HTMLCanvasElement | null>(null)
  const [abrindo, setAbrindo] = useState(false)
  const move = (i: number, d: number) => { const n = [...b.fotos]; const j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; set(b, { fotos: n }) }
  return (
    <div className="space-y-5">
      <Campo rotulo="Título"><input className="inp" value={b.titulo} onChange={(e) => set(b, { titulo: e.target.value })} maxLength={50} /></Campo>
      <Grupo titulo={`Fotos (${b.fotos.length} de 6)`}>
        <div className="grid grid-cols-3 gap-2">
          {b.fotos.map((f, i) => (
            <div key={i} className="relative group">
              <img src={f} alt="" className="w-full aspect-square object-cover rounded-[var(--r-sm)]" />
              <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                <button className="ed-seta !w-7 !h-7" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Pra esquerda"><ArrowLeft size={14} /></button>
                <button className="ed-seta !w-7 !h-7" onClick={() => set(b, { fotos: b.fotos.filter((_, j) => j !== i) })} aria-label="Tirar foto"><Trash2 size={14} /></button>
                <button className="ed-seta !w-7 !h-7" onClick={() => move(i, 1)} disabled={i === b.fotos.length - 1} aria-label="Pra direita"><ArrowRight size={14} /></button>
              </div>
            </div>
          ))}
          {b.fotos.length < 6 && (
            <button className="aspect-square rounded-[var(--r-sm)] border-2 border-dashed grid place-items-center tinta-c suave" style={{ borderColor: 'color-mix(in oklab, var(--c) 45%, transparent)' }} onClick={() => ref.current?.click()} disabled={abrindo}>
              <span className="flex flex-col items-center gap-1 text-xs font-bold"><ImagePlus size={24} /> {abrindo ? 'Abrindo…' : 'Pôr foto'}</span>
            </button>
          )}
        </div>
        <p className="dica">Cada foto você recorta quadradinha. Dá pra mudar a ordem com as setas.</p>
      </Grupo>
      <input ref={ref} type="file" accept="image/*,.heic,.heif" hidden onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = ''
        if (!f) return
        setAbrindo(true)
        try { setAjustando(await abrirImagem(f)) } catch { alert('Não consegui abrir essa imagem. Tente tirar um print dela e escolher o print.') } finally { setAbrindo(false) }
      }} />
      {ajustando && <AjustarFoto fonte={ajustando} proporcao={1} saida={1080} fecha={() => setAjustando(null)} pronto={(v) => { set(b, { fotos: [...b.fotos, v].slice(0, 6) }); setAjustando(null) }} />}
    </div>
  )
}

function EdInfo({ b, site }: { b: BlocoInfo; site: Site }) {
  const set = useBloco(site)
  const { m, set: setM } = useMarca()
  return (
    <div className="space-y-5">
      <Campo rotulo="Título"><input className="inp" value={b.titulo} onChange={(e) => set(b, { titulo: e.target.value })} maxLength={50} /></Campo>
      <Campo rotulo="Horário de funcionamento"><input className="inp" value={b.horario} onChange={(e) => set(b, { horario: e.target.value })} placeholder="Ex.: Seg a sáb, das 9h às 18h" maxLength={120} /></Campo>
      <Chave rotulo="Mostrar endereço e “Como chegar”" valor={b.endereco} muda={(v) => set(b, { endereco: v })} />
      {b.endereco && <Campo rotulo="Endereço" dica="Vale pra todos os seus sites."><input className="inp" value={m.endereco} onChange={(e) => setM({ endereco: e.target.value })} placeholder="Ex.: Rua das Flores, 120 - Centro" /></Campo>}
    </div>
  )
}

function EdChamada({ b, site }: { b: BlocoChamada; site: Site }) {
  const set = useBloco(site)
  const { m } = useMarca()
  return (
    <div className="space-y-5">
      <Campo rotulo="Título"><input className="inp" value={b.titulo} onChange={(e) => set(b, { titulo: e.target.value })} placeholder="Ex.: Faça sua encomenda!" maxLength={70} /></Campo>
      <Campo rotulo="Frase menor (opcional)"><input className="inp" value={b.texto} onChange={(e) => set(b, { texto: e.target.value })} placeholder="Ex.: Respondemos rapidinho" maxLength={120} /></Campo>
      <Campo rotulo="Texto do botão" dica="O botão abre uma conversa no seu WhatsApp."><input className="inp" value={b.botao} onChange={(e) => set(b, { botao: e.target.value })} maxLength={30} /></Campo>
      {!m.whatsapp && <p className="text-sm font-bold flex items-center gap-1.5" style={{ color: '#a26400' }}><CircleAlert size={15} /> Coloque seu WhatsApp na aba Contato pro botão aparecer.</p>}
    </div>
  )
}

function EdRodape({ b, site }: { b: BlocoRodape; site: Site }) {
  const set = useBloco(site)
  const { m, set: setM } = useMarca()
  const ano = new Date().getFullYear()
  return (
    <div className="space-y-6">
      <Grupo titulo="O que aparece">
        <Chave rotulo="Foto e nome" valor={b.logo} muda={(v) => set(b, { logo: v })} />
        <Chave rotulo="Ícones das redes sociais" valor={b.redes} muda={(v) => set(b, { redes: v })} />
        <Chave rotulo="Telefone, endereço e horário" valor={b.contato} muda={(v) => set(b, { contato: v })} />
      </Grupo>
      {b.logo && <FotoDoBloco b={b} site={site} />}
      <Grupo titulo="Textos">
        <Campo rotulo="Frase sobre o negócio (opcional)"><textarea className="inp" value={b.texto} onChange={(e) => set(b, { texto: e.target.value })} placeholder="Ex.: Salgados artesanais feitos com carinho desde 2019." maxLength={300} /></Campo>
        {b.contato && <Campo rotulo="Horário (opcional)"><input className="inp" value={b.horario} onChange={(e) => set(b, { horario: e.target.value })} placeholder="Ex.: Seg a sáb, das 9h às 18h" maxLength={120} /></Campo>}
        <Campo rotulo="Última linha" dica="Vazio = mostra o ano e o nome do negócio."><input className="inp" value={b.copyright} onChange={(e) => set(b, { copyright: e.target.value })} placeholder={`© ${ano} ${m.nome}`} maxLength={80} /></Campo>
      </Grupo>
      <Grupo titulo="Redes e contato (valem pra todos os sites)">
        <div className="grid sm:grid-cols-2 gap-3">
          <Campo rotulo="WhatsApp"><input className="inp" value={m.whatsapp} onChange={(e) => setM({ whatsapp: e.target.value })} placeholder="(11) 90000-0000" inputMode="tel" /></Campo>
          <Campo rotulo="Instagram"><input className="inp" value={m.instagram} onChange={(e) => setM({ instagram: e.target.value })} placeholder="@seuperfil" /></Campo>
          <Campo rotulo="Facebook"><input className="inp" value={m.facebook ?? ''} onChange={(e) => setM({ facebook: e.target.value })} placeholder="nome da página" /></Campo>
          <Campo rotulo="TikTok"><input className="inp" value={m.tiktok ?? ''} onChange={(e) => setM({ tiktok: e.target.value })} placeholder="@seuperfil" /></Campo>
        </div>
        <Campo rotulo="Endereço"><input className="inp" value={m.endereco} onChange={(e) => setM({ endereco: e.target.value })} placeholder="Ex.: Rua das Flores, 120 - Centro" /></Campo>
      </Grupo>
    </div>
  )
}
