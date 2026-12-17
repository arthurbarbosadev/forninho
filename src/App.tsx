import { useEffect, useState } from 'react'
import { BookOpen, ClipboardList, Cloud, CloudOff, Ellipsis, House, LoaderCircle, LogOut, Package, Palette, Pin, PinOff, Wallet, X, type LucideIcon } from 'lucide-react'
import { useEstado, useNuvem } from './store'
import type { Pagina } from './tipos'
import { FONTES, ICONE_TIPO, aplicarTema } from './marca'
import Boasvindas from './paginas/Boasvindas'
import Inicio from './paginas/Inicio'
import Encomendas from './paginas/Encomendas'
import Produtos from './paginas/Produtos'
import Materiais from './paginas/Materiais'
import Gastos from './paginas/Gastos'
import Cardapio from './paginas/Cardapio'
import Personalizar from './paginas/Personalizar'
import { sair } from './licenca'

export { FONTES, ICONE_TIPO }

/** no menu de baixo, nomes longos ficam só com a última palavra */
const APELIDO: Record<string, string> = { encomendas: 'Pedidos', 'meus doces': 'Doces', 'meus salgados': 'Salgados', 'meus bolos': 'Bolos', 'minhas marmitas': 'Marmitas' }
const curto = (s: string) => { const a = APELIDO[s.trim().toLowerCase()]; if (a) return a; if (s.length <= 9) return s; const u = s.trim().split(/\s+/).pop() ?? s; return u[0].toUpperCase() + u.slice(1) }

export type Vai = (p: Pagina) => void

const ORDEM: Pagina[] = ['inicio', 'encomendas', 'gastos', 'produtos', 'materiais', 'cardapio', 'personalizar']
const NO_CELULAR: Pagina[] = ['inicio', 'encomendas', 'gastos', 'produtos']

/** menu do computador separado pelo que a pessoa faz: o dia a dia em cima, o resto embaixo */
const GRUPOS: { nome: string; paginas: Pagina[] }[] = [
  { nome: 'Dia a dia', paginas: ['inicio', 'encomendas', 'gastos'] },
  { nome: 'Cozinha', paginas: ['produtos', 'materiais'] },
  { nome: 'Loja', paginas: ['cardapio'] },
]

function ItemMenu({ icone: I, rotulo, ativo, onClick }: { icone: LucideIcon; rotulo: string; ativo?: boolean; onClick: () => void }) {
  return (
    <button className="nav-item lateral-item" aria-current={ativo ? 'page' : undefined} onClick={onClick} title={rotulo}>
      <span className="lateral-icone"><I size={22} /></span>
      <span className="lateral-txt truncate">{rotulo}</span>
    </button>
  )
}

const NUVEM = {
  salvo: { I: Cloud, t: 'Salvo na sua conta', cor: 'var(--muted)' },
  salvando: { I: LoaderCircle, t: 'Salvando…', cor: 'var(--muted)' },
  offline: { I: CloudOff, t: 'Sem internet: salvo só neste aparelho', cor: '#b7791f' },
  erro: { I: CloudOff, t: 'Não consegui salvar na conta. Tentando de novo…', cor: '#c62f2f' },
} as const

/** mostra se o que ela fez já está salvo na conta */
function StatusNuvem({ compacto }: { compacto?: boolean }) {
  const { status } = useNuvem()
  const { I, t, cor } = NUVEM[status]
  if (compacto) return <span className="grid place-items-center size-10 shrink-0" style={{ color: cor }} title={t} aria-label={t}><I size={20} className={status === 'salvando' ? 'animate-spin' : ''} /></span>
  return (
    <div className="lateral-nuvem" style={{ color: cor }} title={t}>
      <span className="grid place-items-center w-10 shrink-0"><I size={18} className={status === 'salvando' ? 'animate-spin' : ''} /></span>
      <span className="lateral-txt text-xs font-bold truncate">{t}</span>
    </div>
  )
}

