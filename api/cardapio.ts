// Servidor do cardápio online. É a única parte que fala com o banco:
// o navegador nunca vê o endereço nem a chave do Supabase.

const RESERVADOS = ['api', 'assets', 'app', 'admin', 'c', 'www', 'fornada', 'appfornada', 'login', 'suporte', 'ajuda', 'termos', 'privacidade']
const URL_BANCO = process.env.SUPABASE_URL
const CHAVE = process.env.SUPABASE_KEY
const SLUG = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/
const MAX_BYTES = 3_800_000

const MENSAGENS: Record<string, [number, string]> = {
  endereco_invalido: [400, 'Use só letras, números e tracinho (3 a 40 caracteres).'],
  endereco_reservado: [409, 'Esse endereço é reservado. Escolha outro.'],
  endereco_em_uso: [409, 'Esse endereço já é de outra pessoa. Escolha outro.'],
  chave_invalida: [400, 'Chave do cardápio inválida.'],
  dados_invalidos: [413, 'O cardápio ficou grande demais. Tire algumas fotos e tente de novo.'],
}

function json(corpo: unknown, status = 200, cache = 'no-store') {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache, 'x-content-type-options': 'nosniff' },
  })
}

async function rpc(fn: string, args: Record<string, unknown>) {
  if (!URL_BANCO || !CHAVE) throw new Error('config')
  const r = await fetch(`${URL_BANCO}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: CHAVE, authorization: `Bearer ${CHAVE}`, 'content-type': 'application/json' },
    body: JSON.stringify(args),
  })
  const texto = await r.text()
  let corpo: unknown = null
  try { corpo = texto ? JSON.parse(texto) : null } catch { corpo = texto }
  return { ok: r.ok, corpo }
}

function erroConhecido(corpo: unknown) {
  const msg = typeof corpo === 'object' && corpo && 'message' in corpo ? String((corpo as { message: unknown }).message) : ''
  const chave = Object.keys(MENSAGENS).find((k) => msg.includes(k))
  return chave ? MENSAGENS[chave] : null
}

const limpa = (s: unknown) => (typeof s === 'string' ? s.trim().toLowerCase() : '')

/** GET /api/cardapio?slug=docesdacida            -> cardápio publicado
 *  GET /api/cardapio?livre=docesdacida&token=... -> endereço disponível? */
export async function GET(request: Request) {
  try {
    const u = new URL(request.url)
    const livre = limpa(u.searchParams.get('livre'))
    if (livre) {
      if (!SLUG.test(livre)) return json({ livre: false, motivo: MENSAGENS.endereco_invalido[1] })
      if (RESERVADOS.includes(livre)) return json({ livre: false, motivo: MENSAGENS.endereco_reservado[1] })
      const { ok, corpo } = await rpc('endereco_livre', { p_slug: livre, p_token: u.searchParams.get('token') || null })
      if (!ok) return json({ erro: 'Tente de novo em instantes.' }, 502)
      return json({ livre: corpo === true })
    }
    const slug = limpa(u.searchParams.get('slug'))
    if (!SLUG.test(slug)) return json({ erro: 'nao_encontrado' }, 404, 'public, max-age=30')
    const { ok, corpo } = await rpc('ver_cardapio', { p_slug: slug })
    if (!ok) return json({ erro: 'Tente de novo em instantes.' }, 502)
    if (!corpo) return json({ erro: 'nao_encontrado' }, 404, 'public, max-age=30')
    // cache curto na Vercel: alivia o banco e atualiza rápido quando a dona publica
    return json(corpo, 200, 'public, max-age=0, s-maxage=30, stale-while-revalidate=300')
  } catch {
    return json({ erro: 'Tente de novo em instantes.' }, 500)
  }
}

/** POST /api/cardapio  { slug, token, dados } -> publica ou atualiza */
export async function POST(request: Request) {
  try {
    const bruto = await request.text()
    if (bruto.length > MAX_BYTES) return json({ erro: MENSAGENS.dados_invalidos[1] }, 413)
    const b = JSON.parse(bruto) as { slug?: unknown; token?: unknown; dados?: unknown; licenca?: { email?: unknown; aparelho?: unknown } }
    // só quem comprou publica
    const lic = await rpc('conferir_licenca', { p_email: limpa(b.licenca?.email), p_aparelho: typeof b.licenca?.aparelho === 'string' ? b.licenca.aparelho : '' })
    if (!lic.ok) return json({ erro: 'Tente de novo em instantes.' }, 502)
    if (lic.corpo !== 'ok') return json({ erro: 'Seu acesso não foi confirmado. Abra o app com internet e entre com o e-mail da compra.' }, 403)
    const slug = limpa(b.slug)
    if (!SLUG.test(slug)) return json({ erro: MENSAGENS.endereco_invalido[1] }, 400)
    if (typeof b.token !== 'string' || b.token.length < 40 || b.token.length > 200) return json({ erro: MENSAGENS.chave_invalida[1] }, 400)
    if (!b.dados || typeof b.dados !== 'object') return json({ erro: MENSAGENS.dados_invalidos[1] }, 400)
    const { ok, corpo } = await rpc('publicar_cardapio', { p_slug: slug, p_token: b.token, p_dados: b.dados })
    if (!ok) {
      const e = erroConhecido(corpo)
      return e ? json({ erro: e[1] }, e[0]) : json({ erro: 'Não consegui publicar agora. Tente de novo.' }, 502)
    }
    return json({ ok: true, resultado: corpo, slug })
  } catch {
    return json({ erro: 'Não consegui publicar agora. Tente de novo.' }, 400)
  }
}

/** DELETE /api/cardapio  { slug, token } -> tira o cardápio do ar */
export async function DELETE(request: Request) {
  try {
    const b = (await request.json()) as { slug?: unknown; token?: unknown }
    const slug = limpa(b.slug)
    if (!SLUG.test(slug) || typeof b.token !== 'string') return json({ erro: 'Pedido inválido.' }, 400)
    const { ok, corpo } = await rpc('apagar_cardapio', { p_slug: slug, p_token: b.token })
    if (!ok) return json({ erro: 'Tente de novo em instantes.' }, 502)
    return json({ ok: corpo === true })
  } catch {
    return json({ erro: 'Pedido inválido.' }, 400)
  }
}
