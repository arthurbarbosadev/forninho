import type { Estado, Marca, Produto, Selo, VendePor } from './tipos'
import { codificar, dinheiro } from './util'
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
  'nome' | 'tipo' | 'descricao' | 'logo' | 'capa' | 'cor' | 'fundo' | 'fonte' | 'fonteTitulo' | 'arredondado' | 'whatsapp' | 'instagram' | 'endereco' | 'recado' | 'estiloCardapio' | 'mostrarRodape' | 'catProdutos' | 'aceitandoPedidos' | 'avisoFechado' | 'taxaEntrega' | 'pedidoMinimo' | 'antecedencia' | 'fazEntrega'
>
export type CardapioPublico = { v: 1; marca: MarcaPublica; produtos: ProdutoPublico[] }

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

/** só o que vai pro ar: nada de custo, receita, encomenda ou gasto */
function recorte(e: Estado): CardapioPublico {
  const m = e.marca
  return {
    v: 1,
    marca: {
      nome: m.nome, tipo: m.tipo, descricao: m.descricao, logo: m.logo, capa: m.capa, cor: m.cor, fundo: m.fundo, fonte: m.fonte, fonteTitulo: m.fonteTitulo,
      arredondado: m.arredondado, whatsapp: m.whatsapp, instagram: m.instagram, endereco: m.endereco, recado: m.recado, estiloCardapio: m.estiloCardapio,
      mostrarRodape: true, catProdutos: m.catProdutos, aceitandoPedidos: m.aceitandoPedidos, avisoFechado: m.avisoFechado,
      taxaEntrega: m.taxaEntrega, pedidoMinimo: m.pedidoMinimo, antecedencia: m.antecedencia, fazEntrega: m.fazEntrega,
    },
    produtos: e.produtos.filter((p) => p.noCardapio).map((p) => ({ id: p.id, nome: p.nome, categoria: p.categoria, descricao: p.descricao, foto: p.foto, preco: p.preco, selo: p.selo, vendePor: p.vendePor })),
  }
}

/** impressão digital do que está no cardápio, pra saber se mudou desde a última publicação */
export function assinatura(e: Estado) {
  const s = JSON.stringify(recorte(e))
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
export async function montarPublicacao(e: Estado): Promise<CardapioPublico> {
  const r = recorte(e)
  const n = TAMANHO
  const [logo, capa] = await Promise.all([reduz(r.marca.logo, n.logo, n.q, true), reduz(r.marca.capa, n.capa, n.q)])
  const produtos = await Promise.all(r.produtos.map(async (p) => ({ ...p, foto: await reduz(p.foto, n.foto, n.q) })))
  return { ...r, marca: { ...r.marca, logo, capa }, produtos }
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
  return { ...d, marca: { ...d.marca, logo, capa }, produtos }
}

const ERROS: Record<string, string> = {
  endereco_invalido: 'Use só letras, números e tracinho (3 a 40 caracteres).',
  endereco_reservado: 'Esse endereço é reservado. Escolha outro.',
  endereco_em_uso: 'Esse endereço já é de outra pessoa. Escolha outro.',
  dados_invalidos: 'O cardápio ficou grande demais. Tente de novo.',
  limite_cardapios: 'Você já tem 3 cardápios no ar. Tire um do ar antes de criar outro.',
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
