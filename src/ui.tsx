import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ImagePlus, Move, Trash2, X, type LucideIcon } from 'lucide-react'
import { AjustarFoto, abrirDeEndereco, abrirImagem } from './AjustarFoto'

export function Titulo({ titulo, sub, acao }: { titulo: string; sub?: string; acao?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div>
        <h1 className="titulo text-[1.65rem] leading-tight font-extrabold">{titulo}</h1>
        {sub && <p className="muted mt-1">{sub}</p>}
      </div>
      {acao}
    </div>
  )
}

export function Vazio({ icone: I, titulo, texto, acao }: { icone: LucideIcon; titulo: string; texto: string; acao?: ReactNode }) {
  return (
    <div className="card p-8 text-center flex flex-col items-center gap-3">
      <div className="suave tinta-c rounded-full p-4"><I size={30} /></div>
      <p className="titulo text-lg font-extrabold">{titulo}</p>
      <p className="muted max-w-md">{texto}</p>
      {acao}
    </div>
  )
}

export function Campo({ rotulo, dica, children }: { rotulo: string; dica?: string; children: ReactNode }) {
  return (
    <div>
      <label className="rot">{rotulo}</label>
      {children}
      {dica && <p className="dica">{dica}</p>}
    </div>
  )
}

export function Texto({ rotulo, dica, valor, muda, ...p }: { rotulo: string; dica?: string; valor: string; muda: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const id = useId()
  return (
    <div>
      <label className="rot" htmlFor={id}>{rotulo}</label>
      <input id={id} className="inp" value={valor} onChange={(e) => muda(e.target.value)} {...p} />
      {dica && <p className="dica">{dica}</p>}
    </div>
  )
}

export function AreaTexto({ rotulo, dica, valor, muda, placeholder }: { rotulo: string; dica?: string; valor: string; muda: (v: string) => void; placeholder?: string }) {
  const id = useId()
  return (
    <div>
      <label className="rot" htmlFor={id}>{rotulo}</label>
      <textarea id={id} className="inp" value={valor} placeholder={placeholder} onChange={(e) => muda(e.target.value)} />
      {dica && <p className="dica">{dica}</p>}
    </div>
  )
}

const paraTexto = (n: number) => (Number.isFinite(n) && n !== 0 ? String(Math.round(n * 1000) / 1000).replace('.', ',') : '')
const paraNumero = (s: string) => {
  const limpo = s.replace(/[^\d,.-]/g, '')
  const n = limpo.includes(',') ? Number(limpo.replace(/\./g, '').replace(',', '.')) : Number(limpo)
  return Number.isFinite(n) ? n : 0
}

/** campo numérico que aceita vírgula: "12,50" */
export function Numero({ rotulo, dica, valor, muda, prefixo, sufixo, placeholder }: { rotulo: string; dica?: string; valor: number; muda: (n: number) => void; prefixo?: string; sufixo?: string; placeholder?: string }) {
  const id = useId()
  const [txt, setTxt] = useState(paraTexto(valor))
  const ultimo = useRef(valor)
  useEffect(() => {
    if (valor !== ultimo.current) { setTxt(paraTexto(valor)); ultimo.current = valor }
  }, [valor])
  return (
    <div>
      <label className="rot" htmlFor={id}>{rotulo}</label>
      <div className="relative">
        {prefixo && <span className="absolute left-3.5 top-1/2 -translate-y-1/2 muted font-bold pointer-events-none">{prefixo}</span>}
        <input
          id={id}
          className="inp"
          style={{ paddingLeft: prefixo ? '2.7rem' : undefined, paddingRight: sufixo ? '3.4rem' : undefined }}
          inputMode="decimal"
          value={txt}
          placeholder={placeholder ?? '0'}
          onChange={(e) => { setTxt(e.target.value); const n = paraNumero(e.target.value); ultimo.current = n; muda(n) }}
        />
        {sufixo && <span className="absolute right-3.5 top-1/2 -translate-y-1/2 muted font-bold pointer-events-none">{sufixo}</span>}
      </div>
      {dica && <p className="dica">{dica}</p>}
    </div>
  )
}

export function Escolha<T extends string>({ rotulo, valor, muda, opcoes, dica }: { rotulo: string; valor: T; muda: (v: T) => void; opcoes: { v: T; t: string }[]; dica?: string }) {
  const id = useId()
  return (
    <div>
      <label className="rot" htmlFor={id}>{rotulo}</label>
      <select id={id} className="inp" value={valor} onChange={(e) => muda(e.target.value as T)}>
        {opcoes.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
      </select>
      {dica && <p className="dica">{dica}</p>}
    </div>
  )
}

export function Modal({ titulo, fecha, children, rodape }: { titulo: string; fecha: () => void; children: ReactNode; rodape?: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && fecha()
    window.addEventListener('keydown', k)
    const o = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = o }
  }, [fecha])
  return (
    <div className="fundo-modal" onMouseDown={(e) => e.target === e.currentTarget && fecha()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 border-b linha" style={{ background: 'var(--card)' }}>
          <h2 className="titulo text-xl font-extrabold">{titulo}</h2>
          <button className="btn btn-g !min-h-10 !px-3" onClick={fecha} aria-label="Fechar"><X size={20} /></button>
        </div>
        <div className="p-5 space-y-4">{children}</div>
        {rodape && <div className="rodape-modal sticky bottom-0 px-5 py-4 border-t linha flex gap-2 justify-end" style={{ background: 'var(--card)' }}>{rodape}</div>}
      </div>
    </div>
  )
}

/** escolher foto + arrumar (arrastar, aproximar, girar). proporcao = largura/altura de onde ela aparece */
export function Foto({ rotulo, valor, muda, redondo, max = 900, proporcao = 1, dica }: { rotulo: string; valor: string | null; muda: (v: string | null) => void; redondo?: boolean; max?: number; proporcao?: number; dica?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const [carregando, setCarregando] = useState(false)
  const [ajustando, setAjustando] = useState<HTMLCanvasElement | null>(null)
  const larga = proporcao > 1.2
  const abrir = async (fonte: () => Promise<HTMLCanvasElement>) => {
    setCarregando(true)
    try { setAjustando(await fonte()) } catch { alert('Não consegui abrir essa imagem. Tente tirar um print dela e escolher o print.') } finally { setCarregando(false) }
  }
  return (
    <div>
      <label className="rot">{rotulo}</label>
      <div className={`flex gap-4 ${larga ? 'flex-col items-stretch' : 'items-center'}`}>
        <button
          type="button"
          onClick={() => (valor ? abrir(() => abrirDeEndereco(valor)) : ref.current?.click())}
          className={`suave tinta-c grid place-items-center overflow-hidden border-2 border-dashed shrink-0 ${larga ? 'w-full' : 'size-24'}`}
          style={{ borderColor: 'color-mix(in oklab, var(--c) 45%, transparent)', borderRadius: redondo ? '999px' : 'var(--r-sm)', aspectRatio: larga ? String(proporcao) : undefined }}
          aria-label={valor ? `Arrumar ${rotulo.toLowerCase()}` : `Escolher ${rotulo.toLowerCase()}`}
        >
          {valor ? <img src={valor} alt="" className="size-full object-cover" /> : <ImagePlus size={28} />}
        </button>
        <div className={`flex gap-2 ${larga ? 'flex-wrap' : 'flex-col'}`}>
          <button type="button" className="btn btn-s" onClick={() => ref.current?.click()} disabled={carregando}>
            <ImagePlus size={18} /> {carregando ? 'Abrindo…' : valor ? 'Trocar foto' : 'Escolher foto'}
          </button>
          {valor && <button type="button" className="btn btn-g" onClick={() => abrir(() => abrirDeEndereco(valor))} disabled={carregando}><Move size={18} /> Arrumar</button>}
          {valor && <button type="button" className="btn btn-g" onClick={() => muda(null)}><Trash2 size={18} /> Tirar</button>}
        </div>
        <input
          ref={ref}
          type="file"
          accept="image/*,.heic,.heif"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) abrir(() => abrirImagem(f))
          }}
        />
      </div>
      {dica && <p className="dica">{dica}</p>}
      {ajustando && (
        <AjustarFoto
          fonte={ajustando}
          proporcao={redondo ? 1 : proporcao}
          redondo={redondo}
          saida={max}
          png={redondo}
          fecha={() => setAjustando(null)}
          pronto={(v) => { muda(v); setAjustando(null) }}
        />
      )}
    </div>
  )
}

export function Info({ icone: I, rotulo, valor, sub, destaque }: { icone: LucideIcon; rotulo: string; valor: string; sub?: string; destaque?: boolean }) {
  return (
    <div className={`card p-4 ${destaque ? 'suave' : ''}`}>
      <div className="flex items-center gap-2 muted font-bold text-sm"><I size={18} className="tinta-c" /> {rotulo}</div>
      <div className="text-[1.25rem] sm:text-[1.55rem] font-extrabold mt-1 tabular-nums whitespace-nowrap">{valor}</div>
      {sub && <div className="muted text-sm mt-0.5">{sub}</div>}
    </div>
  )
}
