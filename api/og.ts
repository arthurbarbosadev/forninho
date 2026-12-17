// Prévia do link do cardápio (WhatsApp, Instagram, Facebook):
// devolve a página do app com o nome, a descrição e a capa da loja nas tags de prévia.
// GET /api/og?slug=docesdamaria          -> HTML
// GET /api/og?slug=docesdamaria&img=1    -> imagem da prévia (capa, ou logo)

const URL_BANCO = process.env.SUPABASE_URL
const CHAVE = process.env.SUPABASE_KEY
const SLUG = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/

type Dados = { marca?: { nome?: string; descricao?: string; capa?: string | null; logo?: string | null; cor?: string } }

async function cardapio(slug: string): Promise<Dados | null> {
  if (!URL_BANCO || !CHAVE || !SLUG.test(slug)) return null
  const r = await fetch(`${URL_BANCO}/rest/v1/rpc/ver_cardapio`, {
    method: 'POST',
    headers: { apikey: CHAVE, authorization: `Bearer ${CHAVE}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_slug: slug }),
  })
  if (!r.ok) return null
  const c = (await r.json()) as { dados?: Dados } | null
  return c?.dados ?? null
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export async function GET(request: Request) {
  const u = new URL(request.url)
  const slug = (u.searchParams.get('slug') || '').toLowerCase()
  const origem = `${u.protocol}//${u.host}`
  const d = await cardapio(slug).catch(() => null)

  if (u.searchParams.get('img')) {
    const fonte = d?.marca?.capa || d?.marca?.logo
    const m = fonte?.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/)
    if (!m) return Response.redirect(`${origem}/icon-512.png`, 302)
    return new Response(Buffer.from(m[2], 'base64'), {
      headers: { 'content-type': m[1], 'cache-control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400' },
    })
  }

  const base = await fetch(`${origem}/app.html`).then((r) => r.text())
  if (!d?.marca) return new Response(base, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=60' } })

  const nome = esc(d.marca.nome || 'Cardápio')
  const desc = esc((d.marca.descricao || 'Veja o cardápio e faça seu pedido pelo WhatsApp.').slice(0, 180))
  const img = `${origem}/api/og?slug=${slug}&img=1&v=${Date.now().toString(36).slice(0, -4)}`
  const tags = [
    `<title>${nome} · Cardápio</title>`,
    `<meta name="description" content="${desc}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${nome} · Faça seu pedido">`,
    `<meta property="og:description" content="${desc}">`,
    `<meta property="og:url" content="${origem}/${slug}">`,
    `<meta property="og:image" content="${img}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    d.marca.cor && /^#[0-9a-f]{6}$/i.test(d.marca.cor) ? `<meta name="theme-color" content="${d.marca.cor}">` : '',
  ].join('\n    ')
  const html = base
    .replace(/<title>[^<]*<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '')
    .replace(/<meta name="theme-color"[^>]*>/, d.marca.cor ? '' : '$&').replace('</head>', `    ${tags}\n  </head>`)
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } })
}
