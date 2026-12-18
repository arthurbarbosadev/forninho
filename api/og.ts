// Página de um site publicado, pronta pra buscadores, IAs e prévias de link (WhatsApp, Instagram, Facebook).
// Devolve o HTML do app com: título e descrição, prévia (Open Graph), ícone da loja, dados estruturados
// (schema.org) e o conteúdo em texto puro. Quem tem JavaScript vê o site normal por cima.
// GET /api/og?slug=docesdamaria          -> HTML
// GET /api/og?slug=docesdamaria&img=1    -> imagem da prévia (banner, capa ou logo)

import { rpcPublico } from './_supabase.js'
import { descricaoSeo, tituloSeo } from './_seo.js'
import { EXEMPLO } from './_exemplo.js'

const SLUG = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/

type Produto = { id?: string; nome?: string; categoria?: string; descricao?: string; preco?: number; selo?: string; foto?: string | null; vendePor?: 'unidade' | 'duzia' | 'cento' }
type Marca = { nome?: string; tipo?: string; descricao?: string; capa?: string | null; logo?: string | null; cor?: string; whatsapp?: string; instagram?: string; facebook?: string; tiktok?: string; endereco?: string; fazEntrega?: boolean; catProdutos?: string[] }
type Botao = { titulo?: string; url?: string }
type Bloco = {
  id?: string; tipo?: string; oculto?: boolean
  titulo?: string; subtitulo?: string; texto?: string; horario?: string; imagem?: string | null; fotos?: string[]
  botoes?: Botao[]; produtos?: string[]; menu?: { texto?: string; alvo?: string }[]
}
type Dados = {
  tipo?: string
  marca?: Marca
  produtos?: Produto[]
  blocos?: Bloco[]
  botoes?: Botao[]
  sobre?: string
  horario?: string
  seo?: { titulo?: string; descricao?: string; cidade?: string; indexar?: boolean }
}

