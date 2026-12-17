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

/** o mesmo tema, mas só dentro de um pedaço da tela (a prévia do site no editor) */
export function temaNoPedaco(m: Tema): { 'data-fundo': string; 'data-arred': string; style: React.CSSProperties; className: string } {
  return {
    className: 'tema-site',
    'data-fundo': m.fundo,
    'data-arred': m.arredondado ? 'sim' : 'nao',
    style: { '--c': m.cor, '--c-ink': tintaSobre(m.cor), '--fonte': FONTES[m.fonte] ?? FONTES.nunito, '--fonte-titulo': FONTES[m.fonteTitulo] ?? FONTES.nunito } as React.CSSProperties,
  }
}

/** aplica cores, letras e formato na página inteira */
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
