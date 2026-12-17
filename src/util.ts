import type { Encomenda, Material, Produto, Unidade } from './tipos'

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const dinheiro = (v: number) => fmt.format(Number.isFinite(v) ? v : 0)

export const hojeISO = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
export const somaDias = (iso: string, n: number) => {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const nomeMes = (i: number) => MESES[i]

export const dataBonita = (iso: string) => {
  if (!iso) return ''
  const h = hojeISO()
  if (iso === h) return 'Hoje'
  if (iso === somaDias(h, 1)) return 'Amanhã'
  if (iso === somaDias(h, -1)) return 'Ontem'
  const d = new Date(iso + 'T12:00:00')
  const s = `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`
  return s[0].toUpperCase() + s.slice(1)
}

/** "2026-12" de uma data ISO */
export const chaveMes = (iso: string) => iso.slice(0, 7)

/** custo por unidade base (g, ml ou un) */
export const custoBase = (m: Material) => {
  const fator = m.unidade === 'kg' || m.unidade === 'L' ? 1000 : 1
  const total = m.qtdEmbalagem * fator
  return total > 0 ? m.preco / total : 0
}
export const unidadeBase = (u: Unidade) => (u === 'kg' || u === 'g' ? 'g' : u === 'L' || u === 'ml' ? 'ml' : 'un')

export const custoReceita = (p: Produto, materiais: Material[]) =>
  p.itens.reduce((s, it) => {
    const m = materiais.find((x) => x.id === it.materialId)
    return s + (m ? custoBase(m) * it.qtd : 0)
  }, 0)

export const custoUnidade = (p: Produto, materiais: Material[]) =>
  custoReceita(p, materiais) / Math.max(1, p.rende || 1) + (p.embalagem || 0)

export const precoSugerido = (p: Produto, materiais: Material[]) => custoUnidade(p, materiais) * (1 + (p.margem || 0) / 100)

export const totalEncomenda = (e: Encomenda) => e.itens.reduce((s, i) => s + i.qtd * i.preco, 0)
export const falta = (e: Encomenda) => Math.max(0, totalEncomenda(e) - (e.sinal || 0))

/** reduz uma imagem enviada para caber bem no aparelho */
export function lerImagem(file: File, max = 900, qualidade = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader()
    fr.onerror = () => reject(fr.error)
    fr.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('imagem inválida'))
      img.onload = () => {
        const esc = Math.min(1, max / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * esc)
        c.height = Math.round(img.height * esc)
        const ctx = c.getContext('2d')!
        ctx.drawImage(img, 0, 0, c.width, c.height)
        const png = file.type === 'image/png' || file.type === 'image/svg+xml'
        resolve(c.toDataURL(png ? 'image/png' : 'image/jpeg', qualidade))
      }
      img.src = fr.result as string
    }
    fr.readAsDataURL(file)
  })
}

/** texto claro ou escuro sobre uma cor */
export function tintaSobre(hex: string) {
  const h = hex.replace('#', '')
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return L > 0.45 ? '#1d1a17' : '#ffffff'
}

export const soNumeros = (s: string) => s.replace(/\D/g, '')
export const linkWhats = (tel: string, texto?: string) => {
  let n = soNumeros(tel)
  if (n && n.length <= 11) n = '55' + n
  return `https://wa.me/${n}${texto ? '?text=' + encodeURIComponent(texto) : ''}`
}

/** transforma o canvas em imagem: WebP (nítido e leve, mantém transparência) e, se o navegador não gerar WebP, JPEG ou PNG */
export function codificar(c: HTMLCanvasElement, qualidade = 0.9, transparente = false): string {
  const webp = c.toDataURL('image/webp', qualidade)
  if (webp.startsWith('data:image/webp')) return webp
  return transparente ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', qualidade)
}