const FATOR = { unidade: 1, duzia: 12, cento: 100 } as const
const PACOTE = { unidade: '', duzia: ' (dúzia)', cento: ' (cento)' } as const
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const https = (s?: string | null) => (s && s.startsWith('https://') ? s : '')
const usuario = (s?: string) => (s || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?[a-z]+\.com\/@?/i, '').replace(/[/?#].*$/, '')

/** os blocos visíveis (site novo) ou o equivalente de um site publicado antes deles */
const blocosDe = (d: Dados): Bloco[] => (d.blocos ?? []).filter((b) => !b.oculto)
const horarioDe = (d: Dados) => d.horario || blocosDe(d).map((b) => (b.tipo === 'info' || b.tipo === 'rodape' ? b.horario : '')).find(Boolean) || ''
const textosDe = (d: Dados) => [d.sobre, ...blocosDe(d).filter((b) => b.tipo === 'texto').map((b) => b.texto)].filter((t): t is string => !!t?.trim())

/** imagem da prévia: banner do site, senão capa, senão logo */
function imagemDe(d: Dados) {
  const banner = blocosDe(d).find((b) => b.tipo === 'banner' && b.imagem)?.imagem
  return banner || d.marca?.capa || d.marca?.logo || null
}

function redes(m: Marca) {
  const ig = usuario(m.instagram), fb = usuario(m.facebook), tt = usuario(m.tiktok)
  return [
    ig && /^[a-z0-9._]+$/i.test(ig) ? `https://www.instagram.com/${ig}` : '',
    fb && /^[a-z0-9._-]+$/i.test(fb) ? `https://www.facebook.com/${fb}` : '',
    tt && /^[a-z0-9._]+$/i.test(tt) ? `https://www.tiktok.com/@${tt}` : '',
  ].filter(Boolean)
}

/** dados estruturados (schema.org): ajudam Google e IAs a entender a loja, onde fica e o que vende */
function jsonLd(d: Dados, url: string, img: string, titulo: string, desc: string) {
  const m = d.marca!
  const cidade = d.seo?.cidade?.trim()
  const produtos = (d.produtos ?? []).filter((p) => p.nome).slice(0, 200)
  const secoes = new Map<string, object[]>()
  const precos: number[] = []
  for (const p of produtos) {
    const v = p.vendePor ?? 'unidade'
    const preco = p.preco ? p.preco * FATOR[v] : 0
    if (preco) precos.push(preco)
    const item = {
      '@type': 'MenuItem',
      name: p.nome + PACOTE[v],
      ...(p.descricao ? { description: p.descricao.slice(0, 300) } : {}),
      ...(https(p.foto) ? { image: p.foto } : {}),
      ...(preco ? { offers: { '@type': 'Offer', price: preco.toFixed(2), priceCurrency: 'BRL', availability: `https://schema.org/${p.selo === 'esgotado' ? 'OutOfStock' : 'InStock'}` } } : {}),
    }
    const c = p.categoria || 'Cardápio'
    secoes.set(c, [...(secoes.get(c) ?? []), item])
  }
  const zap = (m.whatsapp || '').replace(/\D/g, '')
  const telefone = zap ? '+' + (zap.startsWith('55') ? zap : '55' + zap) : ''
  const mesmas = redes(m)
  const loja = {
    '@type': ['padaria', 'bolos', 'doceria'].includes(m.tipo || '') ? 'Bakery' : 'FoodEstablishment',
    '@id': url + '#loja',
    name: m.nome,
    url,
    ...(img ? { image: img } : {}),
    ...(https(m.logo) ? { logo: m.logo } : {}),
    ...(m.descricao ? { description: m.descricao } : {}),
    ...(telefone ? { telephone: telefone } : {}),
    ...(m.endereco || cidade ? { address: { '@type': 'PostalAddress', ...(m.endereco ? { streetAddress: m.endereco } : {}), ...(cidade ? { addressLocality: cidade } : {}), addressCountry: 'BR' } } : {}),
    ...(cidade ? { areaServed: cidade } : {}),
    ...(mesmas.length ? { sameAs: mesmas } : {}),
    ...(precos.length ? { priceRange: `${brl(Math.min(...precos))} - ${brl(Math.max(...precos))}` } : {}),
    ...(telefone ? { potentialAction: { '@type': 'OrderAction', target: `https://wa.me/${telefone.slice(1)}` } } : {}),
    currenciesAccepted: 'BRL',
    acceptsReservations: false,
    ...(secoes.size ? {
      hasMenu: {
        '@type': 'Menu',
        name: `Cardápio ${m.nome}`,
        url,
        inLanguage: 'pt-BR',
        hasMenuSection: [...secoes].map(([name, hasMenuItem]) => ({ '@type': 'MenuSection', name, hasMenuItem })),
      },
    } : {}),
  }
  const pagina = {
    '@type': 'WebPage',
    '@id': url + '#pagina',
    url,
    name: titulo,
    description: desc,
    inLanguage: 'pt-BR',
    about: { '@id': url + '#loja' },
    ...(img ? { primaryImageOfPage: { '@type': 'ImageObject', url: img } } : {}),
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [loja, pagina] }).replace(/</g, '\\u003c')
}

/** o site em texto puro, pra quem lê a página sem rodar JavaScript (buscadores e IAs) */
function textoPuro(d: Dados) {
  const m = d.marca!
  const cidade = d.seo?.cidade?.trim()
  const produtos = (d.produtos ?? []).filter((p) => p.nome).slice(0, 200)
  const cats = [...new Set([...(m.catProdutos ?? []), ...produtos.map((p) => p.categoria || 'Cardápio')])]
  const lista = cats.map((c) => {
    const itens = produtos.filter((p) => (p.categoria || 'Cardápio') === c).map((p) => {
      const v = p.vendePor ?? 'unidade'
      const preco = p.preco ? ` · ${brl(p.preco * FATOR[v])}${PACOTE[v]}` : ''
      return `<li><b>${esc(p.nome!)}</b>${esc(preco)}${p.descricao ? ` · ${esc(p.descricao.slice(0, 200))}` : ''}</li>`
    })
    return itens.length ? `<h2>${esc(c)}</h2><ul>${itens.join('')}</ul>` : ''
  }).join('')
  const links = [...(d.botoes ?? []), ...blocosDe(d).flatMap((b) => b.botoes ?? [])].filter((b) => b.titulo && https(b.url))
  const horario = horarioDe(d)
  return [
    '<noscript><main>',
    `<h1>${esc(m.nome || 'Cardápio')}</h1>`,
    m.descricao ? `<p>${esc(m.descricao)}</p>` : '',
    ...textosDe(d).map((t) => `<p>${esc(t.slice(0, 1500))}</p>`),
    lista,
    links.length ? `<ul>${links.map((b) => `<li><a href="${esc(b.url!)}">${esc(b.titulo!)}</a></li>`).join('')}</ul>` : '',
    m.endereco || cidade ? `<p>Endereço: ${esc([m.endereco, cidade].filter(Boolean).join(' · '))}</p>` : '',
    horario ? `<p>Horário: ${esc(horario)}</p>` : '',
    m.whatsapp ? `<p>WhatsApp: ${esc(m.whatsapp)}</p>` : '',
    `<p>Faça seu pedido pelo WhatsApp. Site feito com <a href="https://seuforninho.com.br/">Seu Forninho</a>.</p>`,
    '</main></noscript>',
  ].join('')
}

type Publicado = { dados?: Dados; atualizado_em?: string }

async function cardapio(slug: string): Promise<Publicado | null> {
  if (!SLUG.test(slug)) return null
  if (slug === 'exemplo') return EXEMPLO as Publicado
  const r = await rpcPublico('ver_cardapio', { p_slug: slug })
  return r.ok ? (r.dados as Publicado | null) : null
}

// o HTML do app muda só a cada deploy: guarda entre as chamadas
let baseGuardada: string | null = null
async function htmlBase(origem: string): Promise<string> {
  baseGuardada ??= await fetch(`${origem}/app.html`).then((r) => (r.ok ? r.text() : Promise.reject(new Error('app.html'))))
  return baseGuardada as string
}

export async function GET(request: Request) {
  const u = new URL(request.url)
  const slug = (u.searchParams.get('slug') || '').toLowerCase()
  const origem = `${u.protocol}//${u.host}`
  const pub = await cardapio(slug).catch(() => null)
  const d = pub?.dados ?? null

  if (u.searchParams.get('img')) {
    const fonte = d ? imagemDe(d) : null
    if (fonte?.startsWith('https://')) return Response.redirect(fonte, 302)
    if (fonte?.startsWith('/')) return Response.redirect(origem + fonte, 302)
    const m = fonte?.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/)
    if (!m) return Response.redirect(`${origem}/icon-512.png`, 302)
    return new Response(Buffer.from(m[2], 'base64'), {
      headers: { 'content-type': m[1], 'cache-control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400' },
    })
  }

  const base = await htmlBase(origem)
  // endereço sem site: não deixa o buscador guardar a página vazia
  if (!d?.marca) return new Response(base.replace('</head>', '    <meta name="robots" content="noindex">\n  </head>'), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=60' } })

  const m = d.marca
  const titulo = tituloSeo(d)
  const desc = descricaoSeo(d)
  const indexar = d.seo?.indexar !== false && slug !== 'exemplo'
  // foto no Storage: vai direto. Site antigo (foto dentro do JSON): passa por aqui
  const fonte = imagemDe(d)
  const img = https(fonte) || `${origem}/api/og?slug=${slug}&img=1&v=${(pub?.atualizado_em || '').replace(/\D/g, '').slice(0, 12)}`
  const icone = https(m.logo)
  const url = `${origem}/${slug}`
  const cor = m.cor && /^#[0-9a-f]{6}$/i.test(m.cor) ? m.cor : ''
  const tags = [
    `<title>${esc(titulo)}</title>`,
    `<link rel="canonical" href="${url}">`,
    `<meta name="description" content="${esc(desc)}">`,
    `<meta name="robots" content="${indexar ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex, nofollow'}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(m.nome || 'Seu Forninho')}">`,
    `<meta property="og:title" content="${esc(titulo)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:locale" content="pt_BR">`,
    `<meta property="og:image" content="${esc(img)}">`,
    `<meta property="og:image:alt" content="${esc(m.nome || 'Foto da loja')}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(titulo)}">`,
    `<meta name="twitter:description" content="${esc(desc)}">`,
    `<meta name="twitter:image" content="${esc(img)}">`,
    icone ? `<link rel="icon" href="${esc(icone)}">` : '',
    icone ? `<link rel="apple-touch-icon" href="${esc(icone)}">` : '',
    cor ? `<meta name="theme-color" content="${cor}">` : '',
    `<meta name="format-detection" content="telephone=no">`,
    `<script type="application/ld+json">${jsonLd(d, url, https(img) || img, titulo, desc)}</script>`,
  ].filter(Boolean).join('\n    ')
  const html = base
    .replace(/<title>[^<]*<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '')
    .replace(/<meta name="theme-color"[^>]*>/, (t) => (cor ? '' : t))
    // o site é da loja: sem o manifesto e os ícones do painel (instalar o site não instala o painel)
    .replace(/\s*<link rel="manifest"[^>]*>/, '')
    .replace(/\s*<link rel="apple-touch-icon"[^>]*>/, '')
    .replace(/\s*<link rel="icon"[^>]*>/, (t) => (icone ? '' : t))
    // substituição por função: texto da loja com "$&" ou "$'" não vira comando do replace
    .replace('</head>', () => `    ${tags}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root"></div>\n    ${textoPuro(d)}\n    <script id="cardapio-dados" type="application/json">${JSON.stringify({ slug, dados: d, atualizado_em: pub?.atualizado_em }).replace(/</g, '\\u003c')}</script>`)
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } })
}
