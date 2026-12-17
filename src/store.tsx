import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { get, set } from 'idb-keyval'
import type { Estado } from './tipos'
import { arrumaBlocos, blocosModelo, estadoVazio, novoSite, ROTULOS_PADRAO, seoVazio, temaDe, TIPOS_SITE, type Antigo } from './presets'
import type { LinkCardapio, Marca, Site } from './tipos'

/** sites salvos. Backups antigos tinham um link só (vira o primeiro cardápio);
 *  sites de antes dos blocos viram a página modelo do tipo, com o que ela já tinha escrito */
function sitesDe(x: Partial<Estado> & { link?: LinkCardapio | null }, marca: Marca): Site[] {
  if (Array.isArray(x.sites) && x.sites.length) {
    const lista = x.sites.slice(0, 3)
    return lista.map((s) => {
      const tipo = s.tipo ?? 'cardapio'
      const blocos = Array.isArray(s.blocos) && s.blocos.length ? s.blocos : blocosModelo(tipo, { marca, sites: lista as Site[] }, s as unknown as Antigo)
      return { id: s.id, tipo, nome: s.nome || TIPOS_SITE[tipo].nome, blocos: arrumaBlocos(blocos), whatsFlutuante: s.whatsFlutuante ?? tipo !== 'links', tema: { ...temaDe(marca), ...(s.tema ?? {}) }, logo: s.logo !== undefined ? s.logo : marca.logo, seo: { ...seoVazio(), ...(s.seo ?? {}) }, pub: s.pub ?? null }
    })
  }
  const velho = x.link && typeof x.link.slug === 'string' && typeof x.link.token === 'string' ? x.link : null
  return [{ ...novoSite('cardapio', [], marca), pub: velho }]
}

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
export function normaliza(x: (Partial<Estado> & { link?: LinkCardapio | null }) | null | undefined): Estado {
  const base = estadoVazio()
  if (!x || typeof x !== 'object') return base
  const rotulos = { ...ROTULOS_PADRAO, ...(x.marca?.rotulos ?? {}) }
  if (rotulos.cardapio === 'Cardápio') rotulos.cardapio = ROTULOS_PADRAO.cardapio // nome antigo vira "Meu site"
  const marca: Marca = { ...base.marca, ...(x.marca ?? {}), rotulos }
  return {
    ...base,
    ...x,
    versao: 1,
    marca,
    materiais: Array.isArray(x.materiais) ? x.materiais : [],
    produtos: Array.isArray(x.produtos) ? x.produtos.map((p) => ({ ...p, selo: p.selo ?? '', vendePor: p.vendePor ?? 'unidade' })) : [],
    gastos: Array.isArray(x.gastos) ? x.gastos : [],
    encomendas: Array.isArray(x.encomendas) ? x.encomendas : [],
    sites: sitesDe(x, marca),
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
