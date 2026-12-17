import type { ReactNode } from 'react'
import { BookOpen, Globe, Link2 } from 'lucide-react'
import { ICONE_TIPO } from './marca'
import type { MarcaPublica } from './online'
import { linkWhats } from './util'

/* Pedaços que todos os sites usam: links, ícones das redes, logo redonda e o botão do WhatsApp. */

/** link de verdade no site; na prévia do app vira só aparência (não sai da página) */
export function Acao({ href, previa, className, style, children, rotulo }: { href: string; previa?: boolean; className?: string; style?: React.CSSProperties; children: ReactNode; rotulo?: string }) {
  if (previa || !href) return <span className={className} style={style} aria-label={rotulo}>{children}</span>
  const interno = href.startsWith('#')
  const rola = (e: React.MouseEvent) => {
    if (!interno) return
    e.preventDefault()
    document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return <a href={href} target={interno ? undefined : '_blank'} rel={interno ? undefined : 'noopener'} onClick={rola} className={className} style={style} aria-label={rotulo}>{children}</a>
}

type Ic = { size?: number }

/** desenho do WhatsApp (balão com telefone) */
export function IconeWhats({ size = 24 }: Ic) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M3.5 20.5l1.3-4.2A8.6 8.6 0 1 1 8 19.4l-4.5 1.1z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M9.2 7.9c.2-.4.5-.4.8-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.3 0 .5-.1.7l-.5.6c-.1.2-.1.3 0 .5.5.9 1.3 1.7 2.3 2.2.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.3.3.6l-.1.6c-.1.6-.9 1.2-1.6 1.2-2.6 0-6.2-3.2-6.4-6 0-.6.2-1.4.6-1.9z" fill="currentColor" />
    </svg>
  )
}
export function IconeInstagram({ size = 24 }: Ic) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="12" cy="12" r="3.9" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="17.2" cy="6.8" r="1.15" fill="currentColor" />
    </svg>
  )
}
export function IconeFacebook({ size = 24 }: Ic) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M13.6 21v-7.4h2.5l.4-3h-2.9V8.8c0-.9.3-1.5 1.5-1.5h1.5V4.6c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.3H8.2v3h2.5V21h2.9z" fill="currentColor" />
    </svg>
  )
}
export function IconeTiktok({ size = 24 }: Ic) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M15.2 3c.3 2.2 1.7 3.8 3.9 4v3c-1.4 0-2.7-.4-3.9-1.2v6.1a5.3 5.3 0 1 1-5.3-5.3c.3 0 .5 0 .8.1v3.1a2.3 2.3 0 1 0 1.5 2.1V3h3z" fill="currentColor" />
    </svg>
  )
}

/** foto redonda: a foto própria do bloco (se tiver) ou o logo da marca */
export function Avatar({ marca, foto, tamanho, borda = 'var(--card)' }: { marca: MarcaPublica; foto?: string | null; tamanho: number; borda?: string }) {
  const img = foto || marca.logo
  const Icone = ICONE_TIPO[marca.tipo] ?? ICONE_TIPO.outro
  const b = borda === 'none' ? undefined : `${Math.max(2, Math.round(tamanho / 26))}px solid ${borda}`
  return img ? (
    <img src={img} alt="" className="rounded-full object-cover shrink-0" style={{ width: tamanho, height: tamanho, border: b }} />
  ) : (
    <div className="rounded-full grid place-items-center shrink-0" style={{ width: tamanho, height: tamanho, background: 'var(--c)', color: 'var(--c-ink)', border: b }}><Icone size={tamanho * 0.48} /></div>
  )
}

/** botão redondo do WhatsApp no canto da tela */
export function BotaoWhats({ marca, previa, alto }: { marca: MarcaPublica; previa?: boolean; alto?: boolean }) {
  if (!marca.whatsapp) return null
  return (
    <Acao href={linkWhats(marca.whatsapp, `Olá, ${marca.nome}! Vim pelo seu site.`)} previa={previa} className={`whats-flutuante ${previa ? 'na-previa' : ''} ${alto ? 'alto' : ''}`} rotulo="Falar no WhatsApp">
      <span className="whats-flutuante-txt">Fale com a gente</span>
      <span className="whats-flutuante-bola"><IconeWhats size={30} /></span>
    </Acao>
  )
}

export const ICONE_SITE = { cardapio: BookOpen, links: Link2, vitrine: Globe }
