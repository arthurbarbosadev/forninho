import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { get, set } from 'idb-keyval'
import type { Estado } from './tipos'
import { estadoVazio, ROTULOS_PADRAO } from './presets'

const CHAVE = 'fornada-v1'

type Ctx = {
  estado: Estado
  muda: (f: (e: Estado) => Estado) => void
  substitui: (e: Estado) => void
}
const C = createContext<Ctx | null>(null)

export function useEstado() {
  const c = useContext(C)
  if (!c) throw new Error('sem estado')
  return c
}

/** garante campos novos em backups antigos */
export function normaliza(x: Partial<Estado> | null | undefined): Estado {
  const base = estadoVazio()
  if (!x || typeof x !== 'object') return base
  return {
    ...base,
    ...x,
    versao: 1,
    marca: { ...base.marca, ...(x.marca ?? {}), rotulos: { ...ROTULOS_PADRAO, ...(x.marca?.rotulos ?? {}) } },
    materiais: Array.isArray(x.materiais) ? x.materiais : [],
    produtos: Array.isArray(x.produtos) ? x.produtos.map((p) => ({ ...p, selo: p.selo ?? '', vendePor: p.vendePor ?? 'unidade' })) : [],
    gastos: Array.isArray(x.gastos) ? x.gastos : [],
    encomendas: Array.isArray(x.encomendas) ? x.encomendas : [],
    link: x.link && typeof x.link.slug === 'string' && typeof x.link.token === 'string' ? x.link : null,
  }
}

export function Provedor({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    get(CHAVE)
      .then((v) => setEstado(normaliza(v as Estado)))
      .catch(() => setEstado(estadoVazio()))
  }, [])

  useEffect(() => {
    if (!estado) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      set(CHAVE, estado).catch(() => alert('Não consegui salvar no aparelho. Libere espaço ou baixe um backup em Personalizar.'))
    }, 250)
  }, [estado])

  if (!estado)
    return (
      <div className="min-h-dvh grid place-items-center text-stone-500">
        <p>Carregando…</p>
      </div>
    )

  return (
    <C.Provider value={{ estado, muda: (f) => setEstado((e) => (e ? f(e) : e)), substitui: (e) => setEstado(normaliza(e)) }}>
      {children}
    </C.Provider>
  )
}
