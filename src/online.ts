import type { Alvo, Bloco, Estado, Marca, Produto, SeoSite, Selo, Site, TipoBotao, TipoSite, VendePor } from './tipos'
import { codificar, dinheiro, linkWhats } from './util'
import { ErroSupabase, enviarFoto, rpc, sessaoGuardada } from './supabase'

export const SLUG_OK = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/

export const VENDE: Record<VendePor, { t: string; fator: number; sufixo: string; um: string; varios: string }> = {
  unidade: { t: 'Por unidade', fator: 1, sufixo: '', um: 'unidade', varios: 'unidades' },
  duzia: { t: 'Por dúzia', fator: 12, sufixo: ' a dúzia', um: 'dúzia', varios: 'dúzias' },
  cento: { t: 'Por cento', fator: 100, sufixo: ' o cento', um: 'cento', varios: 'centos' },
}

export const SELOS: Record<Exclude<Selo, ''>, { t: string; bg: string; cor: string }> = {
  novidade: { t: 'Novidade', bg: '#2f6fcf', cor: '#fff' },
  promocao: { t: 'Promoção', bg: '#d23a3a', cor: '#fff' },
  'mais-pedido': { t: 'Mais pedido', bg: '#b08a2e', cor: '#fff' },
  esgotado: { t: 'Esgotado', bg: '#55505a', cor: '#fff' },
}

export type ProdutoPublico = Pick<Produto, 'id' | 'nome' | 'categoria' | 'descricao' | 'foto' | 'preco' | 'selo' | 'vendePor'>
export type MarcaPublica = Pick<
  Marca,
  'nome' | 'tipo' | 'descricao' | 'logo' | 'capa' | 'cor' | 'fundo' | 'fonte' | 'fonteTitulo' | 'arredondado' | 'whatsapp' | 'instagram' | 'facebook' | 'tiktok' | 'endereco' | 'recado' | 'estiloCardapio' | 'mostrarRodape' | 'catProdutos' | 'aceitandoPedidos' | 'avisoFechado' | 'taxaEntrega' | 'pedidoMinimo' | 'antecedencia' | 'fazEntrega'
>
export type BotaoPublico = { tipo: TipoBotao; titulo: string; url: string }
/** o que vai pro ar. Sem "tipo" (publicado antes dos vários sites) é cardápio */
export type CardapioPublico = {
  v: 1 | 2
  tipo?: TipoSite
  marca: MarcaPublica
  produtos: ProdutoPublico[]
  botoes?: BotaoPublico[]
  sobre?: string
  horario?: string
  /** vitrine: link do cardápio pra fazer pedido */
  pedirEm?: string
  /** a página em blocos (v3). Os links já vêm resolvidos em endereço de verdade */
  blocos?: Bloco[]
  whatsFlutuante?: boolean
  seo?: SeoSite
}
export const tipoDe = (d: CardapioPublico): TipoSite => d.tipo ?? 'cardapio'

export const linkInstagram = (u: string) => `https://instagram.com/${u.replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/.*$/, '')}`
export const linkTiktok = (u: string) => `https://www.tiktok.com/@${u.replace(/^@/, '').replace(/^https?:\/\/(www\.)?tiktok\.com\/@?/, '').replace(/\/.*$/, '')}`
export const linkFacebook = (u: string) => (/^https?:\/\//.test(u) ? u : `https://facebook.com/${u.replace(/^@/, '').replace(/^(www\.)?facebook\.com\//, '')}`)
export const linkMapa = (end: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(end)}`
const comHttp = (u: string) => (/^https?:\/\//i.test(u.trim()) ? u.trim() : u.trim() ? `https://${u.trim()}` : '')

export const precoPacote = (p: Pick<Produto, 'preco' | 'vendePor'>) => p.preco * VENDE[p.vendePor ?? 'unidade'].fator
export const precoTexto = (p: Pick<Produto, 'preco' | 'vendePor'>) => dinheiro(precoPacote(p)) + VENDE[p.vendePor ?? 'unidade'].sufixo
export const qtdTexto = (n: number, v: VendePor) => (v === 'unidade' ? `${n}×` : `${n} ${n === 1 ? VENDE[v].um : VENDE[v].varios} de`)

export function slugDe(nome: string) {
  return nome
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 30) || 'meucardapio'
}

