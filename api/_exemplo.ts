// O site de exemplo (seuforninho.com.br/exemplo): fica aqui no código, não no banco.
// Assim ele sai junto com cada deploy e ninguém apaga sem querer. Fotos em public/exemplo/.
// Tudo fictício: a Ana, a rua e o telefone não existem.

const WHATS = '(11) 90000-0000'
const F = (arquivo: string) => `/exemplo/${arquivo}`

export const EXEMPLO = {
  atualizado_em: '2026-12-18T12:00:00+00:00',
  dados: {
    v: 2,
    tipo: 'cardapio',
    whatsFlutuante: true,
    seo: {
      titulo: 'Doces da Ana · Brigadeiros, doces finos e bolos na Vila Carrão',
      descricao: 'Brigadeiro gourmet, doces finos, bolos caseiros e kits de festa feitos na hora. Peça pelo WhatsApp, entrega na Zona Leste de São Paulo.',
      cidade: 'Vila Carrão, São Paulo',
      indexar: false,
    },
    marca: {
      nome: 'Doces da Ana',
      tipo: 'doceria',
      descricao: 'Docinhos, doces finos e bolos feitos à mão, com receita de família, pra deixar sua festa mais gostosa.',
      logo: F('logo.webp'),
      capa: F('banner.webp'),
      cor: '#d9466f',
      fundo: 'creme',
      fonte: 'nunito',
      fonteTitulo: 'nunito',
      arredondado: true,
      whatsapp: WHATS,
      instagram: '@docesdaana',
      facebook: 'docesdaana',
      tiktok: '@docesdaana',
      endereco: 'Rua das Jabuticabeiras, 214 · Vila Carrão, São Paulo - SP',
      recado: 'Bateu vontade de doce?',
      estiloCardapio: 'grade',
      mostrarRodape: true,
      catProdutos: ['Docinhos', 'Doces finos', 'Bolos', 'Sobremesas'],
      aceitandoPedidos: true,
      avisoFechado: '',
      taxaEntrega: 8,
      pedidoMinimo: 30,
      antecedencia: 2,
      fazEntrega: true,
    },
    produtos: [
      { id: 'brigadeiro', nome: 'Brigadeiro tradicional', categoria: 'Docinhos', descricao: 'O clássico, bem cremoso, com granulado belga.', foto: F('brigadeiro.jpg'), preco: 1.8, selo: 'mais-pedido', vendePor: 'cento' },
      { id: 'copinho', nome: 'Docinho no copinho', categoria: 'Docinhos', descricao: 'Brigadeiro de colher no copinho, pra comer de colherzinha na festa.', foto: F('copinho.jpg'), preco: 2.2, selo: 'novidade', vendePor: 'cento' },
      { id: 'beijinho', nome: 'Beijinho de coco', categoria: 'Docinhos', descricao: 'Coco fresquinho ralado na hora, com cravinho em cima.', foto: F('beijinho.jpg'), preco: 1.8, selo: '', vendePor: 'cento' },
      { id: 'sonho', nome: 'Sonho de creme', categoria: 'Docinhos', descricao: 'Massa macia, açúcar por fora e recheio generoso de creme de baunilha.', foto: F('sonho.jpg'), preco: 7, selo: '', vendePor: 'unidade' },
      { id: 'gourmet', nome: 'Brigadeiro gourmet', categoria: 'Doces finos', descricao: 'Chocolate 50% cacau, sabores pistache, ninho com Nutella e maracujá.', foto: F('brigadeiro-gourmet.jpg'), preco: 3.5, selo: '', vendePor: 'cento' },
      { id: 'finos', nome: 'Doces finos sortidos', categoria: 'Doces finos', descricao: 'Mini tortinhas, trufas e camafeus com acabamento especial.', foto: F('doces-finos.jpg'), preco: 4.2, selo: '', vendePor: 'cento' },
      { id: 'bombom', nome: 'Bombom de morango no pote', categoria: 'Sobremesas', descricao: 'Creme de leite ninho, morango fresco e ganache. Pote de 350 ml.', foto: F('bombom.jpg'), preco: 22, selo: 'mais-pedido', vendePor: 'unidade' },
      { id: 'bolo-pote', nome: 'Bolo de pote de morango', categoria: 'Sobremesas', descricao: 'Pão de ló, creme de baunilha e morango em camadas. Pote de 250 ml.', foto: F('bolo-pote.jpg'), preco: 14, selo: '', vendePor: 'unidade' },
      { id: 'brownie', nome: 'Brownie recheado', categoria: 'Sobremesas', descricao: 'Casquinha crocante, miolo molhadinho e recheio de doce de leite.', foto: F('brownie.jpg'), preco: 12, selo: '', vendePor: 'unidade' },
      { id: 'bolo-cenoura', nome: 'Bolo de cenoura com chocolate', categoria: 'Bolos', descricao: 'Fofinho, com calda generosa de chocolate. Serve 12 fatias.', foto: F('bolo-cenoura.jpg'), preco: 45, selo: 'promocao', vendePor: 'unidade' },
      { id: 'bolo-chocolate', nome: 'Bolo de chocolate (1,5 kg)', categoria: 'Bolos', descricao: 'Massa molhadinha, recheio de brigadeiro e cobertura cremosa. Serve 20 fatias.', foto: F('bolo-chocolate.jpg'), preco: 89, selo: '', vendePor: 'unidade' },
      { id: 'bolo-trufado', nome: 'Bolo trufado com raspas', categoria: 'Bolos', descricao: 'Chocolate meio amargo, ganache escorrendo e raspas por cima. Serve 20 fatias.', foto: F('bolo-trufado.jpg'), preco: 98, selo: '', vendePor: 'unidade' },
      { id: 'red-velvet', nome: 'Red velvet', categoria: 'Bolos', descricao: 'Massa aveludada com recheio de cream cheese. Serve 20 fatias.', foto: F('red-velvet.jpg'), preco: 115, selo: 'novidade', vendePor: 'unidade' },
      { id: 'naked', nome: 'Naked cake de frutas vermelhas', categoria: 'Bolos', descricao: 'Pão de ló, creme de ninho e frutas vermelhas frescas. Serve 25 fatias.', foto: F('naked.jpg'), preco: 130, selo: '', vendePor: 'unidade' },
      { id: 'bolo-fuba', nome: 'Bolo de fubá', categoria: 'Bolos', descricao: 'Caseirinho, do jeito da vó. Pra acompanhar o café da tarde.', foto: F('bolo-fuba.jpg'), preco: 28, selo: '', vendePor: 'unidade' },
    ],
    blocos: [
      {
        id: 'cab', tipo: 'cabecalho', logo: true, nome: true, sacola: true, botaoWhats: true, estilo: 'claro', fixo: true,
        menu: [
          { id: 'm1', texto: 'Cardápio', alvo: '#b-cardapio' },
          { id: 'm2', texto: 'Sobre', alvo: '#b-sobre' },
          { id: 'm3', texto: 'Contato', alvo: '#b-onde' },
        ],
      },
      {
        id: 'banner', tipo: 'banner', imagem: F('banner.webp'), formato: 'alto',
        titulo: 'Doce feito à mão, do jeitinho da sua festa',
        subtitulo: 'Brigadeiros, doces finos e bolos caseiros na Vila Carrão desde 2016.',
        botao: 'Ver o cardápio', alvo: '#b-cardapio',
      },
      { id: 'apres', tipo: 'apresentacao', logo: true, frase: true },
      { id: 'destaques', tipo: 'destaques', titulo: 'Os queridinhos da clientela', produtos: ['brigadeiro', 'bombom', 'bolo-chocolate', 'gourmet'] },
      { id: 'cardapio', tipo: 'produtos', titulo: 'Cardápio', estilo: 'grade', pedidos: true },
      {
        id: 'sobre', tipo: 'texto', titulo: 'Prazer, eu sou a Ana', centro: false,
        texto: 'Comecei fazendo brigadeiro pro aniversário da minha filha e não parei mais. Hoje são mais de 300 festas por ano, sempre com a mesma receita da minha avó: chocolate de verdade, manteiga boa e nada de pressa.\n\nTudo é feito na minha cozinha, sob encomenda, pra chegar fresquinho no seu dia. Me conta o tema da festa que eu te ajudo a montar a mesa.',
      },
      {
        id: 'fotos', tipo: 'galeria', titulo: 'Direto da cozinha',
        fotos: [F('brigadeiro-gourmet.jpg'), F('red-velvet.jpg'), F('copinho.jpg'), F('naked.jpg'), F('doces-finos.jpg'), F('beijinho.jpg')],
      },
      { id: 'onde', tipo: 'info', titulo: 'Onde e quando', horario: 'Ter a sáb, das 9h às 19h · Dom, das 9h às 13h', endereco: true },
      {
        id: 'como', tipo: 'texto', titulo: 'Como funciona a encomenda', centro: false,
        texto: '1. Escolha os doces aqui no cardápio e toque em "Pedir pelo WhatsApp".\n2. Eu confirmo a data e passo o Pix pra reservar.\n3. Você retira aqui na Vila Carrão ou eu entrego na Zona Leste (R$ 8).\n\nPedido mínimo de R$ 30, com 2 dias de antecedência.',
      },
      { id: 'chamada', tipo: 'chamada', titulo: 'Bateu vontade de doce?', texto: 'Me chama no WhatsApp que eu monto seu pedido rapidinho.', botao: 'Chamar a Ana' },
      {
        id: 'rodape', tipo: 'rodape', logo: true, redes: true, contato: true,
        texto: 'Confeitaria artesanal sob encomenda. Brigadeiros, doces finos e bolos pra festas e presentes.',
        horario: 'Ter a sáb, 9h às 19h · Dom, 9h às 13h',
        copyright: '',
      },
    ],
  },
}
