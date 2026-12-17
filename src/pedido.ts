import type { Encomenda, ItemEncomenda, Produto } from './tipos'
import { hojeISO, uid } from './util'

const numero = (s: string) => Number(s.replace(/\./g, '').replace(',', '.')) || 0
const FATOR: Record<string, number> = { duzia: 12, duzias: 12, 'dúzia': 12, 'dúzias': 12, cento: 100, centos: 100 }
const igual = (a: string, b: string) => a.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase() === b.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()

/** transforma a mensagem que chega do cardápio online numa encomenda pronta pra revisar */
export function lerPedido(texto: string, produtos: Produto[]): Encomenda | null {
  const linhas = texto.replace(/\r/g, '').split('\n').map((l) => l.replace(/[*_]/g, '').trim())
  const itens: ItemEncomenda[] = []
  let cliente = ''
  let data = ''
  let entrega = ''
  let obs = ''
  for (const l of linhas) {
    const it = l.match(/^[•\-·]\s*(.+?)\s+[—–-]\s+R\$\s*([\d.,]+)$/)
    if (it) {
      const [, oque, valor] = it
      const total = numero(valor)
      let qtd = 1, nome = oque
      const a = oque.match(/^(\d+)\s*[×x]\s+(.+)$/i)
      const b = oque.match(/^(\d+)\s+(d[úu]zias?|centos?)\s+de\s+(.+)$/i)
      if (a) { qtd = Number(a[1]); nome = a[2] }
      else if (b) { qtd = Number(b[1]) * (FATOR[b[2].toLowerCase()] ?? 1); nome = b[3] }
      const p = produtos.find((x) => igual(x.nome, nome))
      itens.push({ produtoId: p?.id ?? null, nome: p?.nome ?? nome, qtd, preco: qtd ? Math.round((total / qtd) * 10000) / 10000 : total })
      continue
    }
    const ent = l.match(/^Entrega:\s*R\$\s*([\d.,]+)/i)
    if (ent) { itens.push({ produtoId: null, nome: 'Taxa de entrega', qtd: 1, preco: numero(ent[1]) }); continue }
    const nm = l.match(/^Nome:\s*(.+)$/i); if (nm) { cliente = nm[1]; continue }
    const dt = l.match(/^Para:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/i)
    if (dt) { data = `${dt[3]}-${dt[2].padStart(2, '0')}-${dt[1].padStart(2, '0')}`; continue }
    if (/^(Quero entrega|Vou retirar)$/i.test(l)) { entrega = l; continue }
    const ob = l.match(/^Obs\.?:\s*(.+)$/i); if (ob) { obs = ob[1]; continue }
  }
  if (!itens.length) return null
  return {
    id: uid(), cliente, telefone: '', data: data || hojeISO(), hora: '', itens, sinal: 0, status: 'fazer',
    obs: [entrega, obs].filter(Boolean).join(' · '),
  }
}