export function novoToken() {
  const b = new Uint8Array(32)
  crypto.getRandomValues(b)
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}

/** só o que vai pro ar: nada de custo, receita, encomenda ou gasto.
 *  Os destinos dos botões viram endereço de verdade. previa = true mantém o que ainda não tem endereço (pra prévia do editor) */
export function recorte(e: Estado, site: Site, previa = false): CardapioPublico {
  const m = e.marca
  const t = site.tema
  const marca: MarcaPublica = {
    nome: m.nome, tipo: m.tipo, descricao: m.descricao, logo: site.logo, capa: m.capa, cor: t.cor, fundo: t.fundo, fonte: t.fonte, fonteTitulo: t.fonteTitulo,
    arredondado: t.arredondado, whatsapp: m.whatsapp, instagram: m.instagram, facebook: m.facebook ?? '', tiktok: m.tiktok ?? '', endereco: m.endereco, recado: m.recado, estiloCardapio: m.estiloCardapio,
    mostrarRodape: true, catProdutos: m.catProdutos, aceitandoPedidos: m.aceitandoPedidos, avisoFechado: m.avisoFechado,
    taxaEntrega: m.taxaEntrega, pedidoMinimo: m.pedidoMinimo, antecedencia: m.antecedencia, fazEntrega: m.fazEntrega,
  }
  const publico = (p: Produto): ProdutoPublico => ({ id: p.id, nome: p.nome, categoria: p.categoria, descricao: p.descricao, foto: p.foto, preco: p.preco, selo: p.selo, vendePor: p.vendePor })
  const noCardapio = e.produtos.filter((p) => p.noCardapio)
  const visiveis = site.blocos.filter((b) => !b.oculto)
  const urlDoSite = (id: string) => { const s = e.sites.find((x) => x.id === id); return s?.pub ? linkPublico(s.pub.slug) : '' }
  const whats = (txt: string) => (m.whatsapp ? linkWhats(m.whatsapp, txt) : '')
  const href = (a: Alvo): string => {
    if (!a) return ''
    if (a.startsWith('#')) return visiveis.some((b) => `#${b.id}` === a) ? `#b-${a.slice(1)}` : ''
    if (a === 'whats') return whats(`Olá, ${m.nome}! Vim pelo seu site.`)
    if (a.startsWith('site:')) return urlDoSite(a.slice(5))
    return comHttp(a)
  }

  const blocos = visiveis.map((b): Bloco => {
    switch (b.tipo) {
      case 'cabecalho': return { ...b, menu: b.menu.map((i) => ({ ...i, alvo: href(i.alvo) })).filter((i) => i.texto.trim() && (previa || i.alvo)) }
      case 'banner': return { ...b, imagem: b.imagem ?? m.capa, alvo: href(b.alvo) }
      case 'botoes': return {
        ...b,
        botoes: b.botoes.filter((x) => x.ativo).map((x) => ({
          ...x,
          titulo: x.titulo.trim() || 'Link',
          url: x.tipo === 'whatsapp' ? whats(`Olá, ${m.nome}! Vim pelo seu link.`)
            : x.tipo === 'instagram' ? (m.instagram ? linkInstagram(m.instagram) : '')
            : x.tipo === 'mapa' ? (m.endereco ? linkMapa(m.endereco) : '')
            : x.tipo === 'site' ? urlDoSite(x.url)
            : comHttp(x.url),
        })).filter((x) => previa || x.url),
      }
      case 'destaques': {
        const escolhidos = b.produtos.filter((id) => noCardapio.some((p) => p.id === id))
        return { ...b, produtos: escolhidos.length ? escolhidos : noCardapio.filter((p) => p.foto && p.selo !== 'esgotado').slice(0, 6).map((p) => p.id) }
      }
      default: return b
    }
  })
  const usaProdutos = blocos.some((b) => b.tipo === 'produtos' || b.tipo === 'destaques')
  return { v: 2, tipo: site.tipo, marca, produtos: usaProdutos ? noCardapio.map(publico) : [], blocos, whatsFlutuante: site.whatsFlutuante, seo: site.seo }
}

