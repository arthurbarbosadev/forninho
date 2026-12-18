import { Minus, Plus } from 'lucide-react'
import { ICONE_TIPO } from './marca'
import { SELOS, VENDE, precoPacote, precoTexto, type ProdutoPublico } from './online'
import { dinheiro } from './util'
import type { TipoNegocio } from './tipos'

/* A lista de produtos do cardápio (com o "Adicionar" quando a cliente pode pedir). Usada pelo bloco "Cardápio". */

export type Carrinho = { qtd: (id: string) => number; muda: (id: string, delta: number) => void }

/** preço que não quebra no meio: o valor fica inteiro e o "o cento"/"o kg" vem menorzinho do lado
 *  (se não couber, só ele desce pra linha de baixo) */
export function Preco({ p }: { p: Pick<ProdutoPublico, 'preco' | 'vendePor'> }) {
  const sufixo = VENDE[p.vendePor ?? 'unidade'].sufixo.trim()
  return <><span className="whitespace-nowrap">{dinheiro(precoPacote(p))}</span>{sufixo && <> <span className="preco-un">{sufixo}</span></>}</>
}

function Selo({ p }: { p: ProdutoPublico }) {
  if (!p.selo) return null
  const s = SELOS[p.selo]
  return <span className="absolute top-2 left-2 text-[.72rem] font-extrabold px-2 py-0.5 rounded-full shadow" style={{ background: s.bg, color: s.cor }}>{s.t}</span>
}

function Quantidade({ p, carrinho }: { p: ProdutoPublico; carrinho: Carrinho }) {
  if (p.selo === 'esgotado') return <span className="muted text-sm font-bold">Esgotado</span>
  const n = carrinho.qtd(p.id)
  if (!n) return <button className="btn btn-p !min-h-10 !px-4 text-sm w-full" onClick={() => carrinho.muda(p.id, 1)}><Plus size={17} /> Adicionar</button>
  return (
    <div className="flex items-center justify-between gap-1 w-full rounded-[var(--r-sm)] p-1" style={{ background: 'var(--c-suave)' }}>
      <button className="btn btn-p !min-h-9 !px-2.5" onClick={() => carrinho.muda(p.id, -1)} aria-label="Menos"><Minus size={17} /></button>
      <b className="tabular-nums text-lg">{n}</b>
      <button className="btn btn-p !min-h-9 !px-2.5" onClick={() => carrinho.muda(p.id, 1)} aria-label="Mais"><Plus size={17} /></button>
    </div>
  )
}

export function ListaProdutos({ produtos, categorias, estilo, tipo, carrinho, vazio }: { produtos: ProdutoPublico[]; categorias: string[]; estilo: 'lista' | 'grade'; tipo: TipoNegocio; carrinho?: Carrinho; vazio?: React.ReactNode }) {
  const Icone = ICONE_TIPO[tipo] ?? ICONE_TIPO.outro
  const grupos = [...new Set([...categorias, ...produtos.map((p) => p.categoria)])]
    .map((c) => ({ c, itens: produtos.filter((p) => p.categoria === c) }))
    .filter((g) => g.itens.length)
  const esgotado = (p: ProdutoPublico) => p.selo === 'esgotado'

  if (grupos.length === 0) return <div className="text-center py-8 muted"><Icone size={36} className="mx-auto mb-2 tinta-c" />Nenhum produto no cardápio ainda.{vazio}</div>
  return (
    <div className="space-y-6">
      {grupos.map((g) => (
        <section key={g.c}>
          <div className="flex items-center gap-3 mb-3">
            <span className="h-px flex-1" style={{ background: 'var(--line)' }} />
            <h3 className="titulo font-extrabold text-lg tinta-c">{g.c}</h3>
            <span className="h-px flex-1" style={{ background: 'var(--line)' }} />
          </div>
          {estilo === 'grade' ? (
            <div className="blk-grade grid grid-cols-2 gap-3">
              {g.itens.map((p) => (
                <div key={p.id} className="overflow-hidden flex flex-col" style={{ borderRadius: 'var(--r-sm)', background: 'var(--bg)', opacity: esgotado(p) ? 0.6 : 1 }}>
                  <div className={`relative ${p.foto ? 'aspect-square' : 'aspect-[16/9]'} suave grid place-items-center overflow-hidden`}>
                    {p.foto ? <img src={p.foto} alt="" className="size-full object-cover" loading="lazy" /> : <Icone size={36} className="tinta-c opacity-50" />}
                    <Selo p={p} />
                  </div>
                  <div className="p-3 flex flex-col gap-1 flex-1">
                    <div className="font-extrabold leading-tight">{p.nome}</div>
                    {p.descricao && <div className="muted text-[.8rem] line-clamp-2">{p.descricao}</div>}
                    <div className="font-extrabold tinta-c mt-auto pt-1 tabular-nums"><Preco p={p} /></div>
                    {carrinho && <div className="mt-1.5"><Quantidade p={p} carrinho={carrinho} /></div>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <ul className="blk-lista space-y-4">
              {g.itens.map((p) => (
                <li key={p.id} style={{ opacity: esgotado(p) ? 0.6 : 1 }}>
                  <div className="flex gap-3 items-baseline">
                    <div className="flex-1 min-w-0">
                      <div className="font-extrabold">{p.nome} {p.selo && <span className="text-[.7rem] font-extrabold px-2 py-0.5 rounded-full align-middle ml-1" style={{ background: SELOS[p.selo].bg, color: SELOS[p.selo].cor }}>{SELOS[p.selo].t}</span>}</div>
                      {p.descricao && <div className="muted text-sm">{p.descricao}</div>}
                    </div>
                    <span className="flex-1 border-b-2 border-dotted min-w-6 translate-y-[-4px]" style={{ borderColor: 'var(--line)' }} />
                    <div className="font-extrabold tinta-c tabular-nums whitespace-nowrap">{precoTexto(p)}</div>
                  </div>
                  {carrinho && <div className="mt-2 max-w-48 ml-auto"><Quantidade p={p} carrinho={carrinho} /></div>}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  )
}
