export type Unidade = 'g' | 'kg' | 'ml' | 'L' | 'un'
export type Fundo = 'claro' | 'creme' | 'escuro'
export type Fonte = 'nunito' | 'poppins' | 'playfair' | 'inter'
export type Tamanho = 'normal' | 'grande' | 'enorme'
export type TipoNegocio = 'doceria' | 'salgaderia' | 'bolos' | 'marmitaria' | 'padaria' | 'outro'
export type Pagina = 'inicio' | 'encomendas' | 'produtos' | 'materiais' | 'gastos' | 'cardapio' | 'personalizar'

export interface Marca {
  nome: string
  tipo: TipoNegocio
  descricao: string
  logo: string | null
  capa: string | null
  cor: string
  fundo: Fundo
  fonte: Fonte
  fonteTitulo: Fonte | 'pacifico'
  tamanho: Tamanho
  arredondado: boolean
  whatsapp: string
  instagram: string
  endereco: string
  recado: string
  estiloCardapio: 'lista' | 'grade'
  mostrarRodape: boolean
  /** pedidos pelo link */
  aceitandoPedidos: boolean
  avisoFechado: string
  taxaEntrega: number
  pedidoMinimo: number
  antecedencia: number
  fazEntrega: boolean
  rotulos: Record<Pagina, string>
  catProdutos: string[]
  catGastos: string[]
}

export interface Material {
  id: string
  nome: string
  unidade: Unidade
  qtdEmbalagem: number
  preco: number
}

export interface ItemReceita {
  materialId: string
  qtd: number
}

export type Selo = '' | 'novidade' | 'promocao' | 'mais-pedido' | 'esgotado'
export type VendePor = 'unidade' | 'duzia' | 'cento'

export interface Produto {
  id: string
  nome: string
  categoria: string
  descricao: string
  foto: string | null
  rende: number
  itens: ItemReceita[]
  embalagem: number
  margem: number
  preco: number
  noCardapio: boolean
  selo: Selo
  vendePor: VendePor
}

export interface Gasto {
  id: string
  data: string
  descricao: string
  categoria: string
  valor: number
}

export interface ItemEncomenda {
  produtoId: string | null
  nome: string
  qtd: number
  preco: number
}

export type StatusEncomenda = 'fazer' | 'pronto' | 'entregue'

export interface Encomenda {
  id: string
  cliente: string
  telefone: string
  data: string
  hora: string
  itens: ItemEncomenda[]
  sinal: number
  status: StatusEncomenda
  obs: string
}

export interface Estado {
  versao: 1
  pronto: boolean
  marca: Marca
  materiais: Material[]
  produtos: Produto[]
  gastos: Gasto[]
  encomendas: Encomenda[]
  link: LinkCardapio | null
}

export interface LinkCardapio {
  slug: string
  token: string
  publicadoEm: string
  assinatura: string
}
