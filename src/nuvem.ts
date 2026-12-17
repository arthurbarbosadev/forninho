// Os dados do painel na conta (Supabase), pra abrir igual em qualquer aparelho.
// O navegador guarda uma cópia (funciona sem internet e abre rápido); a nuvem é quem manda.
// As fotos sobem pro Storage e no JSON fica só o endereço delas.
import { get, set } from 'idb-keyval'
import { enviarFoto, rpc } from './supabase'
import type { Estado } from './tipos'

/** o que este navegador sabe da nuvem: de quem são os dados guardados aqui, qual versão e se tem coisa por enviar */
export type Meta = { uid: string; versao: number; sujo: boolean }
const META = 'fornada-nuvem'
export const lerMeta = () => get<Meta>(META).then((m) => m ?? null)
export const gravarMeta = (m: Meta) => set(META, m)

export type Remoto = { dados: Estado; versao: number; atualizado_em: string }

export const baixar = () => rpc<Remoto | null>('meu_estado')
export const enviar = (dados: Estado, versao: number) => rpc<number>('salvar_meu_estado', { p_dados: dados, p_versao: versao })

/** guarda uma cópia do que estava neste navegador antes de trocar pelo da nuvem (dá pra recuperar se precisar) */
export const guardarCopia = (dados: unknown) => set('fornada-v1-copia', { em: new Date().toISOString(), dados })

/* ---------------- fotos ---------------- */

const EXT: Record<string, string> = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }
const MAX_FOTO = 2 * 1024 * 1024 // limite do bucket
const subidas = new Map<string, Promise<string | null>>()

/** sobe uma foto (data:...) e devolve o endereço. O nome é o "DNA" dela: foto repetida não sobe de novo */
function subir(foto: string, uid: string): Promise<string | null> {
  if (!subidas.has(foto)) {
    const p = (async () => {
      const blob = await (await fetch(foto)).blob()
      if (!EXT[blob.type] || blob.size > MAX_FOTO) return null
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())), (x) => x.toString(16).padStart(2, '0')).join('')
      return enviarFoto(`${uid}/${hash.slice(0, 40)}.${EXT[blob.type]}`, blob)
    })().catch(() => null)
    subidas.set(foto, p)
    // se falhou (sem internet), tenta de novo na próxima vez
    p.then((r) => { if (!r) subidas.delete(foto) })
  }
  return subidas.get(foto)!
}

function coletar(x: unknown, achadas: Set<string>) {
  if (typeof x === 'string') { if (x.startsWith('data:image/')) achadas.add(x); return }
  if (Array.isArray(x)) { for (const v of x) coletar(v, achadas); return }
  if (x && typeof x === 'object') for (const v of Object.values(x)) coletar(v, achadas)
}

/** troca as fotos (data:...) pelos endereços que já subiram */
export function trocarFotos<T>(x: T, mapa: Map<string, string>): T {
  if (!mapa.size) return x
  const anda = (v: unknown): unknown => {
    if (typeof v === 'string') return mapa.get(v) ?? v
    if (Array.isArray(v)) return v.map(anda)
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, w]) => [k, anda(w)]))
    return v
  }
  return anda(x) as T
}

/** sobe todas as fotos que ainda estão só no aparelho. Devolve foto → endereço (só as que deram certo) */
export async function subirFotos(e: Estado, uid: string): Promise<Map<string, string>> {
  const achadas = new Set<string>()
  coletar(e, achadas)
  const mapa = new Map<string, string>()
  const lista = [...achadas]
  // de 3 em 3 pra não engasgar a internet do celular
  for (let i = 0; i < lista.length; i += 3) {
    await Promise.all(lista.slice(i, i + 3).map(async (f) => { const u = await subir(f, uid); if (u) mapa.set(f, u) }))
  }
  return mapa
}
