// Aviso automático da plataforma de pagamento (Wiapy): libera ou bloqueia o acesso pelo e-mail.
// Protegido pela chave secreta que vai no endereço (?k=...). Todo aviso fica guardado no banco.

import { mandarLinkSenha } from './_email.js'

const URL_BANCO = process.env.SUPABASE_URL
const CHAVE = process.env.SUPABASE_KEY

const ok = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

/** junta os valores de campos com cara de "status/evento" e acha o e-mail do comprador */
function ler(payload: unknown) {
  const estados: string[] = []
  const emails: { chave: string; valor: string }[] = []
  let pedido: string | null = null
  const anda = (v: unknown, caminho: string, prof: number) => {
    if (prof > 6 || v == null) return
    if (Array.isArray(v)) { v.slice(0, 20).forEach((x, i) => anda(x, caminho + '.' + i, prof + 1)); return }
    if (typeof v === 'object') { for (const [k, x] of Object.entries(v as Record<string, unknown>)) anda(x, caminho + '.' + k.toLowerCase(), prof + 1); return }
    const s = String(v)
    const ultima = caminho.split('.').pop() || ''
    if (/^(status|event|evento|type|tipo|situacao|payment_status|order_status|trigger|webhook_event_type)$/.test(ultima)) estados.push(s.toLowerCase())
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.trim())) emails.push({ chave: caminho, valor: s.trim().toLowerCase() })
    if (!pedido && /^(order_id|orderid|pedido|transaction_id|transaction|sale_id|id)$/.test(ultima) && s.length < 80) pedido = s
  }
  anda(payload, '', 0)
  const email =
    emails.find((e) => /customer|cliente|buyer|comprador|client|payer/.test(e.chave))?.valor ??
    emails.find((e) => !/producer|produtor|seller|vendedor|affiliate|afiliado/.test(e.chave))?.valor ?? null
  const txt = estados.join(' ')
  let acao: 'liberar' | 'bloquear' | 'ignorar' = 'ignorar'
  if (/refund|reembols|chargeback|estorn|cancel|dispute|disputa|contest|overdue|past_due|inadimpl|atrasad|suspen|unpaid|subscription_expired|assinatura_expirada|inactiv|inativ|desativ/.test(txt)) acao = 'bloquear'
  else if (/approv|aprovad|(^|[^n])paid|(^|[^a-z])pago|complet|conclu|success|sucesso|renew|renovad|activ|ativad/.test(txt) && !/unpaid|pending|pendente|aguard|waiting|recus|refus|declin|expir|abandon/.test(txt)) acao = 'liberar'
  return { email, acao, pedido }
}

async function receber(request: Request) {
  const u = new URL(request.url)
  const k = u.searchParams.get('k') || ''
  if (k.length < 20) return ok({ erro: 'nao_autorizado' }, 401)
  let payload: unknown = null
  const bruto = await request.text()
  if (bruto.length > 200_000) return ok({ erro: 'grande_demais' }, 413)
  try { payload = JSON.parse(bruto) } catch {
    payload = Object.fromEntries(new URLSearchParams(bruto)) // alguns mandam como formulário
  }
  if (request.method === 'GET') payload = Object.fromEntries([...u.searchParams].filter(([c]) => c !== 'k'))
  const { email, acao, pedido } = ler(payload)
  if (!URL_BANCO || !CHAVE) return ok({ erro: 'config' }, 500)
  const r = await fetch(`${URL_BANCO}/rest/v1/rpc/registrar_venda`, {
    method: 'POST',
    headers: { apikey: CHAVE, authorization: `Bearer ${CHAVE}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_chave: k, p_email: email, p_acao: acao, p_pedido: pedido, p_payload: payload }),
  })
  if (!r.ok) {
    const t = await r.text()
    return ok({ erro: t.includes('chave_invalida') ? 'nao_autorizado' : 'falha' }, t.includes('chave_invalida') ? 401 : 502)
  }
  const resultado = await r.json()
  // compra aprovada: manda o e-mail pra criar a senha (se ainda não tem)
  if (resultado === 'liberado' && email) {
    const temSenha = await fetch(`${URL_BANCO}/rest/v1/rpc/licenca_tem_senha`, { method: 'POST', headers: { apikey: CHAVE, authorization: `Bearer ${CHAVE}`, 'content-type': 'application/json' }, body: JSON.stringify({ p_servidor: process.env.SERVIDOR_CHAVE, p_email: email }) }).then((x) => x.json()).catch(() => true)
    if (temSenha === false) await mandarLinkSenha(`${u.protocol}//${u.host}`, email, 'boasvindas').catch(() => false)
  }
  return ok({ ok: true, resultado })
}

export const POST = receber
export const GET = receber
