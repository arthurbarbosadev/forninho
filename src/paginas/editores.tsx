import { Check, LayoutGrid, List } from 'lucide-react'
import { useEstado } from '../store'
import { CORES, TIPOS } from '../presets'
import type { Fonte, Fundo, Marca, TemaSite, TipoNegocio } from '../tipos'
import { AreaTexto, Foto, Numero, Texto } from '../ui'
import { FONTES, ICONE_TIPO } from '../marca'
import { tintaSobre } from '../util'

/** os pedaços de personalização, usados no Personalizar e no editor do Cardápio */
export function useMarca() {
  const { estado, muda } = useEstado()
  const set = (p: Partial<Marca>) => muda((e) => ({ ...e, marca: { ...e.marca, ...p } }))
  return { m: estado.marca, set }
}

/** o que os editores de estilo mudam: o painel (padrão) ou o estilo de um site */
export type AlvoEstilo = { v: TemaSite; set: (p: Partial<TemaSite>) => void }
function useEstilo(alvo?: AlvoEstilo) {
  const { m, set } = useMarca()
  return alvo ? { t: alvo.v, setT: alvo.set, nome: m.nome } : { t: m as TemaSite, setT: set as (p: Partial<TemaSite>) => void, nome: m.nome }
}

export function EdCapa() {
  const { m, set } = useMarca()
  return <Foto rotulo="Banner (foto de capa)" valor={m.capa} muda={(v) => set({ capa: v })} max={2000} proporcao={2.5} dica="Uma foto bonita dos seus produtos. Depois de escolher, arraste pra arrumar." />
}

export function EdLogo() {
  const { m, set } = useMarca()
  return <Foto rotulo="Logo do painel" valor={m.logo} muda={(v) => set({ logo: v })} redondo max={640} dica="Aparece aqui no painel. Cada site tem o seu logo, no Estilo do site." />
}

export function EdTextos({ comTipo }: { comTipo?: boolean }) {
  const { m, set } = useMarca()
  return (
    <>
      <Texto rotulo="Nome do negócio" valor={m.nome} muda={(v) => set({ nome: v })} />
      <AreaTexto rotulo="Frase de apresentação" valor={m.descricao} muda={(v) => set({ descricao: v })} />
      {comTipo && (
        <div>
          <label className="rot">O que você faz</label>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TIPOS) as TipoNegocio[]).map((t) => {
              const I = ICONE_TIPO[t]
              return <button key={t} className="chip !py-2 !px-4 !text-base" aria-pressed={m.tipo === t} onClick={() => set({ tipo: t })}><I size={17} /> {TIPOS[t].nome}</button>
            })}
          </div>
          <p className="dica">Muda o desenho que aparece quando não tem foto.</p>
        </div>
      )}
    </>
  )
}

const FUNDOS: { v: Fundo; t: string; bg: string; card: string; ink: string }[] = [
  { v: 'creme', t: 'Creme', bg: '#f8f3ec', card: '#fffdf9', ink: '#2a211b' },
  { v: 'claro', t: 'Branco', bg: '#f4f4f6', card: '#ffffff', ink: '#1d1d22' },
  { v: 'escuro', t: 'Escuro', bg: '#17161a', card: '#222127', ink: '#f3f1ee' },
]

