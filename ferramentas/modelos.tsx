/* Modelos da página de vendas, montados com o mesmo gerador de páginas do app
   (blocosModelo → recorte → Pagina). Abra com ?m=0, ?m=1… e tire o print.
   Só roda no npm run dev; não entra no build. */
import { createRoot } from 'react-dom/client'
import '../src/index.css'
import { Pagina } from '../src/blocos'
import { aplicarTema } from '../src/marca'
import { recorte } from '../src/online'
import { blocosModelo, marcaInicial, temaDe } from '../src/presets'
import { BotaoWhats } from '../src/sites'
import type { Bloco, Estado, Marca, Produto, Site, TipoNegocio, TipoSite } from '../src/tipos'

const F = (n: string) => `/ferramentas/fotos/${n}`

type P = Pick<Produto, 'nome' | 'categoria' | 'descricao' | 'foto' | 'preco' | 'selo' | 'vendePor'>
const prod = (i: number, p: P): Produto => ({ id: `p${i}`, rende: 1, itens: [], embalagem: 0, margem: 0, noCardapio: true, ...p })

const DOCES: P[] = [
  { nome: 'Brigadeiro tradicional', categoria: 'Docinhos', descricao: 'O clássico, bem cremoso.', foto: F('p0.jpg'), preco: 1.8, selo: 'mais-pedido', vendePor: 'cento' },
  { nome: 'Docinho no copinho', categoria: 'Docinhos', descricao: 'Brigadeiro de colher pra festa.', foto: F('p1.jpg'), preco: 1.8, selo: 'novidade', vendePor: 'cento' },
  { nome: 'Doces finos sortidos', categoria: 'Doces finos', descricao: 'Mini tortinhas e trufas com acabamento especial.', foto: F('p2.jpg'), preco: 3.5, selo: '', vendePor: 'cento' },
  { nome: 'Bolo de cenoura com chocolate', categoria: 'Sobremesas', descricao: 'Fofinho, com calda generosa.', foto: F('p3.jpg'), preco: 45, selo: 'promocao', vendePor: 'unidade' },
  { nome: 'Bolo de chocolate', categoria: 'Sobremesas', descricao: 'Massa molhadinha e cobertura cremosa.', foto: F('p4.jpg'), preco: 89, selo: '', vendePor: 'unidade' },
]
const BOLOS: P[] = [
  { nome: 'Bolo de cenoura', categoria: 'Bolos caseiros', descricao: 'Com calda de chocolate de verdade.', foto: F('p3.jpg'), preco: 45, selo: 'mais-pedido', vendePor: 'unidade' },
  { nome: 'Bolo de chocolate', categoria: 'Bolos de festa', descricao: 'Massa molhadinha e cobertura cremosa.', foto: F('p4.jpg'), preco: 89, selo: 'novidade', vendePor: 'unidade' },
  { nome: 'Mini doces pra mesa', categoria: 'Docinhos', descricao: 'Pra completar a mesa do bolo.', foto: F('p2.jpg'), preco: 3.5, selo: '', vendePor: 'cento' },
  { nome: 'Docinho no copinho', categoria: 'Docinhos', descricao: 'Brigadeiro de colher pra festa.', foto: F('p1.jpg'), preco: 1.8, selo: '', vendePor: 'cento' },
]

/** link da bio com os mais pedidos embaixo dos botões */
const comDestaques = (b: Bloco[]): Bloco[] => {
  const k = b.findIndex((x) => x.tipo === 'botoes')
  return [...b.slice(0, k + 1), { id: 'dest', tipo: 'destaques', titulo: 'Os mais pedidos', produtos: [] }, ...b.slice(k + 1)]
}

type Modelo = {
  tipoSite: TipoSite
  negocio: TipoNegocio
  marca: Partial<Marca>
  produtos: P[]
  /** mexe nos blocos que o gerador criou */
  ajusta?: (b: Bloco[]) => Bloco[]
  /** quantidades já na sacola, pra mostrar o pedido sendo montado */
  sacola?: Record<string, number>
}

