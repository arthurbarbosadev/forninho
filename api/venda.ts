// Aviso automático da plataforma de pagamento (Cakto, Wiapy ou outra): libera ou bloqueia o acesso pelo e-mail.
// Protegido pela chave secreta que vai no endereço (?k=...). Todo aviso fica guardado no banco.

import { mandarLinkSenha } from './_email.js'
import { rpcServidor } from './_supabase.js'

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

/* Cakto: { secret, event, data } (no webhook V2, data vem em lista). Lê pelo nome do evento, sem adivinhar. */
const CAKTO_LIBERA = new Set(['purchase_approved', 'subscription_renewed', 'subscription_resumed', 'subscription_late_recovered'])
const CAKTO_BLOQUEIA = new Set(['refund', 'chargeback', 'subscription_canceled', 'subscription_paused'])

function lerCakto(payload: unknown) {
  if (!payload || typeof payload !== 'object') return null
  const p = payload as { secret?: unknown; event?: unknown; data?: unknown }
  if (typeof p.event !== 'string' || !('secret' in p) || !p.data || typeof p.data !== 'object') return null
  const d = (Array.isArray(p.data) ? p.data[0] : p.data) as {
    id?: unknown; customer?: { email?: unknown }; subscription?: { customer?: { email?: unknown } }; customerEmail?: unknown
  } | undefined
  const bruto = d?.customer?.email ?? d?.subscription?.customer?.email ?? d?.customerEmail
  const email = typeof bruto === 'string' && bruto.includes('@') ? bruto.trim().toLowerCase() : null
  const ev = p.event.toLowerCase()
  // pedido de reembolso, disputa aberta, pix gerado etc.: só registra (o reembolso/chargeback de verdade chega depois)
  const acao: 'liberar' | 'bloquear' | 'ignorar' = CAKTO_LIBERA.has(ev) ? 'liberar' : CAKTO_BLOQUEIA.has(ev) ? 'bloquear' : 'ignorar'
  const pedido = typeof d?.id === 'string' || typeof d?.id === 'number' ? String(d.id).slice(0, 80) : null
  const { secret: _s, ...semSegredo } = p // o segredo da Cakto não fica guardado no banco
  void _s
  return { email, acao, pedido, payload: semSegredo }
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
  const cakto = lerCakto(payload)
  if (cakto) payload = cakto.payload
  const { email, acao, pedido } = cakto ?? ler(payload)
  let r: Awaited<ReturnType<typeof rpcServidor>>
  try {
    r = await rpcServidor('registrar_venda', { p_chave: k, p_email: email, p_acao: acao, p_pedido: pedido, p_payload: payload })
  } catch {
    return ok({ erro: 'config' }, 500)
  }
  if (!r.ok) {
    const negado = JSON.stringify(r.dados).includes('chave_invalida')
    return ok({ erro: negado ? 'nao_autorizado' : 'falha' }, negado ? 401 : 502)
  }
  const resultado = r.dados
  // compra aprovada: convite pra criar a senha (só quem ainda não tem conta; renovação não manda nada)
  if (resultado === 'liberado' && email) await mandarLinkSenha(`${u.protocol}//${u.host}`, email, 'venda').catch(() => false)
  return ok({ ok: true, resultado })
}

export const POST = receber
export const GET = receber