export function EdCores({ alvo }: { alvo?: AlvoEstilo }) {
  const { t: m, setT: set } = useEstilo(alvo)
  return (
    <>
      <div>
        <label className="rot">Cor principal</label>
        <div className="flex flex-wrap gap-3 items-center">
          {CORES.map((c) => (
            <button key={c.hex} title={c.nome} onClick={() => set({ cor: c.hex })} className="size-11 rounded-full grid place-items-center" style={{ background: c.hex, color: tintaSobre(c.hex), outline: m.cor.toLowerCase() === c.hex ? '3px solid var(--ink)' : 'none', outlineOffset: 2 }} aria-label={c.nome} aria-pressed={m.cor.toLowerCase() === c.hex}>
              {m.cor.toLowerCase() === c.hex && <Check size={20} />}
            </button>
          ))}
          <label className="btn btn-g cursor-pointer">
            <span className="size-6 rounded-full border linha" style={{ background: m.cor }} /> Outra cor
            <input type="color" className="sr-only" value={m.cor} onChange={(e) => set({ cor: e.target.value })} />
          </label>
        </div>
      </div>
      <div>
        <label className="rot">Fundo</label>
        <div className="grid grid-cols-3 gap-3">
          {FUNDOS.map((f) => (
            <button key={f.v} onClick={() => set({ fundo: f.v })} className="rounded-xl p-3 border-2 text-left" style={{ background: f.bg, color: f.ink, borderColor: m.fundo === f.v ? 'var(--c)' : 'transparent', outline: '1px solid var(--line)' }} aria-pressed={m.fundo === f.v}>
              <div className="rounded-lg p-2 mb-2" style={{ background: f.card }}>
                <div className="h-2 w-10 rounded-full mb-1.5" style={{ background: m.cor }} />
                <div className="h-1.5 w-14 rounded-full opacity-30" style={{ background: f.ink }} />
              </div>
              <span className="font-bold text-sm">{f.t}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

const FONTES_OP: { v: Fonte; t: string }[] = [{ v: 'nunito', t: 'Redondinha' }, { v: 'poppins', t: 'Moderna' }, { v: 'inter', t: 'Simples' }, { v: 'playfair', t: 'Elegante' }]

export function EdLetras({ alvo }: { alvo?: AlvoEstilo }) {
  const { t: m, setT: set, nome } = useEstilo(alvo)
  return (
    <div className="grid sm:grid-cols-2 gap-5">
      <div>
        <label className="rot">Letra dos títulos</label>
        <div className="grid grid-cols-2 gap-2">
          {[...FONTES_OP, { v: 'pacifico' as const, t: 'Escrita à mão' }].map((f) => (
            <button key={f.v} onClick={() => set({ fonteTitulo: f.v })} className="card p-3 text-left" style={{ fontFamily: FONTES[f.v], borderColor: m.fonteTitulo === f.v ? 'var(--c)' : undefined, borderWidth: 2 }} aria-pressed={m.fonteTitulo === f.v}>
              <span className="text-lg font-bold">{(nome || 'Forninho').slice(0, 10)}</span><span className="block text-sm muted" style={{ fontFamily: 'var(--fonte)' }}>{f.t}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="rot">Letra do texto</label>
        <div className="grid grid-cols-2 gap-2">
          {FONTES_OP.map((f) => (
            <button key={f.v} onClick={() => set({ fonte: f.v })} className="card p-3 text-left" style={{ fontFamily: FONTES[f.v], borderColor: m.fonte === f.v ? 'var(--c)' : undefined, borderWidth: 2 }} aria-pressed={m.fonte === f.v}>
              <span className="text-lg font-bold">Aa Bb</span><span className="block text-sm muted">{f.t}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export function EdFormato({ comEstilo, alvo }: { comEstilo?: boolean; alvo?: AlvoEstilo }) {
  const { m: marca, set: setMarca } = useMarca()
  const { t: m, setT: set } = useEstilo(alvo)
  return (
    <>
      {comEstilo && (
        <div>
          <label className="rot">Como os produtos aparecem</label>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setMarca({ estiloCardapio: 'grade' })} className="card p-4 flex items-center gap-3 font-bold" style={{ borderColor: marca.estiloCardapio === 'grade' ? 'var(--c)' : undefined, borderWidth: 2 }} aria-pressed={marca.estiloCardapio === 'grade'}><LayoutGrid size={26} className="tinta-c" /> Com fotos grandes</button>
            <button onClick={() => setMarca({ estiloCardapio: 'lista' })} className="card p-4 flex items-center gap-3 font-bold" style={{ borderColor: marca.estiloCardapio === 'lista' ? 'var(--c)' : undefined, borderWidth: 2 }} aria-pressed={marca.estiloCardapio === 'lista'}><List size={26} className="tinta-c" /> Em lista</button>
          </div>
        </div>
      )}
      <div>
        <label className="rot">Cantos</label>
        <div className="grid grid-cols-2 gap-3">
          {[{ v: true, t: 'Arredondados' }, { v: false, t: 'Retos' }].map((o) => (
            <button key={String(o.v)} onClick={() => set({ arredondado: o.v })} className="card p-4 flex items-center gap-3 font-bold" style={{ borderColor: m.arredondado === o.v ? 'var(--c)' : undefined, borderWidth: 2 }} aria-pressed={m.arredondado === o.v}>
              <span className="size-9 border-[3px]" style={{ borderColor: 'var(--c)', borderRadius: o.v ? 12 : 2 }} /> {o.t}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

export function EdContato() {
  const { m, set } = useMarca()
  return (
    <>
      <div className="grid sm:grid-cols-2 gap-4">
        <Texto rotulo="WhatsApp (recebe os pedidos)" valor={m.whatsapp} muda={(v) => set({ whatsapp: v })} placeholder="(11) 90000-0000" inputMode="tel" />
        <Texto rotulo="Instagram" valor={m.instagram} muda={(v) => set({ instagram: v })} placeholder="@seuperfil" />
        <Texto rotulo="Facebook (opcional)" valor={m.facebook ?? ''} muda={(v) => set({ facebook: v })} placeholder="nome da página" />
        <Texto rotulo="TikTok (opcional)" valor={m.tiktok ?? ''} muda={(v) => set({ tiktok: v })} placeholder="@seuperfil" />
      </div>
      <Texto rotulo="Endereço ou região (opcional)" valor={m.endereco} muda={(v) => set({ endereco: v })} placeholder="Ex.: Rua das Flores, 120 - Centro" />
    </>
  )
}

export function EdPedidos() {
  const { m, set } = useMarca()
  return (
    <>
      <label className="card p-4 flex items-center gap-3 cursor-pointer">
        <input type="checkbox" className="size-6 accent-[var(--c)]" checked={m.aceitandoPedidos} onChange={(e) => set({ aceitandoPedidos: e.target.checked })} />
        <span><b>Estou aceitando pedidos</b><br /><span className="muted text-sm">Desmarque quando a agenda estiver cheia. O cardápio continua aparecendo, mas sem o botão de pedir.</span></span>
      </label>
      {!m.aceitandoPedidos && <Texto rotulo="Aviso pras clientes" valor={m.avisoFechado} muda={(v) => set({ avisoFechado: v })} placeholder="Ex.: Agenda cheia até dia 20. Volte logo!" />}
      <label className="card p-4 flex items-center gap-3 cursor-pointer">
        <input type="checkbox" className="size-6 accent-[var(--c)]" checked={m.fazEntrega} onChange={(e) => set({ fazEntrega: e.target.checked })} />
        <span><b>Faço entrega</b><br /><span className="muted text-sm">Se desmarcar, a cliente só pode escolher retirar.</span></span>
      </label>
      <div className="grid sm:grid-cols-3 gap-4">
        {m.fazEntrega && <Numero rotulo="Taxa de entrega" prefixo="R$" valor={m.taxaEntrega} muda={(n) => set({ taxaEntrega: Math.max(0, n) })} dica="Vazio = grátis ou a combinar." />}
        <Numero rotulo="Pedido mínimo" prefixo="R$" valor={m.pedidoMinimo} muda={(n) => set({ pedidoMinimo: Math.max(0, n) })} dica="Vazio = sem mínimo." />
        <Numero rotulo="Antecedência" sufixo="dias" valor={m.antecedencia} muda={(n) => set({ antecedencia: Math.max(0, Math.min(60, Math.round(n))) })} dica="Quantos dias antes precisa pedir." />
      </div>
    </>
  )
}
