import type { Estado, Marca, Produto, Selo, VendePor } from './tipos'
import { dinheiro } from './util'
import { licencaAtual } from './licenca'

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

function reduz(dataUrl: string | null, max: number, q = 0.74): Promise<string | null> {
  if (!dataUrl) return Promise.resolve(null)
  return new Promise((ok) => {
    const img = new Image()
    img.onload = () => {
      const esc = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * esc)
      c.height = Math.round(img.height * esc)
      const ctx = c.getContext('2d')!
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(img, 0, 0, c.width, c.height)
      ok(c.toDataURL('image/jpeg', q))
    }
    img.onerror = () => ok(null)
    img.src = dataUrl
  })
}

/** prepara o cardápio pra publicar, com fotos menores pra abrir rápido no celular das clientes */
export async function montarPublicacao(e: Estado): Promise<CardapioPublico> {
  const r = recorte(e)
  const [logo, capa] = await Promise.all([reduz(r.marca.logo, 320, 0.85), reduz(r.marca.capa, 1100)])
  const produtos = await Promise.all(r.produtos.map(async (p) => ({ ...p, foto: await reduz(p.foto, 520) })))
  return { ...r, marca: { ...r.marca, logo, capa }, produtos }
}

async function chama(metodo: 'GET' | 'POST' | 'DELETE', corpo?: unknown, busca = '') {
  const r = await fetch('/api/cardapio' + busca, {
    method: metodo,
    headers: corpo ? { 'content-type': 'application/json' } : undefined,
    body: corpo ? JSON.stringify(corpo) : undefined,
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d?.erro || 'Sem conexão. Confira a internet e tente de novo.')
  return d
}

export const enderecoLivre = (slug: string, token?: string) =>
  chama('GET', undefined, `?livre=${encodeURIComponent(slug)}${token ? `&token=${encodeURIComponent(token)}` : ''}`) as Promise<{ livre: boolean; motivo?: string }>
export const publicar = (slug: string, token: string, dados: CardapioPublico) => chama('POST', { slug, token, dados, licenca: licencaAtual() })
export const tirarDoAr = (slug: string, token: string) => chama('DELETE', { slug, token })
export async function buscarCardapio(slug: string): Promise<{ dados: CardapioPublico; atualizado_em: string } | null> {
  const r = await fetch(`/api/cardapio?slug=${encodeURIComponent(slug)}`)
  if (r.status === 404) return null
  if (!r.ok) throw new Error('falha')
  return r.json()
}

export const linkPublico = (slug: string) => `${location.origin}/${slug}`
