// Prévia do link do cardápio (WhatsApp, Instagram, Facebook):
// devolve a página do app com o nome, a descrição e a capa da loja nas tags de prévia.
// GET /api/og?slug=docesdamaria          -> HTML
// GET /api/og?slug=docesdamaria&img=1    -> imagem da prévia (capa, ou logo)

import { rpcPublico } from './_supabase.js'

const SLUG = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/

type Produto = { nome?: string; categoria?: string; descricao?: string; preco?: number; selo?: string; vendePor?: 'unidade' | 'duzia' | 'cento' }
type Dados = {
  marca?: { nome?: string; tipo?: string; descricao?: string; capa?: string | null; logo?: string | null; cor?: string; whatsapp?: string; instagram?: string; endereco?: string; fazEntrega?: boolean }
  produtos?: Produto[]
}

const FATOR = { unidade: 1, duzia: 12, cento: 100 } as const
const PACOTE = { unidade: '', duzia: ' (dúzia)', cento: ' (cento)' } as const
const brl = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/** dados estruturados do cardápio: ajudam Google e IAs a entender a loja e os produtos */
function jsonLd(d: Dados, url: string, img: string) {
  const m = d.marca!
  const secoes = new Map<string, object[]>()
  for (const p of (d.produtos ?? []).slice(0, 200)) {
    if (!p.nome) continue
    const v = p.vendePor ?? 'unidade'
    const item = {
      '@type': 'MenuItem',
      name: p.nome + PACOTE[v],
      ...(p.descricao ? { description: p.descricao.slice(0, 300) } : {}),
      ...(p.preco ? { offers: { '@type': 'Offer', price: (p.preco * FATOR[v]).toFixed(2), priceCurrency: 'BRL', availability: `https://schema.org/${p.selo === 'esgotado' ? 'OutOfStock' : 'InStock'}` } } : {}),
    }
    const c = p.categoria || 'Cardápio'
    secoes.set(c, [...(secoes.get(c) ?? []), item])
  }
  const zap = (m.whatsapp || '').replace(/\D/g, '')
  const insta = (m.instagram || '').replace(/^@/, '').trim()
  const obj = {
    '@context': 'https://schema.org',
    '@type': ['padaria', 'bolos', 'doceria'].includes(m.tipo || '') ? 'Bakery' : 'FoodEstablishment',
    '@id': url + '#loja',
    name: m.nome,
    url,
    image: img,
    ...(m.descricao ? { description: m.descricao } : {}),
    ...(zap ? { telephone: '+' + (zap.startsWith('55') ? zap : '55' + zap) } : {}),
    ...(m.endereco ? { address: m.endereco } : {}),
    ...(insta && /^[a-z0-9._]+$/i.test(insta) ? { sameAs: [`https://www.instagram.com/${insta}`] } : {}),
    currenciesAccepted: 'BRL',
    acceptsReservations: false,
    hasMenu: {
      '@type': 'Menu',
      name: `Cardápio ${m.nome}`,
      url,
      inLanguage: 'pt-BR',
      hasMenuSection: [...secoes].map(([name, hasMenuItem]) => ({ '@type': 'MenuSection', name, hasMenuItem })),
    },
  }
  return JSON.stringify(obj).replace(/</g, '\\u003c')
}

/** o cardápio em texto puro, pra quem lê a página sem rodar JavaScript (buscadores e IAs) */
function textoPuro(d: Dados) {
  const m = d.marca!
  const itens = (d.produtos ?? []).filter((p) => p.nome).slice(0, 200).map((p) => {
    const v = p.vendePor ?? 'unidade'
    const preco = p.preco ? ` · ${brl(p.preco * FATOR[v])}${PACOTE[v]}` : ''
    return `<li><b>${esc(p.nome!)}</b>${esc(preco)}${p.descricao ? ` · ${esc(p.descricao.slice(0, 200))}` : ''}</li>`
  })
  return `<noscript><h1>${esc(m.nome || 'Cardápio')}</h1>${m.descricao ? `<p>${esc(m.descricao)}</p>` : ''}${m.endereco ? `<p>${esc(m.endereco)}</p>` : ''}<ul>${itens.join('')}</ul><p>Faça seu pedido pelo WhatsApp neste cardápio. Cardápio digital feito com <a href="https://seuforninho.com.br/">Seu Forninho</a>.</p></noscript>`
}