/** aviso quando os dados mudam por causa de outro aparelho (ou não dá pra salvar) */
function AvisoNuvem() {
  const { aviso, fechaAviso } = useNuvem()
  useEffect(() => { if (!aviso) return; const t = setTimeout(fechaAviso, 8000); return () => clearTimeout(t) }, [aviso, fechaAviso])
  if (!aviso) return null
  return (
    <div className="fixed z-50 left-1/2 -translate-x-1/2 bottom-24 lg:bottom-6 w-[min(30rem,calc(100%-2rem))] card p-3 pl-4 flex items-center gap-3 shadow-xl" role="status">
      <Cloud size={20} className="tinta-c shrink-0" />
      <p className="text-sm font-bold flex-1">{aviso}</p>
      <button className="btn btn-g !min-h-9 !px-2" onClick={fechaAviso} aria-label="Fechar"><X size={17} /></button>
    </div>
  )
}

function paginaDoEndereco(): Pagina {
  const h = location.hash.replace('#/', '') as Pagina
  return ORDEM.includes(h) ? h : 'inicio'
}

/** aplica a marca da pessoa no app inteiro */
function useTema() {
  const { marca } = useEstado().estado
  useEffect(() => {
    aplicarTema(marca)
    document.title = marca.nome ? `${marca.nome} · Seu Forninho` : 'Seu Forninho'
  }, [marca])
}

export function Logo({ tamanho = 44 }: { tamanho?: number }) {
  const { marca } = useEstado().estado
  const I = ICONE_TIPO[marca.tipo]
  return marca.logo ? (
    <img src={marca.logo} alt="" className="rounded-full object-cover shrink-0 border linha" style={{ width: tamanho, height: tamanho }} />
  ) : (
    <div className="rounded-full grid place-items-center shrink-0" style={{ width: tamanho, height: tamanho, background: 'var(--c)', color: 'var(--c-ink)' }}>
      <I size={tamanho * 0.5} />
    </div>
  )
}

