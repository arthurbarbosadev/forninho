import { useMemo } from 'react'
import { AvisosProtecao } from '../protecao'
import { CalendarCheck, CircleAlert, ClipboardList, HandCoins, Plus, TrendingDown, TrendingUp, Wallet, PiggyBank, ChevronRight } from 'lucide-react'
import { useEstado } from '../store'
import { BarrasCategorias, BarrasMeses, type Mes } from '../graficos'
import { Info } from '../ui'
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

  return (
    <div className="space-y-6">
      <AvisosProtecao />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="titulo text-[1.75rem] font-extrabold leading-tight">{saudacao}! 👋</h1>
          <p className="muted mt-1">{r.hojeLista.length ? `Você tem ${r.hojeLista.length} ${r.hojeLista.length === 1 ? 'entrega' : 'entregas'} hoje.` : 'Nenhuma entrega pra hoje.'}</p>
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
          <button className="btn btn-p" onClick={() => { sessionStorage.setItem('fornada-nova', 'encomenda'); vai('encomendas') }}><Plus size={20} /> Nova encomenda</button>
          <button className="btn btn-s" onClick={() => { sessionStorage.setItem('fornada-nova', 'gasto'); vai('gastos') }}><Plus size={20} /> Anotar gasto</button>
        </div>
      </div>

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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Info icone={TrendingUp} rotulo={`Entrou em ${nomeMesAtual}`} valor={dinheiro(r.entrou)} sub="encomendas entregues" />
        <Info icone={TrendingDown} rotulo={`Gastou em ${nomeMesAtual}`} valor={dinheiro(r.gastou)} sub="gastos anotados" />
        <Info icone={PiggyBank} rotulo="Sobrou no mês" valor={dinheiro(sobrou)} sub={sobrou >= 0 ? 'seu lucro até agora' : 'gastou mais do que entrou'} destaque />
        <Info icone={HandCoins} rotulo="Falta receber" valor={dinheiro(r.aReceber)} sub="das encomendas" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <section className="card p-5 lg:col-span-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="titulo text-lg font-extrabold flex items-center gap-2"><CalendarCheck size={20} className="tinta-c" /> Próximas entregas</h2>
            <button className="btn btn-g !min-h-9 !px-3 text-sm" onClick={() => vai('encomendas')}>Ver todas</button>
          </div>
          {r.proximas.length === 0 ? (
            <div className="text-center py-6">
              <ClipboardList size={30} className="mx-auto tinta-c" />
              <p className="muted mt-2">Nenhuma entrega nos próximos 7 dias.</p>
            </div>
          ) : (
            <ul className="divide-y" style={{ borderColor: 'var(--line)' }}>
              {r.proximas.slice(0, 6).map((e) => (
                <li key={e.id} className="py-3 flex items-center gap-3 border-t linha first:border-t-0">
                  <div className="w-24 shrink-0">
                    <div className="font-extrabold">{dataBonita(e.data)}</div>
                    <div className="muted text-sm">{e.hora}</div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold truncate">{e.cliente || 'Sem nome'}</div>
                    <div className="muted text-sm truncate">{e.itens.map((i) => `${i.qtd} ${i.nome}`).join(', ')}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-extrabold tabular-nums">{dinheiro(totalEncomenda(e))}</div>
                    <StatusBotao e={e} pequeno />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5 lg:col-span-2">
          <h2 className="titulo text-lg font-extrabold flex items-center gap-2 mb-4"><Wallet size={20} className="tinta-c" /> Com o que gastou em {nomeMesAtual}</h2>
          <BarrasCategorias dados={r.cats} />
        </section>
      </div>

      <section className="card p-5">
        <h2 className="titulo text-lg font-extrabold mb-1">Entrou e gastou nos últimos 6 meses</h2>
        <p className="muted text-sm mb-3">Toque numa coluna pra ver os valores.</p>
        <BarrasMeses dados={r.meses} />
      </section>

      {!marca.whatsapp && (
        <button onClick={() => vai('personalizar')} className="card suave w-full p-4 text-left flex items-center gap-3">
          <span className="flex-1"><b>Dica:</b> coloque seu WhatsApp em {marca.rotulos.personalizar} pra ele aparecer no seu cardápio.</span>
          <ChevronRight size={20} />
        </button>
      )}
    </div>
  )
}
