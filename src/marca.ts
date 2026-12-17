import { Cake, Cookie, Croissant, Soup, Store, Wheat, type LucideIcon } from 'lucide-react'
import type { Fonte, Marca, TipoNegocio } from './tipos'
import { tintaSobre } from './util'

export const FONTES: Record<Fonte | 'pacifico', string> = {
  nunito: "'Nunito', system-ui, sans-serif",
  poppins: "'Poppins', system-ui, sans-serif",
  playfair: "'Playfair Display', Georgia, serif",
  inter: "'Inter', system-ui, sans-serif",
  pacifico: "'Pacifico', cursive",
}

export const ICONE_TIPO: Record<TipoNegocio, LucideIcon> = { doceria: Cookie, salgaderia: Croissant, bolos: Cake, marmitaria: Soup, padaria: Wheat, outro: Store }

type Tema = Pick<Marca, 'fundo' | 'arredondado' | 'cor' | 'fonte' | 'fonteTitulo'> & { tamanho?: Marca['tamanho'] }

/** aplica cores, letras e formato da marca na página inteira */
export function aplicarTema(m: Tema) {
  const r = document.documentElement
  r.dataset.fundo = m.fundo
  r.dataset.arred = m.arredondado ? 'sim' : 'nao'
  r.dataset.tam = m.tamanho ?? 'normal'
  r.style.setProperty('--c', m.cor)
  r.style.setProperty('--c-ink', tintaSobre(m.cor))
  r.style.setProperty('--fonte', FONTES[m.fonte] ?? FONTES.nunito)
  r.style.setProperty('--fonte-titulo', FONTES[m.fonteTitulo] ?? FONTES.nunito)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', m.cor)
}
