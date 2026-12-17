import type { Estado, Marca, Material, Pagina, Produto, TipoNegocio, Gasto, Encomenda } from './tipos'
import { hojeISO, somaDias, uid } from './util'

export const CORES = [
  { nome: 'Rosa', hex: '#d9466f' },
  { nome: 'Framboesa', hex: '#b8325a' },
  { nome: 'Laranja', hex: '#e2702a' },
  { nome: 'Caramelo', hex: '#b7772f' },
  { nome: 'Chocolate', hex: '#6b4226' },
  { nome: 'Vinho', hex: '#7c2340' },
  { nome: 'Lilás', hex: '#8a5cc7' },
  { nome: 'Azul', hex: '#2f6fcf' },
  { nome: 'Verde', hex: '#2f8a57' },
  { nome: 'Oliva', hex: '#6b7a2f' },
  { nome: 'Grafite', hex: '#3a3a42' },
  { nome: 'Dourado', hex: '#b08a2e' },
]

export const TIPOS: Record<TipoNegocio, { nome: string; cor: string; produtos: string; descricao: string; cats: string[] }> = {
  doceria: { nome: 'Doceria', cor: '#d9466f', produtos: 'Meus doces', descricao: 'Docinhos feitos com carinho para a sua festa.', cats: ['Docinhos', 'Doces finos', 'Sobremesas', 'Kits'] },
  salgaderia: { nome: 'Salgaderia', cor: '#e2702a', produtos: 'Meus salgados', descricao: 'Salgados fresquinhos para festas e encomendas.', cats: ['Fritos', 'Assados', 'Mini salgados', 'Combos'] },
  bolos: { nome: 'Bolos e confeitaria', cor: '#8a5cc7', produtos: 'Meus bolos', descricao: 'Bolos caseiros e de festa, do jeitinho que você pediu.', cats: ['Bolos caseiros', 'Bolos de festa', 'Fatias', 'Tortas'] },
  marmitaria: { nome: 'Marmitaria', cor: '#2f8a57', produtos: 'Minhas marmitas', descricao: 'Comida caseira de verdade, entregue na sua porta.', cats: ['Marmitas', 'Fitness', 'Bebidas', 'Sobremesas'] },
  padaria: { nome: 'Padaria caseira', cor: '#b7772f', produtos: 'Meus pães', descricao: 'Pães e quitutes caseiros, feitos no dia.', cats: ['Pães', 'Roscas', 'Biscoitos', 'Salgados'] },
  outro: { nome: 'Outro', cor: '#2f6fcf', produtos: 'Meus produtos', descricao: 'Feito à mão, com carinho.', cats: ['Produtos', 'Kits', 'Especiais'] },
}

export const ROTULOS_PADRAO: Record<Pagina, string> = {
  inicio: 'Início',
  encomendas: 'Encomendas',
  produtos: 'Meus produtos',
  materiais: 'Materiais',
  gastos: 'Gastos',
  cardapio: 'Cardápio',
  personalizar: 'Personalizar',
}

export const CAT_GASTOS = ['Ingredientes', 'Embalagens', 'Gás e luz', 'Entrega', 'Equipamentos', 'Outros']

export function marcaInicial(tipo: TipoNegocio = 'doceria'): Marca {
  const t = TIPOS[tipo]
  return {
    nome: '',
    tipo,
    descricao: t.descricao,
    logo: null,
    capa: null,
    cor: t.cor,
    fundo: 'creme',
    fonte: 'nunito',
    fonteTitulo: 'nunito',
    tamanho: 'normal',
    arredondado: true,
    whatsapp: '',
    instagram: '',
    endereco: '',
    recado: 'Faça sua encomenda pelo WhatsApp!',
    estiloCardapio: 'grade',
    mostrarRodape: true,
    aceitandoPedidos: true,
    avisoFechado: '',
    taxaEntrega: 0,
    pedidoMinimo: 0,
    antecedencia: 0,
    fazEntrega: true,
    rotulos: { ...ROTULOS_PADRAO, produtos: t.produtos },
    catProdutos: [...t.cats],
    catGastos: [...CAT_GASTOS],
  }
}

export function estadoVazio(): Estado {
  return { versao: 1, pronto: false, marca: marcaInicial(), materiais: [], produtos: [], gastos: [], encomendas: [], link: null }
}

type Ex = { mats: [string, Material['unidade'], number, number][]; prods: { nome: string; cat: number; desc: string; rende: number; itens: [number, number][]; emb: number; margem: number; preco: number }[] }