/** passa cada foto dos blocos por f (reduzir, subir pro Storage...) */
async function fotosDosBlocos(blocos: Bloco[] | undefined, f: (foto: string | null, redonda?: boolean) => Promise<string | null>): Promise<Bloco[] | undefined> {
  if (!blocos) return blocos
  return Promise.all(blocos.map(async (b): Promise<Bloco> => {
    if (b.tipo === 'banner') return { ...b, imagem: await f(b.imagem) }
    if ((b.tipo === 'cabecalho' || b.tipo === 'apresentacao' || b.tipo === 'rodape') && b.foto) return { ...b, foto: await f(b.foto, true) }
    if (b.tipo === 'galeria') return { ...b, fotos: (await Promise.all(b.fotos.map((x) => f(x)))).filter((x): x is string => !!x) }
    return b
  }))
}

/** impressão digital do que está no cardápio, pra saber se mudou desde a última publicação */
export function assinatura(e: Estado, site: Site) {
  const s = JSON.stringify(recorte(e, site))
  let h1 = 5381, h2 = 52711
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    h1 = (h1 * 33) ^ c
    h2 = (h2 * 33) ^ c
  }
  return `${s.length}-${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}`
}

/** deixa a foto no tamanho do cardápio. Se já está pequena e leve, vai como está (sem perder qualidade de novo) */
function reduz(dataUrl: string | null, max: number, q: number, transparente = false): Promise<string | null> {
  if (!dataUrl) return Promise.resolve(null)
  // já está na nuvem: foi reduzida quando subiu
  if (!dataUrl.startsWith('data:')) return Promise.resolve(dataUrl)
  return new Promise((ok) => {
    const img = new Image()
    img.onload = () => {
      const leve = /^data:image\/(webp|jpeg)/.test(dataUrl) || (transparente && dataUrl.startsWith('data:image/png'))
      if (Math.max(img.width, img.height) <= max && leve && dataUrl.length < max * max * 0.35) return ok(dataUrl)
      const esc = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * esc)
      c.height = Math.round(img.height * esc)
      const ctx = c.getContext('2d')!
      ctx.imageSmoothingQuality = 'high'
      if (!transparente) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height) }
      ctx.drawImage(img, 0, 0, c.width, c.height)
      ok(codificar(c, q, transparente))
    }
    img.onerror = () => ok(null)
    img.src = dataUrl
  })
}

// tamanho das fotos no cardápio (cada uma vira um arquivo no Storage, carregado só quando aparece na tela)
const TAMANHO = { logo: 512, capa: 1800, foto: 1080, q: 0.86 }

/** prepara o cardápio pra publicar: fotos no tamanho certo */
export async function montarPublicacao(e: Estado, site: Site): Promise<CardapioPublico> {
  const r = recorte(e, site)
  const n = TAMANHO
  const [logo, capa] = await Promise.all([reduz(r.marca.logo, n.logo, n.q, true), reduz(r.marca.capa, n.capa, n.q)])
  const produtos = await Promise.all(r.produtos.map(async (p) => ({ ...p, foto: await reduz(p.foto, n.foto, n.q) })))
  const blocos = await fotosDosBlocos(r.blocos, (f, redonda) => (redonda ? reduz(f, n.logo, n.q, true) : reduz(f, n.capa, n.q)))
  return { ...r, marca: { ...r.marca, logo, capa }, produtos, blocos }
}

const EXT: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }

