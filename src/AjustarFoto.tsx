import { useEffect, useRef, useState } from 'react'
import { Check, Minus, Plus, RotateCw, Move } from 'lucide-react'
import { Modal } from './ui'
import { codificar } from './util'

type Fonte = HTMLCanvasElement

const MAX_FONTE = 2400

/** desenha qualquer coisa decodificada num canvas, já reduzido */
function paraCanvas(img: CanvasImageSource & { width: number; height: number }): Fonte {
  const esc = Math.min(1, MAX_FONTE / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(img.width * esc))
  c.height = Math.max(1, Math.round(img.height * esc))
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return c
}

function porTag(url: string): Promise<Fonte> {
  return new Promise((ok, erro) => {
    const img = new Image()
    // foto que já está na nuvem: pede com CORS pra poder recortar de novo
    if (/^https?:/.test(url)) img.crossOrigin = 'anonymous'
    img.onload = () => ok(paraCanvas(img))
    img.onerror = () => erro(new Error('imagem'))
    img.src = url
  })
}

const pareceHeic = (f: File) => /heic|heif/i.test(f.type) || /\.(heic|heif)$/i.test(f.name)

/** abre praticamente qualquer foto: jpg, png, webp, gif, avif, bmp, svg e a HEIC do iPhone */
export async function abrirImagem(f: File): Promise<Fonte> {
  if (!pareceHeic(f)) {
    try {
      const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' })
      const c = paraCanvas(bmp)
      bmp.close()
      return c
    } catch { /* tenta do jeito antigo */ }
    const url = URL.createObjectURL(f)
    try { return await porTag(url) } catch { /* pode ser HEIC sem extensão */ } finally { URL.revokeObjectURL(url) }
  }
  const heic2any = (await import('heic2any')).default
  const saida = await heic2any({ blob: f, toType: 'image/jpeg', quality: 0.9 })
  const blob = Array.isArray(saida) ? saida[0] : saida
  const url = URL.createObjectURL(blob)
  try { return await porTag(url) } finally { URL.revokeObjectURL(url) }
}

export const abrirDeEndereco = (url: string) => porTag(url)

function girar(c: Fonte): Fonte {
  const n = document.createElement('canvas')
  n.width = c.height
  n.height = c.width
  const ctx = n.getContext('2d')!
  ctx.translate(n.width, 0)
  ctx.rotate(Math.PI / 2)
  ctx.drawImage(c, 0, 0)
  return n
}

/**
 * Tela pra arrumar a foto: arrasta pra posicionar, aproxima/afasta e gira.
 * proporcao = largura/altura do recorte. saida = largura final em px.
 */