const EXEMPLOS: Record<TipoNegocio, Ex> = {
  doceria: {
    mats: [['Leite condensado', 'g', 395, 7.49], ['Creme de leite', 'g', 200, 3.99], ['Chocolate em pó', 'g', 200, 9.9], ['Manteiga', 'g', 200, 11.9], ['Chocolate granulado', 'g', 500, 15.9], ['Forminha nº 4 (100 un)', 'un', 100, 6.5]],
    prods: [
      { nome: 'Brigadeiro tradicional', cat: 0, desc: 'O clássico, bem cremoso.', rende: 25, itens: [[0, 395], [1, 100], [2, 30], [3, 15], [4, 120]], emb: 0.07, margem: 150, preco: 1.8 },
      { nome: 'Beijinho', cat: 0, desc: 'Com coco fresquinho.', rende: 25, itens: [[0, 395], [1, 100], [3, 15]], emb: 0.07, margem: 150, preco: 1.8 },
      { nome: 'Brigadeiro gourmet', cat: 1, desc: 'Chocolate nobre e acabamento especial.', rende: 20, itens: [[0, 395], [1, 200], [2, 60], [3, 20]], emb: 0.15, margem: 180, preco: 3.5 },
    ],
  },
  salgaderia: {
    mats: [['Farinha de trigo', 'kg', 1, 5.49], ['Frango desfiado', 'kg', 1, 22.9], ['Óleo', 'ml', 900, 7.99], ['Requeijão', 'g', 200, 8.5], ['Farinha de rosca', 'g', 500, 6.9], ['Caixa para 100 salgados', 'un', 1, 3.5]],
    prods: [
      { nome: 'Coxinha de frango', cat: 0, desc: 'Massa macia e recheio caprichado.', rende: 100, itens: [[0, 1000], [1, 800], [2, 400], [3, 200], [4, 300]], emb: 0.04, margem: 120, preco: 0.9 },
      { nome: 'Risole de queijo', cat: 0, desc: 'Crocante por fora, cremoso por dentro.', rende: 100, itens: [[0, 1000], [2, 400], [4, 300]], emb: 0.04, margem: 120, preco: 0.85 },
      { nome: 'Esfiha de carne', cat: 1, desc: 'Assada na hora.', rende: 60, itens: [[0, 1000], [2, 100]], emb: 0.05, margem: 130, preco: 1.5 },
    ],
  },
  bolos: {
    mats: [['Farinha de trigo', 'kg', 1, 5.49], ['Açúcar', 'kg', 1, 4.79], ['Ovos (30 un)', 'un', 30, 21.9], ['Leite', 'L', 1, 5.29], ['Manteiga', 'g', 200, 11.9], ['Caixa para bolo', 'un', 1, 4.5]],
    prods: [
      { nome: 'Bolo de cenoura com chocolate', cat: 0, desc: 'Fofinho, com cobertura generosa.', rende: 1, itens: [[0, 300], [1, 300], [2, 4], [3, 200], [4, 50]], emb: 4.5, margem: 150, preco: 45 },
      { nome: 'Bolo de festa (1 kg)', cat: 1, desc: 'Recheio e decoração do seu jeito.', rende: 1, itens: [[0, 400], [1, 350], [2, 6], [3, 300], [4, 100]], emb: 6, margem: 200, preco: 110 },
      { nome: 'Fatia de bolo', cat: 2, desc: 'Perfeita para o café da tarde.', rende: 12, itens: [[0, 300], [1, 300], [2, 4], [3, 200]], emb: 0.8, margem: 150, preco: 8 },
    ],
  },
  marmitaria: {
    mats: [['Arroz', 'kg', 5, 27.9], ['Feijão', 'kg', 1, 8.49], ['Frango (filé)', 'kg', 1, 24.9], ['Legumes', 'kg', 1, 9.9], ['Óleo', 'ml', 900, 7.99], ['Marmita descartável', 'un', 1, 0.9]],
    prods: [
      { nome: 'Marmita tradicional', cat: 0, desc: 'Arroz, feijão, carne e salada.', rende: 1, itens: [[0, 150], [1, 100], [2, 150], [3, 80], [4, 10]], emb: 0.9, margem: 110, preco: 22 },
      { nome: 'Marmita fitness', cat: 1, desc: 'Frango grelhado e legumes.', rende: 1, itens: [[2, 180], [3, 200], [4, 5]], emb: 0.9, margem: 110, preco: 26 },
      { nome: 'Kit 5 marmitas', cat: 0, desc: 'Sua semana resolvida.', rende: 1, itens: [[0, 750], [1, 500], [2, 750], [3, 400], [4, 50]], emb: 4.5, margem: 90, preco: 99 },
    ],
  },
  padaria: {
    mats: [['Farinha de trigo', 'kg', 5, 24.9], ['Fermento biológico', 'g', 500, 14.9], ['Açúcar', 'kg', 1, 4.79], ['Leite', 'L', 1, 5.29], ['Ovos (30 un)', 'un', 30, 21.9], ['Saquinho de papel', 'un', 100, 12]],
    prods: [
      { nome: 'Pão caseiro', cat: 0, desc: 'Macio, feito no dia.', rende: 2, itens: [[0, 1000], [1, 20], [2, 80], [3, 400], [4, 2]], emb: 0.12, margem: 150, preco: 14 },
      { nome: 'Rosca de coco', cat: 1, desc: 'Docinha e fofinha.', rende: 2, itens: [[0, 800], [1, 20], [2, 200], [3, 300], [4, 3]], emb: 0.12, margem: 150, preco: 22 },
      { nome: 'Biscoito de polvilho (pacote)', cat: 2, desc: 'Sequinho e crocante.', rende: 10, itens: [[0, 500], [4, 4]], emb: 0.12, margem: 160, preco: 9 },
    ],
  },
  outro: {
    mats: [['Matéria-prima', 'kg', 1, 20], ['Embalagem', 'un', 50, 25]],
    prods: [{ nome: 'Produto de exemplo', cat: 0, desc: 'Troque pelo seu produto.', rende: 10, itens: [[0, 1000]], emb: 0.5, margem: 120, preco: 6 }],
  },
}

