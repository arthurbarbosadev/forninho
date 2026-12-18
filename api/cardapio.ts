// Leitura do cardápio publicado (o que qualquer visitante vê).
// Publicar e tirar do ar são feitos pelo app direto no banco, com o login da dona.
import { rpcPublico } from './_supabase.js'
import { EXEMPLO } from './_exemplo.js'

const SLUG = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/

function json(corpo: unknown, status = 200, cache = 'no-store') {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache, 'x-content-type-options': 'nosniff' },
  })
}

/** GET /api/cardapio?slug=docesdacida -> cardápio publicado */
export async function GET(request: Request) {
  try {
    const slug = (new URL(request.url).searchParams.get('slug') || '').trim().toLowerCase()
    if (!SLUG.test(slug)) return json({ erro: 'nao_encontrado' }, 404, 'public, max-age=30')
    if (slug === 'exemplo') return json(EXEMPLO, 200, 'public, max-age=0, s-maxage=300')
    const { ok, dados } = await rpcPublico('ver_cardapio', { p_slug: slug })
    if (!ok) return json({ erro: 'Tente de novo em instantes.' }, 502)
    if (!dados) return json({ erro: 'nao_encontrado' }, 404, 'public, max-age=30')
    // cache curto na Vercel: alivia o banco e atualiza rápido quando a dona publica
    return json(dados, 200, 'public, max-age=0, s-maxage=30, stale-while-revalidate=300')
  } catch {
    return json({ erro: 'Tente de novo em instantes.' }, 500)
  }
}
