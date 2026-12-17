import { forwardRef } from 'react'
import { AtSign, MapPin, Minus, Phone, Plus } from 'lucide-react'
import { ICONE_TIPO } from './marca'
import { SELOS, precoTexto, type MarcaPublica, type ProdutoPublico } from './online'

export type Carrinho = { qtd: (id: string) => number; muda: (id: string, delta: number) => void }
export type SecaoCardapio = 'banner' | 'logo' | 'cores' | 'letras' | 'formato' | 'contato' | 'pedidos'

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

export const VisualCardapio = forwardRef<HTMLDivElement, { marca: MarcaPublica; produtos: ProdutoPublico[]; carrinho?: Carrinho; vazio?: React.ReactNode; editar?: (s: SecaoCardapio) => void }>(
  function VisualCardapio({ marca, produtos, carrinho, vazio, editar }, ref) {
    const Icone = ICONE_TIPO[marca.tipo] ?? ICONE_TIPO.outro
    const grupos = [...new Set([...marca.catProdutos, ...produtos.map((p) => p.categoria)])]
      .map((c) => ({ c, itens: produtos.filter((p) => p.categoria === c) }))
      .filter((g) => g.itens.length)
    const esgotado = (p: ProdutoPublico) => p.selo === 'esgotado'
    const ed = (s: SecaoCardapio, extra = '') => (editar ? { className: `editavel ${extra}`, title: 'Toque pra editar', onClick: (e: React.MouseEvent) => { e.stopPropagation(); editar(s) } } : { className: extra })

    return (
      <div ref={ref} className="overflow-hidden" style={{ background: 'var(--card)', borderRadius: 'var(--r)', border: '1px solid var(--line)' }}>
        <div {...ed('banner', 'relative')}>
          {marca.capa ? (
            <img src={marca.capa} alt="" className="w-full aspect-[5/2] object-cover" />
          ) : (
            <div className="w-full h-32" style={{ background: 'linear-gradient(135deg, var(--c), color-mix(in oklab, var(--c) 60%, #000))' }} />
          )}
          <div {...ed('logo', 'absolute left-1/2 -bottom-11 -translate-x-1/2 rounded-full p-1.5')} style={{ background: 'var(--card)' }}>
            {marca.logo ? (
              <img src={marca.logo} alt="" className="rounded-full object-cover size-[88px] border linha" />
            ) : (
              <div className="rounded-full grid place-items-center size-[88px]" style={{ background: 'var(--c)', color: 'var(--c-ink)' }}><Icone size={44} /></div>
            )}
          </div>
        </div>
        <div {...ed('logo', 'pt-14 px-6 pb-4 text-center')}>
          <h1 className="titulo text-[1.9rem] font-extrabold leading-tight tinta-c">{marca.nome}</h1>
          {marca.descricao && <p className="muted mt-1.5">{marca.descricao}</p>}
        </div>

        <div className="px-5 pb-5 space-y-6">
          {grupos.length === 0 && <div className="text-center py-8 muted"><Icone size={36} className="mx-auto mb-2 tinta-c" />Nenhum produto no cardápio ainda.{vazio}</div>}
          {grupos.map((g) => (
            <section key={g.c}>
              <div className="flex items-center gap-3 mb-3">
                <span className="h-px flex-1" style={{ background: 'var(--line)' }} />
                <h2 className="titulo font-extrabold text-lg tinta-c">{g.c}</h2>
                <span className="h-px flex-1" style={{ background: 'var(--line)' }} />
              </div>
              {marca.estiloCardapio === 'grade' ? (
                <div className="grid grid-cols-2 gap-3">
                  {g.itens.map((p) => (
                    <div key={p.id} className="overflow-hidden flex flex-col" style={{ borderRadius: 'var(--r-sm)', background: 'var(--bg)', opacity: esgotado(p) ? 0.6 : 1 }}>
                      <div className={`relative ${p.foto ? 'aspect-square' : 'aspect-[16/9]'} suave grid place-items-center overflow-hidden`}>
                        {p.foto ? <img src={p.foto} alt="" className="size-full object-cover" loading="lazy" /> : <Icone size={36} className="tinta-c opacity-50" />}
                        <Selo p={p} />
                      </div>
                      <div className="p-3 flex flex-col gap-1 flex-1">
                        <div className="font-extrabold leading-tight">{p.nome}</div>
                        {p.descricao && <div className="muted text-[.8rem] line-clamp-2">{p.descricao}</div>}
                        <div className="font-extrabold tinta-c mt-auto pt-1 tabular-nums">{precoTexto(p)}</div>
                        {carrinho && <div className="mt-1.5"><Quantidade p={p} carrinho={carrinho} /></div>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <ul className="space-y-4">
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

        <div {...ed('contato', 'px-6 py-5 text-center space-y-1.5')} style={{ background: 'var(--c)', color: 'var(--c-ink)' }}>
          {marca.recado && <p className="titulo font-extrabold text-lg">{marca.recado}</p>}
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm font-bold opacity-95">
            {marca.whatsapp && <span className="flex items-center gap-1"><Phone size={15} /> {marca.whatsapp}</span>}
            {marca.instagram && <span className="flex items-center gap-1"><AtSign size={15} /> {marca.instagram.replace('@', '')}</span>}
            {marca.endereco && <span className="flex items-center gap-1"><MapPin size={15} /> {marca.endereco}</span>}
          </div>
        </div>
        <a href="/?utm_source=cardapio&utm_medium=rodape" target="_blank" rel="noopener" className="flex items-center justify-center gap-1.5 text-[.78rem] py-2.5 muted no-underline" style={{ background: "var(--card)", borderTop: "1px solid var(--line)" }}>Cardápio feito com <b className="tinta-c">seuforninho.com.br</b> · crie o seu</a>
      </div>
    )
  },
)
