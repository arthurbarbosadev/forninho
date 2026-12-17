// Lista (sitemap) com todos os sites publicados, pro Google e outros buscadores acharem cada um.
// Servido em /sitemap-sites.xml (ver vercel.json). Fica de fora quem desligou "Aparecer no Google".
import { lerServidor } from './_supabase.js'

const SLUG = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/
type Linha = { slug: string; atualizado_em: string | null; indexar: boolean | null }

export async function GET(request: Request) {
  const u = new URL(request.url)
  const origem = `${u.protocol}//${u.host}`
  try {
    const r = await lerServidor('cardapios?select=slug,atualizado_em,indexar:dados->seo->indexar&order=atualizado_em.desc&limit=45000')
    if (!r.ok) throw new Error(String(r.status))
    const linhas = (r.dados as Linha[]).filter((l) => SLUG.test(l.slug) && l.slug !== 'exemplo' && l.indexar !== false)
    const urls = linhas.map((l) => `  <url><loc>${origem}/${l.slug}</loc>${l.atualizado_em ? `<lastmod>${l.atualizado_em.slice(0, 10)}</lastmod>` : ''}</url>`)
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
    return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' } })
  } catch (e) {
    console.log(`[sitemap] ${(e as Error).message}`)
    return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n', { status: 503, headers: { 'content-type': 'application/xml; charset=utf-8', 'retry-after': '600' } })
  }
}
