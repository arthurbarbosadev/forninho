// Título e descrição que o Google mostra. Usado pelo servidor (api/og) e pela prévia no app.
// Arquivo com "_" na frente: não vira rota. Sem dependências, pra rodar nos dois lados.

export type DadosSeo = {
  tipo?: string
  marca?: { nome?: string; descricao?: string; tipo?: string; endereco?: string }
  produtos?: { nome?: string; categoria?: string }[]
  seo?: { titulo?: string; descricao?: string; cidade?: string; indexar?: boolean }
}

export const LIMITE_TITULO = 60
export const LIMITE_DESCRICAO = 160

const O_QUE: Record<string, string> = { doceria: 'Doces', salgaderia: 'Salgados', bolos: 'Bolos', marmitaria: 'Marmitas', padaria: 'Padaria', outro: '' }

/** corta no fim de uma palavra, sem passar do limite */
export function corta(s: string, n: number) {
  const t = s.replace(/\s+/g, ' ').trim()
  if (t.length <= n) return t
  const c = t.slice(0, n - 1)
  return (c.slice(0, c.lastIndexOf(' ') > n * 0.6 ? c.lastIndexOf(' ') : c.length).replace(/[\s,.;:·-]+$/, '')) + '…'
}

/** "Docinhos · Cardápio de salgados em Campinas" */
export function tituloSeo(d: DadosSeo): string {
  const proprio = d.seo?.titulo?.trim()
  if (proprio) return corta(proprio, 70)
  const nome = d.marca?.nome?.trim() || 'Cardápio'
  const oque = O_QUE[d.marca?.tipo ?? ''] ?? ''
  const cidade = d.seo?.cidade?.trim()
  const tipo = d.tipo ?? 'cardapio'
  const miolo = tipo === 'cardapio'
    ? (oque ? `Cardápio de ${oque.toLowerCase()}` : 'Cardápio e pedidos')
    : oque || 'Encomendas'
  return corta(`${nome} · ${miolo}${cidade ? ` em ${cidade}` : ''}`, 70)
}

/** frase do Google: a dela, ou montada com a apresentação, os produtos e a cidade */
export function descricaoSeo(d: DadosSeo): string {
  const propria = d.seo?.descricao?.trim()
  if (propria) return corta(propria, LIMITE_DESCRICAO)
  const cidade = d.seo?.cidade?.trim()
  const frase = d.marca?.descricao?.trim().replace(/[.!]+$/, '')
  const nomes = [...new Set((d.produtos ?? []).map((p) => p.nome?.trim()).filter(Boolean))].slice(0, 4) as string[]
  const partes = [
    frase ? `${frase}.` : '',
    nomes.length ? `${nomes.join(', ')} e mais.` : '',
    `Peça pelo WhatsApp${cidade ? ` em ${cidade}` : ''}.`,
  ].filter(Boolean)
  return corta(partes.join(' '), LIMITE_DESCRICAO)
}
