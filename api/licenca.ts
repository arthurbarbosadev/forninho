// Libera o app num aparelho: e-mail da compra + identificador secreto do aparelho.
// Até 2 aparelhos por compra. O navegador nunca vê o banco.

const URL_BANCO = process.env.SUPABASE_URL
const CHAVE = process.env.SUPABASE_KEY

function json(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
}

const RESPOSTAS: Record<string, string> = {
  ok: '',
  nao_encontrado: 'Não achamos uma compra com esse e-mail. Confira se é o mesmo e-mail que você usou pra pagar.',
  bloqueada: 'Essa compra foi cancelada ou reembolsada.',
  limite: 'Esse acesso já está em uso em 2 aparelhos. Cada compra vale pra 2 aparelhos.',
  aparelho_invalido: 'Não consegui identificar este aparelho. Recarregue a página e tente de novo.',
}

/** POST /api/licenca { email, aparelho } -> { status, mensagem } */
export async function POST(request: Request) {
  try {
    const b = (await request.json()) as { email?: unknown; aparelho?: unknown }
    const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : ''
    const aparelho = typeof b.aparelho === 'string' ? b.aparelho : ''
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) return json({ status: 'nao_encontrado', mensagem: 'Digite um e-mail válido.' })
    if (!URL_BANCO || !CHAVE) throw new Error('config')
    const r = await fetch(`${URL_BANCO}/rest/v1/rpc/conferir_licenca`, {
      method: 'POST',
      headers: { apikey: CHAVE, authorization: `Bearer ${CHAVE}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_email: email, p_aparelho: aparelho }),
    })
    if (!r.ok) return json({ status: 'erro', mensagem: 'Tente de novo em instantes.' }, 502)
    const status = String(await r.json())
    return json({ status, mensagem: RESPOSTAS[status] ?? 'Tente de novo em instantes.' })
  } catch {
    return json({ status: 'erro', mensagem: 'Tente de novo em instantes.' }, 400)
  }
}
