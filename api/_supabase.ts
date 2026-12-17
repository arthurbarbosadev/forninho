// Acesso do servidor ao Supabase. Arquivo com "_" na frente: não vira rota.
// SUPABASE_SECRET_KEY: chave secreta (sb_secret_... ou a service_role antiga). Só existe aqui no servidor.
// SUPABASE_KEY: chave pública, usada só pra ler cardápio publicado.

export const URL_BANCO = process.env.SUPABASE_URL
const SECRETA = process.env.SUPABASE_SECRET_KEY
const PUBLICA = process.env.SUPABASE_KEY

// chave nova (sb_...) vai só no "apikey"; a antiga (JWT) também vai no Authorization
const cabecalhos = (chave: string) => ({
  apikey: chave,
  ...(chave.startsWith('eyJ') ? { authorization: `Bearer ${chave}` } : {}),
  'content-type': 'application/json',
})

async function chamar(caminho: string, corpo: unknown, chave: string | undefined) {
  if (!URL_BANCO || !chave) throw new Error('config')
  const r = await fetch(URL_BANCO + caminho, { method: 'POST', headers: cabecalhos(chave), body: JSON.stringify(corpo) })
  const texto = await r.text()
  let dados: unknown = null
  try { dados = texto ? JSON.parse(texto) : null } catch { dados = texto }
  return { ok: r.ok, status: r.status, dados }
}

/** leitura de tabela com a chave secreta (só o servidor). caminho: "cardapios?select=slug" */
export async function lerServidor(caminho: string) {
  if (!URL_BANCO || !SECRETA) throw new Error('config')
  const { 'content-type': _ct, ...h } = cabecalhos(SECRETA)
  void _ct
  const r = await fetch(`${URL_BANCO}/rest/v1/${caminho}`, { headers: h })
  return { ok: r.ok, status: r.status, dados: r.ok ? ((await r.json()) as unknown) : null }
}

/** função do banco com a chave secreta (só o servidor) */
export const rpcServidor = (fn: string, args: Record<string, unknown>) => chamar(`/rest/v1/rpc/${fn}`, args, SECRETA)

/** função do banco com a chave pública (o mesmo que qualquer visitante pode fazer) */
export const rpcPublico = (fn: string, args: Record<string, unknown>) => chamar(`/rest/v1/rpc/${fn}`, args, PUBLICA)

/** cria o link de convite ou de nova senha sem o Supabase mandar e-mail (quem manda somos nós, pelo Resend) */
export async function gerarLink(tipo: 'invite' | 'recovery', email: string): Promise<{ tokenHash: string; userId: string } | null> {
  const r = await chamar('/auth/v1/admin/generate_link', { type: tipo, email }, SECRETA)
  if (!r.ok) { console.log(`[auth:generate_link] ${r.status} ${JSON.stringify(r.dados).slice(0, 200)}`); return null }
  const d = r.dados as { id?: string; hashed_token?: string; user?: { id?: string }; properties?: { hashed_token?: string } }
  const tokenHash = d.properties?.hashed_token ?? d.hashed_token
  const userId = d.user?.id ?? d.id
  return tokenHash && userId ? { tokenHash, userId } : null
}
