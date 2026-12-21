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
  { nome: 'Brigadeiro gourmet', categoria: 'Docinhos', descricao: 'Chocolate belga e granulado crocante.', foto: F('brigadeiro.jpg'), preco: 2.2, selo: 'mais-pedido', vendePor: 'cento' },
  { nome: 'Beijinho de coco', categoria: 'Docinhos', descricao: 'Coco fresquinho, bem macio.', foto: F('beijinho.jpg'), preco: 1.9, selo: '', vendePor: 'cento' },
  { nome: 'Bombom de morango no pote', categoria: 'Potes', descricao: 'Morango, creme de ninho e ganache.', foto: F('bombom.jpg'), preco: 12, selo: 'novidade', vendePor: 'unidade' },
  { nome: 'Bolo de pote de ninho', categoria: 'Potes', descricao: 'Massa fofinha com morango.', foto: F('bolopote.jpg'), preco: 14, selo: '', vendePor: 'unidade' },
  { nome: 'Brownie com casquinha', categoria: 'Brownies', descricao: 'Úmido por dentro, crocante por fora.', foto: F('brownie.jpg'), preco: 9, selo: 'promocao', vendePor: 'unidade' },
]
const SALGADOS: P[] = [
  { nome: 'Coxinha de frango', categoria: 'Fritos', descricao: 'Massa leve e recheio cremoso.', foto: F('coxinha.jpg'), preco: 0.95, selo: 'mais-pedido', vendePor: 'cento' },
  { nome: 'Kibe', categoria: 'Fritos', descricao: 'Carne temperada com hortelã.', foto: F('kibe.jpg'), preco: 0.9, selo: '', vendePor: 'cento' },
  { nome: 'Mini pizza', categoria: 'Assados', descricao: 'Molho caseiro, queijo e orégano.', foto: F('minipizza.jpg'), preco: 1.2, selo: 'novidade', vendePor: 'cento' },
  { nome: 'Esfiha aberta de carne', categoria: 'Assados', descricao: 'Massa macia, feita na hora.', foto: F('esfiha.jpg'), preco: 4.5, selo: '', vendePor: 'unidade' },
  { nome: 'Combo festa · 300 salgados', categoria: 'Combos', descricao: 'Coxinha, kibe, bolinha e risole.', foto: F('capa-salgados-re.jpg'), preco: 265, selo: 'promocao', vendePor: 'unidade' },
]
const PADARIA: P[] = [
  { nome: 'Pão de queijo', categoria: 'Pães', descricao: 'Mineiro, quentinho e casquinha crocante.', foto: F('paodequeijo.jpg'), preco: 14 / 12, selo: 'mais-pedido', vendePor: 'duzia' },
  { nome: 'Pão francês', categoria: 'Pães', descricao: 'Sai do forno às 6h e às 16h.', foto: F('paofrances.jpg'), preco: 0.9, selo: '', vendePor: 'unidade' },
  { nome: 'Pão caseiro trançado', categoria: 'Pães', descricao: 'Massa de leite, bem fofinha.', foto: F('paotrancado.jpg'), preco: 16, selo: '', vendePor: 'unidade' },
  { nome: 'Croissant de manteiga', categoria: 'Folhados', descricao: 'Folhado na manteiga de verdade.', foto: F('croissant.jpg'), preco: 9, selo: 'novidade', vendePor: 'unidade' },
  { nome: 'Sonho de creme', categoria: 'Doces', descricao: 'Recheio generoso de creme.', foto: F('sonho.jpg'), preco: 7, selo: '', vendePor: 'unidade' },
  { nome: 'Bolo de fubá', categoria: 'Doces', descricao: 'Receita da casa, com erva-doce.', foto: F('bolofuba.jpg'), preco: 22, selo: '', vendePor: 'unidade' },
]
const MARMITAS: P[] = [
  { nome: 'Frango grelhado', categoria: 'Do dia', descricao: 'Arroz, feijão e legumes no vapor.', foto: F('marm-frango.jpg'), preco: 22, selo: 'mais-pedido', vendePor: 'unidade' },
  { nome: 'Strogonoff de frango', categoria: 'Do dia', descricao: 'Com arroz e batata palha.', foto: F('strogonoff.jpg'), preco: 24, selo: '', vendePor: 'unidade' },
  { nome: 'Feijoada completa', categoria: 'Do dia', descricao: 'Só às quartas e sábados.', foto: F('feijoada.jpg'), preco: 29, selo: 'novidade', vendePor: 'unidade' },
  { nome: 'Kit fit · 5 marmitas', categoria: 'Fit', descricao: 'Carne, batata doce e brócolis.', foto: F('marm-fit.jpg'), preco: 105, selo: 'promocao', vendePor: 'unidade' },
]
const BOLOS: P[] = [
  { nome: 'Naked cake de frutas vermelhas', categoria: 'Bolos de festa', descricao: 'Massa de baunilha e creme de ninho.', foto: F('naked.jpg'), preco: 120, selo: 'mais-pedido', vendePor: 'unidade' },
  { nome: 'Red velvet', categoria: 'Bolos de festa', descricao: 'Com cream cheese de verdade.', foto: F('redvelvet.jpg'), preco: 135, selo: 'novidade', vendePor: 'unidade' },
  { nome: 'Bolo de chocolate', categoria: 'Caseiros', descricao: 'Molhadinho, com ganache brilhante.', foto: F('bolochoc.jpg'), preco: 89, selo: '', vendePor: 'unidade' },
  { nome: 'Bolo de pote', categoria: 'Caseiros', descricao: 'Ninho com morango.', foto: F('bolopote-bella.jpg'), preco: 14, selo: '', vendePor: 'unidade' },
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
  // 0 · doceria, cardápio em grade, rosa
  { tipoSite: 'cardapio', negocio: 'doceria', produtos: DOCES, marca: { nome: 'Ateliê Doce Lar', descricao: 'Doces finos pra festa e pra presentear.', cor: '#d9466f', fundo: 'creme', fonte: 'nunito', fonteTitulo: 'pacifico', logo: F('logo-doce-lar.jpg'), capa: F('capa-doce-lar.jpg'), estiloCardapio: 'grade' }, sacola: { p0: 1 } },
  // 1 · salgados, cardápio em grade, laranja
  { tipoSite: 'cardapio', negocio: 'salgaderia', produtos: SALGADOS, marca: { nome: 'Salgados da Rê', descricao: 'Salgadinhos fritos na hora pra sua festa.', cor: '#e0571f', fundo: 'claro', fonte: 'poppins', fonteTitulo: 'poppins', logo: F('logo-salgados-re.jpg'), capa: F('capa-salgados-re.jpg'), estiloCardapio: 'grade' }, sacola: { p0: 2 } },
  // 2 · padaria, cardápio em lista, fundo escuro e dourado
  { tipoSite: 'cardapio', negocio: 'padaria', produtos: PADARIA, marca: { nome: 'Trigo de Ouro', descricao: 'Padaria artesanal · pão quentinho o dia todo.', cor: '#c9963a', fundo: 'escuro', fonte: 'inter', fonteTitulo: 'playfair', logo: F('logo-trigo.jpg'), capa: F('capa-trigo.jpg'), estiloCardapio: 'grade' } },
  // 3 · marmitas, cardápio em grade, verde
  { tipoSite: 'cardapio', negocio: 'marmitaria', produtos: MARMITAS, marca: { nome: 'Marmitas da Cida', descricao: 'Comida caseira, entregue no almoço.', cor: '#2f8a57', fundo: 'creme', fonte: 'nunito', fonteTitulo: 'poppins', logo: F('logo-cida.jpg'), capa: F('capa-cida.jpg'), estiloCardapio: 'grade' } },
  // 4 · bolos, site da loja, roxo
  {
    tipoSite: 'vitrine', negocio: 'bolos', produtos: BOLOS,
    marca: { nome: 'Bella Confeitaria', descricao: 'Bolos de festa do jeitinho que você sonhou.', cor: '#8a5cc7', fundo: 'claro', fonte: 'poppins', fonteTitulo: 'playfair', logo: F('logo-bella.jpg'), capa: F('capa-bella.jpg'), endereco: 'Rua das Flores, 120 · Centro', recado: 'Bateu vontade de bolo?' },
    ajusta: (b) => b.map((x) => x.tipo === 'texto' ? { ...x, texto: 'Começamos na cozinha de casa, em 2019. Hoje fazemos bolos pra aniversários, casamentos e pro café da tarde, sempre com receita de família.' } : x.tipo === 'info' ? { ...x, horario: 'Ter a sáb, das 9h às 18h' } : x),
  },
  // 5 · salgados, link da bio
  { tipoSite: 'links', negocio: 'salgaderia', produtos: SALGADOS, marca: { nome: 'Salgados da Rê', descricao: 'Encomende seu cento pelo WhatsApp!', cor: '#e0571f', fundo: 'claro', fonte: 'poppins', fonteTitulo: 'poppins', logo: F('logo-salgados-re.jpg'), capa: F('capa-salgados-re.jpg') }, ajusta: comDestaques },
]

const i = Math.max(0, Math.min(MODELOS.length - 1, Number(new URLSearchParams(location.search).get('m') ?? 0)))
const mo = MODELOS[i]
const marca: Marca = { ...marcaInicial(mo.negocio), whatsapp: '11900000000', instagram: '@seunegocio', endereco: 'Zona Leste · SP', ...mo.marca }
const produtos = mo.produtos.map((p, k) => prod(k, p))
const cardapio: Site = { id: 's-card', tipo: 'cardapio', nome: 'Cardápio', blocos: blocosModelo('cardapio', { marca }), whatsFlutuante: true, tema: temaDe(marca), logo: marca.logo, seo: { titulo: '', descricao: '', cidade: '', indexar: true }, pub: { slug: 'exemplo', token: '' } } as Site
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