export function AjustarFoto({ fonte: inicial, proporcao, redondo, saida, png, pronto, fecha }: {
  fonte: Fonte; proporcao: number; redondo?: boolean; saida: number; png?: boolean
  pronto: (dataUrl: string) => void; fecha: () => void
}) {
  const caixa = useRef<HTMLDivElement>(null)
  const tela = useRef<HTMLCanvasElement>(null)
  const [fonte, setFonte] = useState(inicial)
  const [W, setW] = useState(0)
  const H = W / proporcao
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const arrasto = useRef<{ id: number; x: number; y: number; px: number; py: number } | null>(null)
  const dedos = useRef(new Map<number, { x: number; y: number }>())
  const pinca = useRef<{ d: number; z: number } | null>(null)

  useEffect(() => {
    const el = caixa.current!
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const base = W ? Math.max(W / fonte.width, H / fonte.height) : 1
  const esc = base * zoom
  const lw = fonte.width * esc
  const lh = fonte.height * esc
  const prende = (x: number, y: number, w = lw, h = lh) => ({ x: Math.min(0, Math.max(W - w, x)), y: Math.min(0, Math.max(H - h, y)) })

  // centraliza quando abre, gira ou muda de tamanho
  useEffect(() => { if (W) setPos(null) }, [W, fonte])
  const p = pos ?? { x: (W - lw) / 2, y: (H - lh) / 2 }

  const mudaZoom = (z: number) => {
    const nz = Math.min(5, Math.max(1, z))
    const ne = base * nz
    const cx = (W / 2 - p.x) / esc
    const cy = (H / 2 - p.y) / esc
    setZoom(nz)
    setPos(prende(W / 2 - cx * ne, H / 2 - cy * ne, fonte.width * ne, fonte.height * ne))
  }

  const baixo = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture(e.pointerId)
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (dedos.current.size === 2) {
      const [a, b] = [...dedos.current.values()]
      pinca.current = { d: Math.hypot(a.x - b.x, a.y - b.y), z: zoom }
      arrasto.current = null
    } else {
      arrasto.current = { id: e.pointerId, x: e.clientX, y: e.clientY, px: p.x, py: p.y }
    }
  }
  const move = (e: React.PointerEvent) => {
    if (!dedos.current.has(e.pointerId)) return
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinca.current && dedos.current.size === 2) {
      const [a, b] = [...dedos.current.values()]
      mudaZoom(pinca.current.z * (Math.hypot(a.x - b.x, a.y - b.y) / pinca.current.d))
      return
    }
    const a = arrasto.current
    if (a && a.id === e.pointerId) setPos(prende(a.px + e.clientX - a.x, a.py + e.clientY - a.y))
  }
  const cima = (e: React.PointerEvent) => {
    dedos.current.delete(e.pointerId)
    if (dedos.current.size < 2) pinca.current = null
    if (arrasto.current?.id === e.pointerId) arrasto.current = null
  }

  // desenha a foto (só quando abre ou gira)
  useEffect(() => {
    const el = tela.current
    if (!el) return
    el.width = fonte.width
    el.height = fonte.height
    el.getContext('2d')!.drawImage(fonte, 0, 0)
  }, [fonte, W])

  const salvar = () => {
    const ow = saida
    const oh = Math.round(ow / proporcao)
    const k = ow / W
    const c = document.createElement('canvas')
    c.width = ow
    c.height = oh
    const ctx = c.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    if (!png) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, ow, oh) }
    ctx.drawImage(fonte, p.x * k, p.y * k, lw * k, lh * k)
    pronto(codificar(c, 0.9, png))
  }

  return (
    <Modal
      titulo="Arrumar a foto"
      fecha={fecha}
      rodape={<><button className="btn btn-g" onClick={fecha}>Cancelar</button><button className="btn btn-p" onClick={salvar}><Check size={20} /> Pronto</button></>}
    >
      <p className="muted text-sm flex items-center gap-1.5"><Move size={16} /> Arraste a foto com o dedo pra escolher a parte que aparece.</p>
      <div
        ref={caixa}
        className="relative w-full overflow-hidden select-none cursor-grab active:cursor-grabbing"
        style={{ height: H || undefined, aspectRatio: W ? undefined : String(proporcao), touchAction: 'none', background: 'repeating-conic-gradient(#e9e4df 0 25%, #fff 0 50%) 0 0/20px 20px', borderRadius: 'var(--r-sm)' }}
        onPointerDown={baixo}
        onPointerMove={move}
        onPointerUp={cima}
        onPointerCancel={cima}
        onWheel={(e) => mudaZoom(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}
      >
        {W > 0 && (
          <canvas
            className="absolute top-0 left-0 pointer-events-none"
            ref={tela}
            style={{ width: lw, height: lh, transform: `translate(${p.x}px, ${p.y}px)` }}
          />
        )}
        {redondo && W > 0 && (
          <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle at center, transparent calc(50% - 1px), rgba(0,0,0,.45) 50%)' }} />
        )}
        <div className="absolute inset-0 pointer-events-none border-2" style={{ borderColor: 'rgba(255,255,255,.8)', borderRadius: 'inherit' }} />
      </div>
      <div className="flex items-center gap-2">
        <button className="btn btn-s !px-3 shrink-0" onClick={() => mudaZoom(zoom / 1.2)} aria-label="Afastar"><Minus size={20} /></button>
        <input type="range" min={1} max={5} step={0.01} value={zoom} onChange={(e) => mudaZoom(Number(e.target.value))} className="flex-1 accent-[var(--c)]" aria-label="Aproximar" />
        <button className="btn btn-s !px-3 shrink-0" onClick={() => mudaZoom(zoom * 1.2)} aria-label="Aproximar"><Plus size={20} /></button>
        <button className="btn btn-g !px-3 shrink-0" onClick={() => { setZoom(1); setFonte(girar(fonte)) }} aria-label="Girar"><RotateCw size={20} /></button>
      </div>
    </Modal>
  )
}