type Publicado = { dados?: Dados; atualizado_em?: string }

async function cardapio(slug: string): Promise<Publicado | null> {
  if (!SLUG.test(slug)) return null
  const r = await rpcPublico('ver_cardapio', { p_slug: slug })
  return r.ok ? (r.dados as Publicado | null) : null
}

// o HTML do app muda só a cada deploy: guarda entre as chamadas
let baseGuardada: string | null = null
async function htmlBase(origem: string): Promise<string> {
  baseGuardada ??= await fetch(`${origem}/app.html`).then((r) => (r.ok ? r.text() : Promise.reject(new Error('app.html'))))
  return baseGuardada as string
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export async function GET(request: Request) {
  const u = new URL(request.url)
  const slug = (u.searchParams.get('slug') || '').toLowerCase()
  const origem = `${u.protocol}//${u.host}`
  const pub = await cardapio(slug).catch(() => null)
  const d = pub?.dados ?? null

  if (u.searchParams.get('img')) {
    const fonte = d?.marca?.capa || d?.marca?.logo
    if (fonte?.startsWith('https://')) return Response.redirect(fonte, 302)
    const m = fonte?.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/)
    if (!m) return Response.redirect(`${origem}/icon-512.png`, 302)
    return new Response(Buffer.from(m[2], 'base64'), {
      headers: { 'content-type': m[1], 'cache-control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400' },
    })
  }

  const base = await htmlBase(origem)
  // endereço sem cardápio: não deixa o buscador guardar a página vazia
  if (!d?.marca) return new Response(base.replace('</head>', '    <meta name="robots" content="noindex">\n  </head>'), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=60' } })

  const nome = esc(d.marca.nome || 'Cardápio')
  const desc = esc((d.marca.descricao || 'Veja o cardápio e faça seu pedido pelo WhatsApp.').slice(0, 180))
  // foto no Storage: vai direto. Cardápio antigo (foto dentro do JSON): passa por aqui
  const fonte = d.marca.capa || d.marca.logo
  const img = fonte?.startsWith('https://') ? esc(fonte) : `${origem}/api/og?slug=${slug}&img=1&v=${Date.now().toString(36).slice(0, -4)}`
  const url = `${origem}/${slug}`
  const tags = [
    `<title>${nome} · Cardápio</title>`,
    `<link rel="canonical" href="${url}">`,
    `<meta name="description" content="${desc}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${nome} · Faça seu pedido">`,
    `<meta property="og:description" content="${desc}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:locale" content="pt_BR">`,
    `<meta property="og:image" content="${img}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<script type="application/ld+json">${jsonLd(d, url, img)}</script>`,
    d.marca.cor && /^#[0-9a-f]{6}$/i.test(d.marca.cor) ? `<meta name="theme-color" content="${d.marca.cor}">` : '',
  ].join('\n    ')
  const html = base
    .replace(/<title>[^<]*<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '')
    .replace(/<meta name="theme-color"[^>]*>/, (t) => (d.marca!.cor ? '' : t))
    // substituição por função: texto da loja com "$&" ou "$'" não vira comando do replace
    .replace('</head>', () => `    ${tags}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root"></div>\n    ${textoPuro(d)}\n    <script id="cardapio-dados" type="application/json">${JSON.stringify({ slug, dados: d, atualizado_em: pub?.atualizado_em }).replace(/</g, '\\u003c')}</script>`)
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } })
}