/** troca cada foto (data:...) pelo endereço dela no Storage. O nome é o "DNA" da foto: foto repetida não sobe de novo */
async function subirFotos(d: CardapioPublico, uid: string): Promise<CardapioPublico> {
  const feitas = new Map<string, Promise<string | null>>()
  const sobe = (foto: string | null): Promise<string | null> => {
    if (!foto || !foto.startsWith('data:')) return Promise.resolve(foto)
    if (!feitas.has(foto)) feitas.set(foto, (async () => {
      const blob = await (await fetch(foto)).blob()
      if (!EXT[blob.type]) return null
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())), (x) => x.toString(16).padStart(2, '0')).join('')
      return enviarFoto(`${uid}/${hash.slice(0, 40)}.${EXT[blob.type]}`, blob)
    })())
    return feitas.get(foto)!
  }
  // sobe de 4 em 4 pra não engasgar a internet do celular
  const produtos: CardapioPublico['produtos'] = []
  for (let i = 0; i < d.produtos.length; i += 4) {
    produtos.push(...(await Promise.all(d.produtos.slice(i, i + 4).map(async (p) => ({ ...p, foto: await sobe(p.foto) })))))
  }
  const [logo, capa] = await Promise.all([sobe(d.marca.logo), sobe(d.marca.capa)])
  const blocos = await fotosDosBlocos(d.blocos, sobe)
  return { ...d, marca: { ...d.marca, logo, capa }, produtos, blocos }
}

const ERROS: Record<string, string> = {
  endereco_invalido: 'Use só letras, números e tracinho (3 a 40 caracteres).',
  endereco_reservado: 'Esse endereço é reservado. Escolha outro.',
  endereco_em_uso: 'Esse endereço já é de outra pessoa. Escolha outro.',
  dados_invalidos: 'O site ficou grande demais. Tente de novo.',
  limite_cardapios: 'Você já tem 3 sites no ar. Tire um do ar antes de publicar outro.',
  sem_licenca: 'Seu acesso não foi confirmado. Saia e entre de novo com o e-mail da compra.',
  sem_sessao: 'Entre de novo na sua conta pra publicar.',
  sem_internet: 'Sem conexão. Confira a internet e tente de novo.',
}
function traduz(e: unknown): never {
  const c = e instanceof ErroSupabase ? e.codigo : ''
  throw new Error(ERROS[Object.keys(ERROS).find((k) => c.includes(k)) ?? ''] ?? 'Não consegui publicar agora. Tente de novo.')
}

export async function enderecoLivre(slug: string): Promise<{ livre: boolean; motivo?: string }> {
  const livre = await rpc<boolean>('cardapio_livre', { p_slug: slug })
  return { livre, motivo: livre ? undefined : 'Esse endereço já está em uso ou é reservado. Tente outro.' }
}

export async function publicar(slug: string, token: string, dados: CardapioPublico) {
  try {
    const s = await sessaoGuardada()
    if (!s) throw new ErroSupabase('sem_sessao')
    const leve = await subirFotos(dados, s.user_id)
    return await rpc<string>('publicar_meu_cardapio', { p_slug: slug, p_dados: leve, p_token: token })
  } catch (e) { return traduz(e) }
}

export async function tirarDoAr(slug: string, token: string) {
  try { return await rpc<boolean>('apagar_meu_cardapio', { p_slug: slug, p_token: token }) } catch (e) { return traduz(e) }
}

/** o servidor já manda o cardápio dentro da página; se não veio, busca */
export async function buscarCardapio(slug: string): Promise<{ dados: CardapioPublico; atualizado_em: string } | null> {
  const el = document.getElementById('cardapio-dados')
  if (el?.textContent) {
    try {
      const d = JSON.parse(el.textContent) as { slug: string; dados: CardapioPublico; atualizado_em: string }
      if (d.slug === slug) return d
    } catch { /* busca abaixo */ }
  }
  const r = await fetch(`/api/cardapio?slug=${encodeURIComponent(slug)}`)
  if (r.status === 404) return null
  if (!r.ok) throw new Error('falha')
  return r.json()
}

export const linkPublico = (slug: string) => `${location.origin}/${slug}`
