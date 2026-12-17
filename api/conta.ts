// Conta da Fornada: entrar com e-mail e senha, criar senha pelo link do e-mail, esqueci a senha.
import { mandarLinkSenha } from './_email.js'

const URL_BANCO = process.env.SUPABASE_URL
const CHAVE = process.env.SUPABASE_KEY
const SERVIDOR = process.env.SERVIDOR_CHAVE

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })

async function rpc(fn: string, args: Record<string, unknown>) {
  const r = await fetch(`${URL_BANCO}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: CHAVE!, authorization: `Bearer ${CHAVE}`, 'content-type': 'application/json' },
    body: JSON.stringify({ p_servidor: SERVIDOR, ...args }),
  })
  if (!r.ok) throw new Error('banco')
  return r.json()
}

const MSG: Record<string, string> = {
  senha_errada: 'E-mail ou senha não conferem.',
  sem_senha: 'Você ainda não criou sua senha. Procure o e-mail “crie sua senha” (olhe também no spam) ou toque em “Esqueci minha senha”.',
  bloqueada: 'Essa compra foi cancelada ou reembolsada.',
  limite: 'Esse acesso já está em uso em 2 aparelhos. Cada compra vale pra 2 aparelhos.',
  muitas_tentativas: 'Muitas tentativas. Espere 15 minutos e tente de novo, ou use “Esqueci minha senha”.',
  aparelho_invalido: 'Não consegui identificar este aparelho. Recarregue a página e tente de novo.',
  senha_curta: 'A senha precisa ter pelo menos 6 caracteres.',
  link_invalido: 'Esse link já foi usado ou venceu. Peça um novo em “Esqueci minha senha”.',
}

const email = (v: unknown) => (typeof v === 'string' ? v.trim().toLowerCase().slice(0, 200) : '')

export async function POST(request: Request) {
  try {
    if (!URL_BANCO || !CHAVE || !SERVIDOR) return json({ status: 'erro', mensagem: 'Tente de novo em instantes.' }, 500)
    const b = (await request.json()) as Record<string, unknown>
    const u = new URL(request.url)
    const origem = `${u.protocol}//${u.host}`
    const txt = (v: unknown) => (typeof v === 'string' ? v.slice(0, 200) : '')

    if (b.acao === 'entrar') {
      const e = email(b.email)
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return json({ status: 'senha_errada', mensagem: MSG.senha_errada })
      const st = String(await rpc('entrar', { p_email: e, p_senha: txt(b.senha), p_aparelho: txt(b.aparelho) }))
      return json({ status: st, email: e, mensagem: MSG[st] ?? '' })
    }

    if (b.acao === 'definir') {
      const r = (await rpc('definir_senha', { p_token: txt(b.token), p_senha: txt(b.senha), p_aparelho: txt(b.aparelho) })) as { status: string; email?: string }
      return json({ status: r.status, email: r.email, mensagem: MSG[r.status] ?? '' })
    }

    if (b.acao === 'esqueci') {
      const e = email(b.email)
      // a resposta é sempre a mesma, pra ninguém descobrir quais e-mails compraram
      if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) await mandarLinkSenha(origem, e, 'nova').catch(() => false)
      return json({ status: 'ok' })
    }

    return json({ status: 'erro', mensagem: 'Pedido inválido.' }, 400)
  } catch {
    return json({ status: 'erro', mensagem: 'Sem conexão com o servidor. Tente de novo em instantes.' }, 502)
  }
}
