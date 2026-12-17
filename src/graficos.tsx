import { useState } from 'react'
import { Table, ChartColumn } from 'lucide-react'
import { dinheiro } from './util'

const compacto = (v: number) =>
  v >= 1000 ? `R$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : `R$ ${Math.round(v)}`

function passoBonito(max: number) {
  if (max <= 0) return 100
  const bruto = max / 4
  const p = 10 ** Math.floor(Math.log10(bruto))
  const n = bruto / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}

export type Mes = { rotulo: string; entrou: number; gastou: number }

/** Entrou x Gastou por mês: barras agrupadas, uma escala só */
export function BarrasMeses({ dados }: { dados: Mes[] }) {
  const [foco, setFoco] = useState<number | null>(null)
  const [tabela, setTabela] = useState(false)
  const W = 640, H = 260, mE = 64, mD = 8, mT = 14, mB = 34
  const max = Math.max(1, ...dados.flatMap((d) => [d.entrou, d.gastou]))
  const passo = passoBonito(max)
  const topo = Math.ceil(max / passo) * passo
  const y = (v: number) => mT + (H - mT - mB) * (1 - v / topo)
  const faixa = (W - mE - mD) / dados.length
  const larg = Math.min(26, (faixa - 18) / 2)
  const linhas = Array.from({ length: Math.round(topo / passo) + 1 }, (_, i) => i * passo)
  const barra = (x: number, v: number, cor: string) => {
    const h = Math.max(0, y(0) - y(v))
    if (h <= 0) return null
    const r = Math.min(4, h, larg / 2)
    const top = y(v)
    return <path d={`M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + larg - r} Q${x + larg},${top} ${x + larg},${top + r} V${y(0)} Z`} fill={cor} />
  }
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-4 text-sm font-bold">
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm" style={{ background: 'var(--serie-1)' }} /> Entrou</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm" style={{ background: 'var(--serie-2)' }} /> Gastou</span>
        </div>
        <button className="btn btn-g !min-h-9 !px-3 text-sm" onClick={() => setTabela((t) => !t)}>
          {tabela ? <><ChartColumn size={16} /> Ver gráfico</> : <><Table size={16} /> Ver em tabela</>}
        </button>
      </div>
      {tabela ? (
        <table className="w-full text-sm">
          <thead><tr className="muted text-left"><th className="py-2">Mês</th><th className="text-right">Entrou</th><th className="text-right">Gastou</th><th className="text-right">Sobrou</th></tr></thead>
          <tbody>
            {dados.map((d) => (
              <tr key={d.rotulo} className="border-t linha tabular-nums">
                <td className="py-2 font-bold capitalize">{d.rotulo}</td>
                <td className="text-right">{dinheiro(d.entrou)}</td>
                <td className="text-right">{dinheiro(d.gastou)}</td>
                <td className="text-right font-bold">{dinheiro(d.entrou - d.gastou)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Quanto entrou e quanto foi gasto em cada mês">
            {linhas.map((v) => (
              <g key={v}>
                <line x1={mE} x2={W - mD} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeWidth={1} />
                <text x={mE - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--muted)">{compacto(v)}</text>
              </g>
            ))}
            {dados.map((d, i) => {
              const x0 = mE + faixa * i + (faixa - (larg * 2 + 2)) / 2
              return (
                <g key={d.rotulo} opacity={foco === null || foco === i ? 1 : 0.45}>
                  {barra(x0, d.entrou, 'var(--serie-1)')}
                  {barra(x0 + larg + 2, d.gastou, 'var(--serie-2)')}
                  <text x={mE + faixa * i + faixa / 2} y={H - 10} textAnchor="middle" fontSize="13" fontWeight={foco === i ? 800 : 600} fill="var(--muted)" style={{ textTransform: 'capitalize' }}>{d.rotulo}</text>
                  <rect x={mE + faixa * i} y={0} width={faixa} height={H} fill="transparent"
                    onMouseEnter={() => setFoco(i)} onMouseLeave={() => setFoco(null)} onClick={() => setFoco(foco === i ? null : i)} />
                </g>
              )
            })}
          </svg>
          {foco !== null && (
            <div
              className="card absolute pointer-events-none px-3 py-2 text-sm shadow-lg"
              style={{ left: `${((mE + faixa * foco + faixa / 2) / W) * 100}%`, top: 4, transform: `translateX(${foco > dados.length / 2 ? '-105%' : '5%'})` }}
            >
              <div className="font-extrabold capitalize mb-1">{dados[foco].rotulo}</div>
              <div className="flex items-center gap-2 tabular-nums"><span className="size-2.5 rounded-sm" style={{ background: 'var(--serie-1)' }} /> Entrou <b className="ml-auto pl-3">{dinheiro(dados[foco].entrou)}</b></div>
              <div className="flex items-center gap-2 tabular-nums"><span className="size-2.5 rounded-sm" style={{ background: 'var(--serie-2)' }} /> Gastou <b className="ml-auto pl-3">{dinheiro(dados[foco].gastou)}</b></div>
              <div className="border-t linha mt-1 pt-1 flex tabular-nums">Sobrou <b className="ml-auto pl-3">{dinheiro(dados[foco].entrou - dados[foco].gastou)}</b></div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Gastos por tipo: barras deitadas, maior primeiro */
export function BarrasCategorias({ dados }: { dados: { nome: string; valor: number }[] }) {
  const [foco, setFoco] = useState<string | null>(null)
  const lista = [...dados].filter((d) => d.valor > 0).sort((a, b) => b.valor - a.valor)
  const max = Math.max(1, ...lista.map((d) => d.valor))
  const total = lista.reduce((s, d) => s + d.valor, 0)
  if (!lista.length) return <p className="muted">Nenhum gasto anotado neste mês.</p>
  return (
    <ul className="space-y-3">
      {lista.map((d) => (
        <li key={d.nome} onMouseEnter={() => setFoco(d.nome)} onMouseLeave={() => setFoco(null)} title={`${d.nome}: ${dinheiro(d.valor)} (${Math.round((d.valor / total) * 100)}%)`}>
          <div className="flex justify-between text-sm mb-1">
            <span className="font-bold">{d.nome}</span>
            <span className="tabular-nums"><b>{dinheiro(d.valor)}</b> <span className="muted">· {Math.round((d.valor / total) * 100)}%</span></span>
          </div>
          <div className="h-3 rounded-full" style={{ background: 'var(--line)' }}>
            <div className="h-3 rounded-full transition-[filter]" style={{ width: `${Math.max(2, (d.valor / max) * 100)}%`, background: 'var(--serie-2)', filter: foco && foco !== d.nome ? 'saturate(.5) opacity(.6)' : undefined }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