const MODELOS: Modelo[] = [
  // 0 · cardápio em grade, rosa
  { tipoSite: 'cardapio', negocio: 'doceria', produtos: DOCES, marca: { nome: 'Doces da Ana', descricao: 'Docinhos e bolos feitos com carinho pra sua festa.', cor: '#d9466f', fundo: 'creme', fonte: 'nunito', fonteTitulo: 'pacifico', capa: F('capa.jpg'), estiloCardapio: 'grade' }, sacola: { p0: 2 } },
  // 1 · cardápio em lista, chocolate, fundo escuro
  { tipoSite: 'cardapio', negocio: 'doceria', produtos: DOCES, marca: { nome: 'Cacau Atelier', descricao: 'Doces finos e bolos artesanais.', cor: '#b08a2e', fundo: 'escuro', fonte: 'inter', fonteTitulo: 'playfair', capa: F('p2.jpg'), estiloCardapio: 'lista' } },
  // 2 · link da bio
  { tipoSite: 'links', negocio: 'doceria', produtos: DOCES, marca: { nome: 'Doces da Ana', descricao: 'Docinhos e bolos feitos com carinho. Peça pelo WhatsApp!', cor: '#d9466f', fundo: 'creme', fonte: 'nunito', fonteTitulo: 'pacifico', capa: F('capa.jpg') }, ajusta: comDestaques },
  // 3 · vitrine (site da loja)
  {
    tipoSite: 'vitrine', negocio: 'bolos', produtos: BOLOS,
    marca: { nome: 'Bella Confeitaria', descricao: 'Bolos de festa e caseiros, do jeitinho que você sonhou.', cor: '#8a5cc7', fundo: 'claro', fonte: 'poppins', fonteTitulo: 'playfair', capa: F('bolo.jpg'), endereco: 'Rua das Flores, 120 · Centro', recado: 'Bateu vontade de bolo?' },
    ajusta: (b) => b.map((x) => x.tipo === 'texto' ? { ...x, texto: 'Começamos na cozinha de casa, em 2019. Hoje fazemos bolos pra aniversários, casamentos e pro café da tarde, sempre com receita de família.' } : x.tipo === 'info' ? { ...x, horario: 'Ter a sáb, das 9h às 18h' } : x),
  },
  // 4 · cardápio de bolos, caramelo
  { tipoSite: 'cardapio', negocio: 'bolos', produtos: BOLOS, marca: { nome: 'Bolos da Vó Lu', descricao: 'Bolo caseiro de verdade, feito no dia.', cor: '#e2702a', fundo: 'creme', fonte: 'nunito', fonteTitulo: 'nunito', capa: F('p3.jpg'), estiloCardapio: 'grade' } },
  // 5 · link da bio, verde
  { tipoSite: 'links', negocio: 'doceria', produtos: DOCES, marca: { nome: 'Doce Jardim', descricao: 'Brigadeiros gourmet pra festas e presentes.', cor: '#2f8a57', fundo: 'claro', fonte: 'poppins', fonteTitulo: 'poppins', capa: F('p1.jpg') }, ajusta: comDestaques },
]

const i = Math.max(0, Math.min(MODELOS.length - 1, Number(new URLSearchParams(location.search).get('m') ?? 0)))
const mo = MODELOS[i]
const marca: Marca = { ...marcaInicial(mo.negocio), whatsapp: '11900000000', instagram: '@seunegocio', endereco: 'Zona Leste · SP', ...mo.marca }
const produtos = mo.produtos.map((p, k) => prod(k, p))
const cardapio: Site = { id: 's-card', tipo: 'cardapio', nome: 'Cardápio', blocos: blocosModelo('cardapio', { marca }), whatsFlutuante: true, tema: temaDe(marca), logo: null, seo: { titulo: '', descricao: '', cidade: '', indexar: true }, pub: { slug: 'exemplo', token: '' } } as Site
const site: Site = mo.tipoSite === 'cardapio' ? cardapio : { ...cardapio, id: 's-1', tipo: mo.tipoSite, blocos: blocosModelo(mo.tipoSite, { marca, sites: [cardapio] }), whatsFlutuante: mo.tipoSite !== 'links' }
if (mo.ajusta) site.blocos = mo.ajusta(site.blocos)
const estado = { versao: 1, pronto: true, marca, materiais: [], produtos, gastos: [], encomendas: [], sites: [cardapio, site] } as unknown as Estado
const dados = recorte(estado, site, true)
aplicarTema(dados.marca)

const qtds = mo.sacola ?? {}
const carrinho = { qtd: (id: string) => qtds[id] ?? 0, muda: () => {} }
const n = Object.values(qtds).reduce((s, x) => s + x, 0)
const vende = site.blocos.some((b) => b.tipo === 'produtos')

createRoot(document.getElementById('root')!).render(
  <div className="min-h-dvh">
    <div className="mx-auto max-w-[40rem]" style={{ background: 'var(--card)' }}>
      <Pagina dados={dados} carrinho={vende ? carrinho : undefined} sacola={vende ? { n, abrir: () => {} } : undefined} previa />
    </div>
    {site.whatsFlutuante && <BotaoWhats marca={dados.marca} previa />}
  </div>,
)
