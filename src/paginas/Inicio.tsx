import { useMemo } from 'react'
import { AvisosProtecao } from '../protecao'
import { CalendarCheck, CircleAlert, ClipboardList, HandCoins, Plus, TrendingDown, TrendingUp, Wallet, PiggyBank, ChevronRight, type LucideIcon } from 'lucide-react'
import { useEstado } from '../store'
import { BarrasCategorias, BarrasMeses, type Mes } from '../graficos'
import { chaveMes, custoUnidade, dataBonita, dinheiro, falta, hojeISO, MESES_LONGOS, nomeMes, somaDias, totalEncomenda } from '../util'
import type { Vai } from '../App'
import { StatusBotao } from './Encomendas'

export default function Inicio({ vai }: { vai: Vai }) {
  const { estado } = useEstado()
  const { encomendas, gastos, produtos, materiais, marca } = estado
  const hoje = hojeISO()
  const mesAtual = chaveMes(hoje)

  const r = useMemo(() => {
    const entrouNoMes = (k: string) => encomendas.filter((e) => e.status === 'entregue' && chaveMes(e.data) === k).reduce((s, e) => s + totalEncomenda(e), 0)
    const gastouNoMes = (k: string) => gastos.filter((g) => chaveMes(g.data) === k).reduce((s, g) => s + g.valor, 0)
    const meses: Mes[] = []
    const d = new Date(hoje + 'T12:00:00')
    for (let i = 5; i >= 0; i--) {
      const x = new Date(d.getFullYear(), d.getMonth() - i, 1)
      const k = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`
      meses.push({ rotulo: nomeMes(x.getMonth()), entrou: entrouNoMes(k), gastou: gastouNoMes(k) })
    }
    const cats = new Map<string, number>()
    gastos.filter((g) => chaveMes(g.data) === mesAtual).forEach((g) => cats.set(g.categoria, (cats.get(g.categoria) ?? 0) + g.valor))
    const abertas = encomendas.filter((e) => e.status !== 'entregue')
    return {
      entrou: entrouNoMes(mesAtual),
      gastou: gastouNoMes(mesAtual),
      meses,
      cats: [...cats].map(([nome, valor]) => ({ nome, valor })),
      hojeLista: abertas.filter((e) => e.data === hoje),
      proximas: abertas.filter((e) => e.data >= hoje && e.data <= somaDias(hoje, 7)).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora)),
      atrasadas: abertas.filter((e) => e.data < hoje),
      aReceber: encomendas.reduce((s, e) => s + falta(e), 0),
      prejuizo: produtos.filter((p) => p.preco > 0 && p.itens.length > 0 && p.preco < custoUnidade(p, materiais)),
    }
  }, [encomendas, gastos, produtos, materiais, hoje, mesAtual])

  const sobrou = r.entrou - r.gastou
  const nomeMesAtual = MESES_LONGOS[new Date(hoje + 'T12:00:00').getMonth()]
  const h = new Date().getHours()
  const saudacao = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
  const hojeExtenso = new Date(hoje + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

  const novaEncomenda = () => { sessionStorage.setItem('fornada-nova', 'encomenda'); vai('encomendas') }
  const novoGasto = () => { sessionStorage.setItem('fornada-nova', 'gasto'); vai('gastos') }
  const amanha = somaDias(hoje, 1)
  const nomeDia = (d: string) => (d === hoje ? 'Hoje' : d === amanha ? 'Amanhã' : dataBonita(d))
  const dias = [...new Set(r.proximas.map((e) => e.data))]
  const resumoHoje = r.hojeLista.length
    ? `Você tem ${r.hojeLista.length} ${r.hojeLista.length === 1 ? 'entrega' : 'entregas'} hoje.`
    : r.proximas.length ? `Nada pra hoje. ${r.proximas.length} ${r.proximas.length === 1 ? 'entrega' : 'entregas'} na semana.` : 'Agenda livre essa semana.'

  return (
    <div className="space-y-5">
      {/* boas-vindas */}
      <section className="inicio-topo card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-bold capitalize opacity-80">{hojeExtenso}</p>
          <h1 className="titulo text-[1.8rem] font-extrabold leading-tight">{saudacao}! 👋</h1>
          <p className="mt-1 font-semibold opacity-90">{resumoHoje}</p>
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
          <button className="btn btn-p" onClick={novaEncomenda}><Plus size={20} /> Nova encomenda</button>
          <button className="btn inicio-btn-claro" onClick={novoGasto}><Plus size={20} /> Anotar gasto</button>
        </div>
      </section>

      {(r.atrasadas.length > 0 || r.prejuizo.length > 0) && (
        <div className="space-y-2">
          {r.atrasadas.length > 0 && (
            <button onClick={() => vai('encomendas')} className="card w-full p-4 flex items-center gap-3 text-left status-fazer">
              <CircleAlert size={22} className="shrink-0" />
              <span className="flex-1"><b>{r.atrasadas.length} {r.atrasadas.length === 1 ? 'encomenda passou' : 'encomendas passaram'} da data</b> e não {r.atrasadas.length === 1 ? 'foi marcada' : 'foram marcadas'} como entregue.</span>
              <ChevronRight size={20} />
            </button>
          )}
          {r.prejuizo.length > 0 && (
            <button onClick={() => vai('produtos')} className="card w-full p-4 flex items-center gap-3 text-left" style={{ background: 'color-mix(in oklab, #d23a3a 12%, var(--card))' }}>
              <CircleAlert size={22} className="shrink-0" style={{ color: '#c62f2f' }} />
              <span className="flex-1"><b>Atenção:</b> {r.prejuizo.map((p) => p.nome).slice(0, 2).join(', ')}{r.prejuizo.length > 2 ? ` e mais ${r.prejuizo.length - 2}` : ''} {r.prejuizo.length === 1 ? 'está' : 'estão'} sendo {r.prejuizo.length === 1 ? 'vendido' : 'vendidos'} por menos do que custa.</span>
              <ChevronRight size={20} />
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">
        {/* agenda da semana */}
        <section className="card p-5 lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="titulo text-lg font-extrabold flex items-center gap-2"><CalendarCheck size={20} className="tinta-c" /> Agenda da semana</h2>
            <button className="btn btn-g !min-h-9 !px-3 text-sm" onClick={() => vai('encomendas')}>Ver todas</button>
          </div>
          {r.proximas.length === 0 ? (
            <div className="text-center py-10 rounded-[var(--r-sm)] border-2 border-dashed linha">
              <div className="w-14 h-14 rounded-full grid place-items-center mx-auto suave"><ClipboardList size={26} className="tinta-c" /></div>
              <p className="font-extrabold mt-3">Nenhuma entrega nos próximos 7 dias</p>
              <p className="muted text-sm mt-1">Quando anotar uma encomenda, ela aparece aqui.</p>
              <button className="btn btn-s mt-4" onClick={novaEncomenda}><Plus size={18} /> Anotar encomenda</button>
            </div>
          ) : (
            <div className="space-y-4">
              {dias.map((d) => (
                <div key={d}>
                  <p className={`text-xs font-extrabold uppercase tracking-wider mb-2 ${d === hoje ? 'tinta-c' : 'muted'}`}>{nomeDia(d)}</p>
                  <ul className="space-y-2">
                    {r.proximas.filter((e) => e.data === d).map((e) => (
                      <li key={e.id} className={`inicio-entrega ${d === hoje ? 'hoje' : ''}`}>
                        <div className="inicio-hora">{e.hora || '--:--'}</div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold truncate">{e.cliente || 'Sem nome'}</div>
                          <div className="muted text-sm truncate">{e.itens.map((i) => `${i.qtd} ${i.nome}`).join(', ') || 'Sem itens'}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-extrabold tabular-nums">{dinheiro(totalEncomenda(e))}</div>
                          <StatusBotao e={e} pequeno />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* resumo do mês */}
        <div className="lg:col-span-2 space-y-5">
          <section className="card p-5">
            <h2 className="titulo text-lg font-extrabold flex items-center gap-2 capitalize"><PiggyBank size={20} className="tinta-c" /> Seu {nomeMesAtual}</h2>
            <div className="inicio-sobrou mt-4">
              <p className="text-sm font-bold opacity-80">{sobrou >= 0 ? 'Sobrou até agora' : 'Gastou mais do que entrou'}</p>
              <p className="text-[2rem] font-extrabold tabular-nums leading-tight" style={{ color: sobrou < 0 ? '#c62f2f' : undefined }}>{dinheiro(sobrou)}</p>
            </div>
            <dl className="mt-3 divide-y" style={{ borderColor: 'var(--line)' }}>
              <Linha icone={TrendingUp} rotulo="Entrou" sub="encomendas entregues" valor={dinheiro(r.entrou)} />
              <Linha icone={TrendingDown} rotulo="Gastou" sub="gastos anotados" valor={dinheiro(r.gastou)} />
              <Linha icone={HandCoins} rotulo="Falta receber" sub="das encomendas" valor={dinheiro(r.aReceber)} />
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="titulo text-lg font-extrabold flex items-center gap-2 mb-4"><Wallet size={20} className="tinta-c" /> Com o que gastou</h2>
            <BarrasCategorias dados={r.cats} />
          </section>
        </div>
      </div>

      <section className="card p-5">
        <h2 className="titulo text-lg font-extrabold mb-1">Entrou e gastou nos últimos 6 meses</h2>
        <p className="muted text-sm mb-3">Toque numa coluna pra ver os valores.</p>
        <BarrasMeses dados={r.meses} />
      </section>

      <AvisosProtecao />

      {!marca.whatsapp && (
        <button onClick={() => vai('personalizar')} className="card suave w-full p-4 text-left flex items-center gap-3">
          <span className="flex-1"><b>Dica:</b> coloque seu WhatsApp em {marca.rotulos.personalizar} pra ele aparecer no seu cardápio.</span>
          <ChevronRight size={20} />
        </button>
      )}
    </div>
  )
}

function Linha({ icone: I, rotulo, sub, valor }: { icone: LucideIcon; rotulo: string; sub: string; valor: string }) {
  return (
    <div className="flex items-center gap-3 py-3 border-t linha first:border-t-0">
      <span className="w-9 h-9 rounded-full grid place-items-center suave shrink-0"><I size={18} className="tinta-c" /></span>
      <div className="flex-1 min-w-0">
        <dt className="font-bold leading-tight">{rotulo}</dt>
        <p className="muted text-xs">{sub}</p>
      </div>
      <dd className="font-extrabold tabular-nums">{valor}</dd>
    </div>
  )
}
