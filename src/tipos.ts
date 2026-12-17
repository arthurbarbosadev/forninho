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
  facebook: string
  tiktok: string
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
  /** até 3 sites: cardápio, página de links, vitrine */
  sites: Site[]
}

export type TipoSite = 'cardapio' | 'links' | 'vitrine'
export type TipoBotao = 'whatsapp' | 'instagram' | 'mapa' | 'site' | 'outro'

/** botão da página de links. Em "site", url guarda o id do outro site */
export interface BotaoLink {
  id: string
  tipo: TipoBotao
  titulo: string
  url: string
  ativo: boolean
}

export interface Site {
  id: string
  tipo: TipoSite
  /** nome que só a dona vê */
  nome: string
  /** a página, de cima pra baixo */
  blocos: Bloco[]
  /** botão redondo do WhatsApp no canto da tela */
  whatsFlutuante: boolean
  /** cores, letras e cantos do site (separados do painel) */
  tema: TemaSite
  /** logo do site (separado do logo do painel: cada site pode ter o seu) */
  logo: string | null
  /** como o site aparece no Google */
  seo: SeoSite
  pub: LinkCardapio | null
}

export type TemaSite = Pick<Marca, 'cor' | 'fundo' | 'fonte' | 'fonteTitulo' | 'arredondado'>

export interface SeoSite {
  /** título na aba e no Google (vazio = automático) */
  titulo: string
  /** frase do Google (vazio = automática) */
  descricao: string
  /** cidade ou bairro: ajuda quem procura perto */
  cidade: string
  /** aparecer nas buscas */
  indexar: boolean
}

/* ---------- blocos da página ---------- */

export type TipoBloco = 'cabecalho' | 'banner' | 'apresentacao' | 'produtos' | 'destaques' | 'texto' | 'botoes' | 'galeria' | 'info' | 'chamada' | 'rodape'

/** pra onde um botão ou item de menu leva:
 *  "#<id do bloco>" rola a página · "whats" abre o WhatsApp · "site:<id>" outro site dela · "https://..." link de fora */
export type Alvo = string

export interface ItemMenu { id: string; texto: string; alvo: Alvo }

interface BlocoBase { id: string; oculto?: boolean }
export interface BlocoCabecalho extends BlocoBase { tipo: 'cabecalho'; logo: boolean; foto?: string | null; sacola?: boolean; nome: boolean; menu: ItemMenu[]; botaoWhats: boolean; estilo: 'claro' | 'cor'; fixo: boolean }
export interface BlocoBanner extends BlocoBase { tipo: 'banner'; imagem: string | null; formato: 'largo' | 'medio' | 'alto'; titulo: string; subtitulo: string; botao: string; alvo: Alvo }
export interface BlocoApresentacao extends BlocoBase { tipo: 'apresentacao'; logo: boolean; foto?: string | null; frase: boolean }
export interface BlocoProdutos extends BlocoBase { tipo: 'produtos'; titulo: string; estilo: 'lista' | 'grade'; pedidos: boolean }
export interface BlocoDestaques extends BlocoBase { tipo: 'destaques'; titulo: string; produtos: string[] }
export interface BlocoTexto extends BlocoBase { tipo: 'texto'; titulo: string; texto: string; centro: boolean }
export interface BlocoBotoes extends BlocoBase { tipo: 'botoes'; botoes: BotaoLink[] }
export interface BlocoGaleria extends BlocoBase { tipo: 'galeria'; titulo: string; fotos: string[] }
export interface BlocoInfo extends BlocoBase { tipo: 'info'; titulo: string; horario: string; endereco: boolean }
export interface BlocoChamada extends BlocoBase { tipo: 'chamada'; titulo: string; texto: string; botao: string }
export interface BlocoRodape extends BlocoBase { tipo: 'rodape'; logo: boolean; foto?: string | null; texto: string; redes: boolean; contato: boolean; horario: string; copyright: string }

export type Bloco = BlocoCabecalho | BlocoBanner | BlocoApresentacao | BlocoProdutos | BlocoDestaques | BlocoTexto | BlocoBotoes | BlocoGaleria | BlocoInfo | BlocoChamada | BlocoRodape

export interface LinkCardapio {
  slug: string
  token: string
  publicadoEm: string
  assinatura: string
}