export default function App() {
  const { estado } = useEstado()
  const [pagina, setPagina] = useState<Pagina>(paginaDoEndereco)
  const [mais, setMais] = useState(false)
  const [fixo, setFixo] = useState(() => localStorage.getItem('fornada-menu-fixo') === '1')
  const alternaFixo = () => setFixo((f) => { localStorage.setItem('fornada-menu-fixo', f ? '0' : '1'); return !f })
  useTema()

  useEffect(() => {
    const f = () => { setPagina(paginaDoEndereco()); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])

  const vai: Vai = (p) => {
    setMais(false)
    if (p !== pagina) location.hash = '/' + p
  }

  if (!estado.pronto) return <Boasvindas />

  const { marca } = estado
  const icones: Record<Pagina, LucideIcon> = {
    inicio: House, encomendas: ClipboardList, produtos: ICONE_TIPO[marca.tipo], materiais: Package, gastos: Wallet, cardapio: BookOpen, personalizar: Palette,
  }
  const Tela = { inicio: Inicio, encomendas: Encomendas, produtos: Produtos, materiais: Materiais, gastos: Gastos, cardapio: Cardapio, personalizar: Personalizar }[pagina] as (p: { vai: Vai }) => React.ReactElement
  const maisAtivo = !NO_CELULAR.includes(pagina)

  return (
    <div className="min-h-dvh lg:flex">
      {/* menu lateral (computador): fechado mostra só os ícones, abre ao passar o mouse, o pino deixa aberto */}
      <aside className={`lateral hidden lg:block ${fixo ? 'fixo' : ''}`}>
        <div className="lateral-painel">
          <div className="flex items-center gap-1 mb-5">
            <button className="lateral-marca" onClick={() => vai('personalizar')} title="Personalizar a sua marca">
              <Logo tamanho={44} />
              <span className="lateral-txt min-w-0">
                <span className="block titulo font-extrabold leading-tight truncate">{marca.nome || 'Meu negócio'}</span>
                <span className="block muted text-xs truncate">{marca.descricao}</span>
              </span>
            </button>
            <button className="lateral-pino" onClick={alternaFixo} aria-pressed={fixo} title={fixo ? 'Soltar menu (fecha sozinho)' : 'Deixar menu sempre aberto'}>
              {fixo ? <PinOff size={18} /> : <Pin size={18} />}
            </button>
          </div>

          <nav className="flex flex-col gap-4 flex-1 overflow-y-auto sem-barra">
            {GRUPOS.map((g) => (
              <div key={g.nome} className="flex flex-col gap-1">
                <p className="lateral-grupo">{g.nome}</p>
                {g.paginas.map((p) => <ItemMenu key={p} icone={icones[p]} rotulo={marca.rotulos[p]} ativo={pagina === p} onClick={() => vai(p)} />)}
              </div>
            ))}
          </nav>

          <div className="flex flex-col gap-1 border-t linha pt-3">
            <StatusNuvem />
            <ItemMenu icone={icones.personalizar} rotulo={marca.rotulos.personalizar} ativo={pagina === 'personalizar'} onClick={() => vai('personalizar')} />
            <ItemMenu icone={LogOut} rotulo="Sair da conta" onClick={() => { if (confirm('Sair da conta neste aparelho? Seus dados ficam salvos na sua conta. Pra voltar, é só entrar com e-mail e senha.')) sair() }} />
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        {/* topo no celular */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center gap-3 px-4 py-3 border-b linha" style={{ background: 'color-mix(in oklab, var(--card) 92%, transparent)', backdropFilter: 'blur(10px)' }}>
          <Logo tamanho={40} />
          <div className="titulo font-extrabold text-lg truncate flex-1">{marca.nome || 'Meu negócio'}</div>
          <StatusNuvem compacto />
          <button className="btn btn-s !min-h-10 !px-3" onClick={() => vai('personalizar')} aria-label="Personalizar"><Palette size={20} /></button>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 pt-5 lg:pt-9 pb-nav">
          <Tela vai={vai} />
        </main>
      </div>

      {/* menu de baixo no celular */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t linha grid grid-cols-5" style={{ background: 'var(--card)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {NO_CELULAR.map((p) => {
          const I = icones[p]
          const ativo = pagina === p
          return (
            <button key={p} onClick={() => vai(p)} className="flex flex-col items-center gap-0.5 py-2.5 text-[.7rem] font-bold min-w-0" style={{ color: ativo ? 'var(--c-forte)' : 'var(--muted)' }} aria-current={ativo ? 'page' : undefined}>
              <span className="px-4 py-1 rounded-full" style={{ background: ativo ? 'var(--c-suave)' : undefined }}><I size={22} /></span>
              <span className="truncate max-w-full">{curto(marca.rotulos[p])}</span>
            </button>
          )
        })}
        <button onClick={() => setMais(true)} className="flex flex-col items-center gap-0.5 py-2.5 text-[.72rem] font-bold" style={{ color: maisAtivo ? 'var(--c-forte)' : 'var(--muted)' }}>
          <span className="px-4 py-1 rounded-full" style={{ background: maisAtivo ? 'var(--c-suave)' : undefined }}><Ellipsis size={22} /></span>
          Mais
        </button>
      </nav>

      <AvisoNuvem />

      {mais && (
        <div className="fundo-modal lg:hidden" onMouseDown={(e) => e.target === e.currentTarget && setMais(false)}>
          <div className="modal p-4 pb-8 space-y-2">
            <p className="titulo font-extrabold text-lg px-2 pb-1">Mais opções</p>
            {(['materiais', 'cardapio', 'personalizar'] as Pagina[]).map((p) => {
              const I = icones[p]
              return (
                <button key={p} className="nav-item !text-base !py-4" aria-current={pagina === p ? 'page' : undefined} onClick={() => vai(p)}>
                  <I size={24} /> {marca.rotulos[p]}
                </button>
              )
            })}
            <div className="border-t linha pt-2"><button className="nav-item !text-base !py-4" onClick={() => { if (confirm('Sair da conta neste aparelho? Seus dados ficam salvos na sua conta. Pra voltar, é só entrar com e-mail e senha.')) sair() }}><LogOut size={22} /> Sair da conta</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