export function exemplos(tipo: TipoNegocio, cats: string[]): Pick<Estado, 'materiais' | 'produtos' | 'gastos' | 'encomendas'> {
  const ex = EXEMPLOS[tipo]
  const materiais: Material[] = ex.mats.map(([nome, unidade, qtdEmbalagem, preco]) => ({ id: uid(), nome, unidade, qtdEmbalagem, preco }))
  const produtos: Produto[] = ex.prods.map((p) => ({
    id: uid(), nome: p.nome, categoria: cats[p.cat] ?? cats[0] ?? '', descricao: p.desc, foto: null, rende: p.rende,
    itens: p.itens.map(([mi, qtd]) => ({ materialId: materiais[mi].id, qtd })), embalagem: p.emb, margem: p.margem, preco: p.preco, noCardapio: true, selo: '', vendePor: p.rende >= 20 ? 'cento' : 'unidade',
  }))
  const h = hojeISO()
  const g = (dias: number, descricao: string, categoria: string, valor: number): Gasto => ({ id: uid(), data: somaDias(h, dias), descricao, categoria, valor })
  const gastos: Gasto[] = [
    g(-2, 'Compra no atacado', 'Ingredientes', 186.4), g(-9, 'Embalagens', 'Embalagens', 64.9), g(-40, 'Botijão de gás', 'Gás e luz', 125),
    g(-38, 'Compra no atacado', 'Ingredientes', 210.3), g(-45, 'Embalagens', 'Embalagens', 48), g(-70, 'Compra no atacado', 'Ingredientes', 172.5), g(-75, 'Batedeira nova', 'Equipamentos', 289.9),
  ]
  const p0 = produtos[0], p1 = produtos[1] ?? produtos[0]
  const e = (dias: number, cliente: string, itens: [Produto, number][], sinal: number, status: Encomenda['status']): Encomenda => ({
    id: uid(), cliente, telefone: '', data: somaDias(h, dias), hora: '15:00', sinal, status, obs: '',
    itens: itens.map(([p, qtd]) => ({ produtoId: p.id, nome: p.nome, qtd, preco: p.preco })),
  })
  const tot = (itens: [Produto, number][]) => itens.reduce((s, [p, q]) => s + p.preco * q, 0)
  const q = (p: Produto, alvo: number) => Math.max(1, Math.round(alvo / Math.max(0.01, p.preco)))
  const lotes: [number, string, [Produto, number][], 'fazer' | 'pronto' | 'entregue'][] = [
    [0, 'Maria (exemplo)', [[p0, q(p0, 180)]], 'pronto'],
    [2, 'Dona Cida (exemplo)', [[p0, q(p0, 90)], [p1, q(p1, 90)]], 'fazer'],
    [-5, 'Juliana (exemplo)', [[p1, q(p1, 270)]], 'entregue'],
    [-8, 'Aniversário do Pedro (exemplo)', [[p0, q(p0, 360)], [p1, q(p1, 180)]], 'entregue'],
    [-33, 'Festa da Ana (exemplo)', [[p0, q(p0, 360)]], 'entregue'],
    [-64, 'Carlos (exemplo)', [[p1, q(p1, 216)]], 'entregue'],
  ]
  const encomendas = lotes.map(([d, c, it, st]) => e(d, c, it, st === 'entregue' ? tot(it) : Math.round(tot(it) / 2), st))
  return { materiais, produtos, gastos, encomendas }
}
