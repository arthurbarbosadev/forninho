import { useRef, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, Upload } from 'lucide-react'
import { useEstado, normaliza } from '../store'
import { CORES, TIPOS, exemplos, marcaInicial, temaDe } from '../presets'
import type { TipoNegocio } from '../tipos'
import { Foto, Texto } from '../ui'
import { ICONE_TIPO } from '../App'
import { tintaSobre } from '../util'

export default function Boasvindas() {
  const { estado, muda, substitui } = useEstado()
  const arquivo = useRef<HTMLInputElement>(null)
  const restaurar = async (f: File) => {
    try {
      const dados = JSON.parse(await f.text())
      if (!dados || !dados.marca) throw new Error()
      substitui(normaliza({ ...dados, pronto: true }))
    } catch {
      alert('Esse arquivo não é uma cópia do Seu Forninho. Procure o arquivo que começa com fornada-backup.')
    }
  }
  const [passo, setPasso] = useState(0)
  const [comExemplos, setComExemplos] = useState(true)
  const m = estado.marca
  const setMarca = (p: Partial<typeof m>) => muda((e) => ({ ...e, marca: { ...e.marca, ...p } }))

  const escolheTipo = (t: TipoNegocio) => {
    const base = marcaInicial(t)
    muda((e) => ({ ...e, marca: { ...base, nome: e.marca.nome, logo: e.marca.logo } }))
  }

  const terminar = () =>
    muda((e) => ({ ...e, ...(comExemplos ? exemplos(e.marca.tipo, e.marca.catProdutos) : {}), pronto: true, marca: { ...e.marca, nome: e.marca.nome.trim() || TIPOS[e.marca.tipo].nome }, sites: e.sites.map((x) => (x.pub ? x : { ...x, tema: temaDe(e.marca), logo: e.marca.logo })) }))

  return (
    <div className="min-h-dvh flex flex-col items-center px-4 py-8 sm:py-14" style={{ background: 'radial-gradient(1200px 500px at 50% -10%, var(--c-suave), transparent), var(--bg)' }}>
      <div className="w-full max-w-2xl">
        <div className="flex items-center justify-between mb-6">
          <div className="titulo font-extrabold text-xl tinta-c">Seu Forninho</div>
          <div className="flex gap-1.5" aria-label={`Passo ${passo + 1} de 3`}>
            {[0, 1, 2].map((i) => <span key={i} className="h-2 rounded-full transition-all" style={{ width: i === passo ? 28 : 10, background: i <= passo ? 'var(--c)' : 'var(--line)' }} />)}
          </div>
        </div>

        <div className="card p-6 sm:p-8 shadow-sm">
          {passo === 0 && (
            <>
              <h1 className="titulo text-[1.8rem] font-extrabold leading-tight">Olá! Vamos montar o seu cantinho.</h1>
              <p className="muted mt-2 mb-6">Primeiro, o que você faz? Você pode mudar isso depois.</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {(Object.keys(TIPOS) as TipoNegocio[]).map((t) => {
                  const I = ICONE_TIPO[t]
                  const sel = m.tipo === t
                  return (
                    <button key={t} onClick={() => escolheTipo(t)} className="card p-4 flex flex-col items-center gap-2 font-extrabold transition-colors"
                      style={{ borderColor: sel ? 'var(--c)' : undefined, borderWidth: 2, background: sel ? 'var(--c-suave)' : undefined }} aria-pressed={sel}>
                      <span className="rounded-full p-3" style={{ background: TIPOS[t].cor, color: tintaSobre(TIPOS[t].cor) }}><I size={26} /></span>
                      {TIPOS[t].nome}
                    </button>
                  )
                })}
              </div>
              <div className="card suave p-4 mt-6 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                <span><b>Já usa o Seu Forninho em outro aparelho?</b><br /><span className="muted text-sm">Traga a sua cópia de segurança e continue de onde parou.</span></span>
                <button className="btn btn-s shrink-0" onClick={() => arquivo.current?.click()}><Upload size={18} /> Trazer minha cópia</button>
                <input ref={arquivo} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) restaurar(f) }} />
              </div>
            </>
          )}

          {passo === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="titulo text-[1.8rem] font-extrabold leading-tight">Qual é o nome do seu negócio?</h1>
                <p className="muted mt-2">É o nome que vai aparecer no app e no seu cardápio.</p>
              </div>
              <Texto rotulo="Nome" valor={m.nome} muda={(v) => setMarca({ nome: v })} placeholder="Ex.: Doces da Cida" autoFocus />
              <Foto rotulo="Sua logo (se tiver)" valor={m.logo} muda={(v) => setMarca({ logo: v })} redondo max={640} dica="Pode ser uma foto também. Se não tiver, a gente usa um desenho bonitinho." />
            </div>
          )}

          {passo === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="titulo text-[1.8rem] font-extrabold leading-tight">Escolha a sua cor</h1>
                <p className="muted mt-2">O app inteiro fica com a cara da sua marca.</p>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                {CORES.map((c) => (
                  <button key={c.hex} onClick={() => setMarca({ cor: c.hex })} className="flex flex-col items-center gap-1 text-xs font-bold" aria-pressed={m.cor === c.hex}>
                    <span className="size-12 rounded-full grid place-items-center" style={{ background: c.hex, color: tintaSobre(c.hex), outline: m.cor === c.hex ? '3px solid var(--ink)' : 'none', outlineOffset: 2 }}>
                      {m.cor === c.hex && <Check size={22} />}
                    </span>
                    {c.nome}
                  </button>
                ))}
              </div>
              <label className="card suave p-4 flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="size-6 mt-0.5 accent-[var(--c)]" checked={comExemplos} onChange={(e) => setComExemplos(e.target.checked)} />
                <span><b>Começar com exemplos</b><br /><span className="muted text-sm">Colocamos alguns produtos e encomendas de exemplo pra você ver como funciona. Dá pra apagar quando quiser.</span></span>
              </label>
            </div>
          )}

          <div className="flex justify-between gap-3 mt-8">
            {passo > 0 ? <button className="btn btn-g !px-3 shrink-0" onClick={() => setPasso(passo - 1)}><ChevronLeft size={20} /> Voltar</button> : <span />}
            {passo < 2 ? (
              <button className="btn btn-p" onClick={() => setPasso(passo + 1)}>Continuar <ArrowRight size={20} /></button>
            ) : (
              <button className="btn btn-p" onClick={terminar}>Abrir meu app <ArrowRight size={20} /></button>
            )}
          </div>
        </div>
        <p className="muted text-center text-sm mt-5">Seus dados ficam salvos na sua conta. Ninguém mais vê.</p>
      </div>
    </div>
  )
}
