// Conta do Seu Forninho. Entrar e criar senha são feitos direto no Supabase Auth (pelo navegador).
// Aqui fica só o "Esqueci minha senha", porque o e-mail sai pelo Resend com a nossa cara.
import { mandarLinkSenha } from './_email.js'

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })

/** POST /api/conta { acao: 'esqueci', email } -> sempre { status: 'ok' } (ninguém descobre quem é cliente) */
export async function POST(request: Request) {
  try {
    const b = (await request.json()) as Record<string, unknown>
    if (b.acao !== 'esqueci') return json({ status: 'erro', mensagem: 'Pedido inválido.' }, 400)
    const email = typeof b.email === 'string' ? b.email.trim().toLowerCase().slice(0, 200) : ''
    const u = new URL(request.url)
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) await mandarLinkSenha(`${u.protocol}//${u.host}`, email, 'esqueci').catch(() => false)
    return json({ status: 'ok' })
  } catch {
    return json({ status: 'erro', mensagem: 'Sem conexão com o servidor. Tente de novo em instantes.' }, 502)
  }
}
