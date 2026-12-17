// Conversa direta com o Supabase (Auth, banco e Storage), sem biblioteca: só fetch.
// A chave abaixo é pública de propósito: quem protege os dados são as regras do banco (RLS e permissões).
import { get, set, del } from 'idb-keyval'

export const SUPABASE_URL = 'https://rqqqzmslfrytiksszvnd.supabase.co'
const CHAVE_PUBLICA = 'sb_publishable_G-2VRsYpgoqIqpoosUenwA_SO8b168N'
const GUARDA = 'forninho-sessao'

export type Sessao = { access_token: string; refresh_token: string; expires_at: number; email: string; user_id: string }

/** erro com um código simples pra tela decidir a mensagem */
export class ErroSupabase extends Error {
  codigo: string
  status: number
  constructor(codigo: string, status = 0) { super(codigo); this.codigo = codigo; this.status = status }
}

let sessao: Sessao | null = null
let carregada = false
let renovando: Promise<Sessao | null> | null = null

async function pedir(caminho: string, init: RequestInit & { token?: string } = {}) {
  const { token, headers, ...resto } = init
  let r: Response
  try {
    r = await fetch(SUPABASE_URL + caminho, {
      ...resto,
      headers: { apikey: CHAVE_PUBLICA, authorization: `Bearer ${token ?? CHAVE_PUBLICA}`, ...(resto.body && typeof resto.body === 'string' ? { 'content-type': 'application/json' } : {}), ...headers },
    })
  } catch {
    throw new ErroSupabase('sem_internet')
  }
  const texto = await r.text()
  let corpo: unknown = null
  try { corpo = texto ? JSON.parse(texto) : null } catch { corpo = texto }
  if (!r.ok) {
    const c = corpo as { error_code?: string; code?: string; message?: string; error?: string; msg?: string } | null
    // erros que as funções do banco levantam chegam em "message" (ex.: endereco_em_uso)
    throw new ErroSupabase(c?.error_code || c?.message || c?.error || c?.msg || `http_${r.status}`, r.status)
  }
  return corpo
}

function guardar(d: { access_token: string; refresh_token: string; expires_in: number; user: { id: string; email?: string } }) {
  sessao = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + d.expires_in * 1000, email: d.user.email ?? '', user_id: d.user.id }
  return set(GUARDA, sessao).then(() => sessao!)
}

export async function sessaoGuardada(): Promise<Sessao | null> {
  if (!carregada) { sessao = (await get<Sessao>(GUARDA)) ?? null; carregada = true }
  return sessao
}

export async function entrar(email: string, senha: string) {
  const d = await pedir('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password: senha }) })
  return guardar(d as Parameters<typeof guardar>[0])
}

/** abre o link do e-mail (convite ou nova senha) e cria a senha */
export async function criarSenhaPeloLink(tipo: 'invite' | 'recovery', tokenHash: string, senha: string) {
  const d = await pedir('/auth/v1/verify', { method: 'POST', body: JSON.stringify({ type: tipo, token_hash: tokenHash }) })
  const s = await guardar(d as Parameters<typeof guardar>[0])
  await pedir('/auth/v1/user', { method: 'PUT', token: s.access_token, body: JSON.stringify({ password: senha }) })
  return s
}

/** token válido pra chamar o banco; renova sozinho quando está pra vencer */
export async function token(): Promise<string> {
  const s = await sessaoGuardada()
  if (!s) throw new ErroSupabase('sem_sessao')
  if (s.expires_at - Date.now() > 60_000) return s.access_token
  renovando ??= pedir('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }) })
    .then((d) => guardar(d as Parameters<typeof guardar>[0]))
    .catch(async (e: ErroSupabase) => {
      // sessão derrubada (saiu de todos os aparelhos, trocou a senha...): pede login de novo
      if (e.status >= 400 && e.status < 500) { await esquecer(); return null }
      throw e
    })
    .finally(() => { renovando = null })
  const nova = await renovando
  if (!nova) throw new ErroSupabase('sem_sessao')
  return nova.access_token
}

export async function rpc<T = unknown>(funcao: string, args: Record<string, unknown> = {}): Promise<T> {
  return pedir(`/rest/v1/rpc/${funcao}`, { method: 'POST', token: await token(), body: JSON.stringify(args) }) as Promise<T>
}

/** manda uma foto pro Storage. Já existindo (mesmo conteúdo), só devolve o endereço */
export async function enviarFoto(caminho: string, arquivo: Blob): Promise<string> {
  try {
    await pedir(`/storage/v1/object/cardapios/${caminho}`, { method: 'POST', token: await token(), body: arquivo, headers: { 'content-type': arquivo.type, 'cache-control': 'max-age=31536000', 'x-upsert': 'false' } })
  } catch (e) {
    const er = e as ErroSupabase
    if (!(er.status === 409 || /duplicate|already exists/i.test(er.codigo))) throw e
  }
  return `${SUPABASE_URL}/storage/v1/object/public/cardapios/${caminho}`
}

async function esquecer() {
  sessao = null
  await del(GUARDA)
}

/** sai neste aparelho; com todos=true derruba o login em todos os aparelhos */
export async function sairDaConta(todos = false) {
  const s = await sessaoGuardada()
  if (s) await pedir(`/auth/v1/logout?scope=${todos ? 'global' : 'local'}`, { method: 'POST', token: await token().catch(() => s.access_token) }).catch(() => {})
  await esquecer()
}
