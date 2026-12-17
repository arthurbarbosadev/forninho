import { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import { Check, Copy, Download, ExternalLink, Eye, Globe, Image as ImageIcon, LayoutGrid, Link2, MessageCircle, Palette, Phone, RefreshCw, ShoppingBag, Smartphone, Store, Tag, Trash2, Type, CircleAlert, QrCode } from 'lucide-react'
import { useEstado } from '../store'
import { Titulo } from '../ui'
import { VisualCardapio, type SecaoCardapio } from '../VisualCardapio'
import { EdCapa, EdContato, EdCores, EdFormato, EdLetras, EdLogo, EdPedidos, EdTextos } from './editores'
import { ICONE_TIPO } from '../marca'
import { SLUG_OK, VENDE, assinatura, enderecoLivre, linkPublico, montarPublicacao, novoToken, SELOS, precoTexto, publicar, slugDe, tirarDoAr } from '../online'
import type { Vai } from '../App'

export default function Cardapio({ vai }: { vai: Vai }) {
  const { estado } = useEstado()
  const { marca, produtos } = estado
  const ref = useRef<HTMLDivElement>(null)
  const [baixando, setBaixando] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const visiveis = produtos.filter((p) => p.noCardapio)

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
      estado.link ? `Peça pelo link: ${linkPublico(estado.link.slug)}` : '',
      marca.whatsapp ? `WhatsApp: ${marca.whatsapp}` : '',
      marca.instagram ? `Instagram: @${marca.instagram.replace('@', '')}` : '',
    ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n').trim()
  }

  const baixar = async () => {
    if (!ref.current) return
    setBaixando(true)
    try {
      const url = await toPng(ref.current, { pixelRatio: 2, cacheBust: true, backgroundColor: getComputedStyle(ref.current).backgroundColor })
      const a = document.createElement('a')
      a.href = url
      a.download = `cardapio-${slugDe(marca.nome)}.png`
      a.click()
    } catch {
      alert('Não consegui gerar a imagem. Tente de novo.')
    } finally {
      setBaixando(false)
    }
  }
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto()); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } catch { alert(texto()) }
  }
  const [secao, setSecao] = useState<SecaoCardapio | 'produtos'>('banner')
  const painel = useRef<HTMLDivElement>(null)
  const story = useRef<HTMLDivElement>(null)
  const abrir = (s: SecaoCardapio) => {
    setSecao(s)
    if (window.innerWidth < 1024) painel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const baixarStory = async () => {
    if (!story.current) return
    setBaixando(true)
    try {
      const url = await toPng(story.current, { pixelRatio: 3, cacheBust: true })
      const a = document.createElement('a')
      a.href = url
      a.download = `story-${slugDe(marca.nome)}.png`
      a.click()
    } catch { alert('Não consegui gerar a imagem. Tente de novo.') } finally { setBaixando(false) }
  }

  const SECOES: { v: SecaoCardapio | 'produtos'; t: string; I: typeof ImageIcon }[] = [
    { v: 'banner', t: 'Banner', I: ImageIcon },
    { v: 'logo', t: 'Logo e nome', I: Store },
    { v: 'cores', t: 'Cores', I: Palette },
    { v: 'letras', t: 'Letras', I: Type },
    { v: 'formato', t: 'Formato', I: LayoutGrid },
    { v: 'contato', t: 'Contato', I: Phone },
    { v: 'pedidos', t: 'Pedidos', I: ShoppingBag },
    { v: 'produtos', t: 'Produtos', I: Tag },
  ]

  return (
    <div>
      <Titulo titulo={marca.rotulos.cardapio} sub="Monte o seu cardápio: toque no que quer mudar e veja na hora. Depois crie o link pras clientes pedirem pelo WhatsApp." />

      <MeuLink vai={vai} />

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_32rem] lg:gap-8 items-start">
        {/* editor */}
        <div ref={painel} className="scroll-mt-20 lg:sticky lg:top-6 space-y-4 mb-5">
          <div className="flex gap-2 overflow-x-auto sem-barra pb-1 lg:flex-wrap">
            {SECOES.map(({ v, t, I }) => (
              <button key={v} className="chip shrink-0 !py-2.5" aria-pressed={secao === v} onClick={() => setSecao(v)}><I size={17} /> {t}</button>
            ))}
          </div>
          <section className="card p-5 space-y-5">
            {secao === 'banner' && <EdCapa />}
            {secao === 'logo' && <><EdLogo /><EdTextos /></>}
            {secao === 'cores' && <><EdCores /><p className="dica">As cores valem pro app também.</p></>}
            {secao === 'letras' && <EdLetras />}
            {secao === 'formato' && <EdFormato comEstilo />}
            {secao === 'contato' && <EdContato />}
            {secao === 'pedidos' && <EdPedidos />}
            {secao === 'produtos' && (
              <div className="space-y-3">
                <p>Os produtos, preços, fotos e selos (Promoção, Novidade, Mais pedido, Esgotado) você muda em <b>{marca.rotulos.produtos}</b>. Dá pra vender {Object.values(VENDE).map((v) => v.t.toLowerCase()).join(', ')}.</p>
                <p className="muted text-sm">Pra esconder um produto do cardápio sem apagar, desmarque “No cardápio” nele.</p>
                <button className="btn btn-p" onClick={() => vai('produtos')}><Tag size={18} /> Ir pros produtos</button>
              </div>
            )}
          </section>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-s" onClick={baixar} disabled={baixando}><Download size={19} /> {baixando ? 'Gerando…' : 'Baixar imagem'}</button>
            <button className="btn btn-s" onClick={baixarStory} disabled={baixando}><Smartphone size={19} /> Imagem pro Story</button>
            <a className="btn btn-g" href={`https://wa.me/?text=${encodeURIComponent(texto())}`} target="_blank" rel="noreferrer"><MessageCircle size={19} /> Mandar em texto</a>
            <button className="btn btn-g" onClick={copiar}><Copy size={19} /> {copiado ? 'Copiado!' : 'Copiar texto'}</button>
          </div>
        </div>

        {/* prévia */}
        <div className="mx-auto w-full max-w-[32rem]">
          <p className="muted text-sm font-bold text-center mb-2 flex items-center justify-center gap-1.5"><Eye size={16} /> Assim as clientes veem. Toque no banner, na logo ou no rodapé pra editar.</p>
          <VisualCardapio ref={ref} marca={marca} produtos={visiveis} editar={abrir} vazio={<div><button className="btn btn-s mt-3" onClick={() => vai('produtos')}>Cadastrar produtos</button></div>} />
        </div>
      </div>

      {/* arte do Story (fica fora da tela, só pra gerar a imagem) */}
      <div aria-hidden style={{ position: 'fixed', left: -9999, top: 0 }}>
        <Story ref={story} link={estado.link ? linkPublico(estado.link.slug).replace(/^https?:\/\//, '') : ''} />
      </div>
    </div>
  )
}

function MeuLink({ vai }: { vai: Vai }) {
  const { estado, muda } = useEstado()
  const { marca, link } = estado
  const [slug, setSlug] = useState(() => link?.slug ?? slugDe(marca.nome))
  const [livre, setLivre] = useState<null | boolean | 'checando'>(null)
  const [motivo, setMotivo] = useState('')
  const [trabalhando, setTrabalhando] = useState<'' | 'publicando' | 'apagando'>('')
  const [erro, setErro] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [qr, setQr] = useState(false)
  const assin = useMemo(() => assinatura(estado), [estado])
  const mudou = !!link && link.assinatura !== assin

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
    if (!marca.whatsapp.replace(/\D/g, '')) { setErro('Coloque seu WhatsApp em Personalizar antes. É pra ele que os pedidos vão chegar.'); return }
    setTrabalhando('publicando'); setErro('')
    try {
      const token = link?.token ?? novoToken()
      const alvo = novo ? slug : link!.slug
      const dados = await montarPublicacao(estado)
      await publicar(alvo, token, dados)
      muda((s) => ({ ...s, link: { slug: alvo, token, publicadoEm: new Date().toISOString(), assinatura: assinatura(s) } }))
    } catch (e) {
      setErro((e as Error).message)
    } finally {
      setTrabalhando('')
    }
  }
  const apagar = async () => {
    if (!link || !confirm('Tirar seu cardápio do ar? O link para de funcionar pras clientes.')) return
    setTrabalhando('apagando'); setErro('')
    try { await tirarDoAr(link.slug, link.token); muda((s) => ({ ...s, link: null })) } catch (e) { setErro((e as Error).message) } finally { setTrabalhando('') }
  }

  if (!link) {
    return (
      <section className="card p-5 mb-5" style={{ borderColor: 'var(--c)', borderWidth: 2 }}>
        <div className="flex items-start gap-3">
          <div className="rounded-full p-2.5 shrink-0" style={{ background: 'var(--c)', color: 'var(--c-ink)' }}><Globe size={22} /></div>
          <div className="flex-1 min-w-0">
            <h2 className="titulo text-xl font-extrabold">Crie o link do seu cardápio</h2>
            <p className="muted text-sm mt-0.5">As clientes abrem no celular, escolhem e o pedido chega pronto no seu WhatsApp.</p>
          </div>
        </div>
        <label className="rot mt-4">Escolha o seu endereço</label>
        <div className="flex items-stretch rounded-[var(--r-sm)] overflow-hidden border-[1.5px] linha focus-within:border-[var(--c)]" style={{ background: 'var(--campo)' }}>
          <span className="px-3 grid place-items-center muted text-sm font-bold whitespace-nowrap" style={{ background: 'var(--bg)' }}>{location.host}/</span>
          <input className="flex-1 min-w-0 px-3 py-3 outline-none bg-transparent font-bold" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} maxLength={40} aria-label="Endereço do cardápio" />
        </div>
        <p className="dica min-h-5 font-bold" style={{ color: livre === true ? '#1d6a3f' : livre === false ? '#c62f2f' : undefined }}>
          {livre === 'checando' ? 'Conferindo…' : livre === true ? '✓ Esse endereço está livre!' : motivo}
        </p>
        {!marca.whatsapp && (
          <div className="card p-3 mt-2 flex items-center gap-2 text-sm status-fazer"><CircleAlert size={18} className="shrink-0" /> <span className="flex-1">Falta o seu WhatsApp, pra onde os pedidos vão.</span><button className="btn btn-g !min-h-9 text-sm" onClick={() => vai('personalizar')}>Colocar</button></div>
        )}
        {erro && <p className="text-sm font-bold mt-2" style={{ color: '#c62f2f' }}>{erro}</p>}
        <button className="btn btn-p w-full mt-3" onClick={() => publicarAgora(true)} disabled={livre !== true || !!trabalhando}>
          <Link2 size={20} /> {trabalhando ? 'Criando seu link…' : 'Criar meu link'}
        </button>
      </section>
    )
  }

  const url = linkPublico(link.slug)
  const msg = `Olá! Veja o cardápio de ${marca.nome} e faça seu pedido por aqui: ${url}`
  return (
    <section className="card p-5 mb-5 space-y-3" style={{ borderColor: 'var(--c)', borderWidth: 2 }}>
      <div className="flex items-start gap-3">
        <div className="rounded-full p-2.5 shrink-0" style={{ background: 'var(--c)', color: 'var(--c-ink)' }}><Globe size={22} /></div>
        <div className="flex-1 min-w-0">
          <h2 className="titulo text-xl font-extrabold">Seu cardápio está no ar</h2>
          <a href={url} target="_blank" rel="noreferrer" className="font-extrabold tinta-c break-all underline underline-offset-2">{url.replace(/^https?:\/\//, '')}</a>
        </div>
      </div>
      {mudou ? (
        <div className="card p-3 flex flex-wrap items-center gap-2 status-fazer">
          <RefreshCw size={18} /> <span className="flex-1 font-bold">Você mudou coisas no cardápio. Atualize pra suas clientes verem.</span>
          <button className="btn btn-p" onClick={() => publicarAgora(false)} disabled={!!trabalhando}>{trabalhando === 'publicando' ? 'Atualizando…' : 'Atualizar meu link'}</button>
        </div>
      ) : (
        <p className="text-sm font-bold flex items-center gap-1.5" style={{ color: '#1d6a3f' }}><Check size={16} /> Tudo atualizado.</p>
      )}
      {erro && <p className="text-sm font-bold" style={{ color: '#c62f2f' }}>{erro}</p>}
      <div className="flex flex-wrap gap-2">
        <a className="btn btn-p" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer"><MessageCircle size={20} /> Mandar no WhatsApp</a>
        <button className="btn btn-s" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2000) } catch { prompt('Copie o link:', url) } }}><Copy size={19} /> {copiado ? 'Copiado!' : 'Copiar link'}</button>
        <a className="btn btn-g" href={url} target="_blank" rel="noreferrer"><ExternalLink size={19} /> Abrir</a>
        <button className="btn btn-g" onClick={() => setQr((q) => !q)}><QrCode size={19} /> QR Code</button>
      </div>
      {qr && (
        <div className="card p-4 flex flex-col items-center gap-2 text-center">
          <img src={`https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=10&data=${encodeURIComponent(url)}`} alt="QR Code do cardápio" className="size-48 rounded-lg bg-white" />
          <p className="muted text-sm">Imprima e cole no balcão, na caixinha ou no cartão. A cliente aponta a câmera e abre o cardápio.</p>
          <a className="btn btn-g" href={`https://api.qrserver.com/v1/create-qr-code/?size=1000x1000&margin=20&format=png&data=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer" download><Download size={18} /> Baixar QR Code</a>
        </div>
      )}
      <div className="pt-2 border-t linha flex justify-end">
        <button className="btn btn-perigo !min-h-10 text-sm" onClick={apagar} disabled={!!trabalhando}><Trash2 size={16} /> Tirar do ar</button>
      </div>
    </section>
  )
}

/** arte 9:16 pro Story do Instagram/WhatsApp (gerada em 1080×1920) */
const Story = forwardRef<HTMLDivElement, { link: string }>(function Story({ link }, ref) {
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
        {marca.logo ? <img src={marca.logo} alt="" className="size-20 rounded-full object-cover" style={{ border: '4px solid var(--card)' }} /> : <div className="size-20 rounded-full grid place-items-center" style={{ background: 'var(--card)', color: 'var(--c)' }}><Icone size={38} /></div>}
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
