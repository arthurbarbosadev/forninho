import { useRef, useState, type ReactNode } from 'react'
import { Download, Plus, RotateCcw, Upload, X, Store, Type, Palette, Tags, ShieldCheck, LayoutGrid, BookOpen, ChevronRight, Share, LogOut, UserRound } from 'lucide-react'
import { useEstado, normaliza } from '../store'
import { ROTULOS_PADRAO, estadoVazio } from '../presets'
import type { Marca, Pagina, Tamanho } from '../tipos'
import { Titulo } from '../ui'
import type { Vai } from '../App'
import { EdCores, EdFormato, EdLetras, EdLogo, EdTextos } from './editores'
import { salvarCopia } from '../protecao'
import { emailAtual, sair } from '../licenca'

function Bloco({ icone: I, titulo, sub, children }: { icone: typeof Store; titulo: string; sub?: string; children: ReactNode }) {
  return (
    <section className="card p-5 sm:p-6 space-y-5">
      <div>
        <h2 className="titulo text-xl font-extrabold flex items-center gap-2"><I size={22} className="tinta-c" /> {titulo}</h2>
        {sub && <p className="muted text-sm mt-1">{sub}</p>}
      </div>
      {children}
    </section>
  )
}

function ListaEditavel({ rotulo, itens, muda }: { rotulo: string; itens: string[]; muda: (l: string[]) => void }) {
  const [novo, setNovo] = useState('')
  const add = () => { const t = novo.trim(); if (t && !itens.includes(t)) muda([...itens, t]); setNovo('') }
  return (
    <div>
      <label className="rot">{rotulo}</label>
      <div className="flex flex-wrap gap-2 mb-2">
        {itens.map((c) => (
          <span key={c} className="chip !cursor-default" style={{ background: 'var(--c-suave)' }}>
            {c}
            <button onClick={() => muda(itens.filter((x) => x !== c))} aria-label={`Tirar ${c}`} className="rounded-full hover:bg-black/10 p-0.5"><X size={14} /></button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input className="inp" value={novo} placeholder="Escreva e toque em Adicionar" onChange={(e) => setNovo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="btn btn-s" onClick={add}><Plus size={18} /> Adicionar</button>
      </div>
    </div>
  )
}

export default function Personalizar({ vai }: { vai: Vai }) {
  const { estado, muda, substitui } = useEstado()
  const m = estado.marca
  const set = (p: Partial<Marca>) => muda((e) => ({ ...e, marca: { ...e.marca, ...p } }))
  const arquivo = useRef<HTMLInputElement>(null)

  const baixarBackup = () => salvarCopia(estado)
  const restaurar = async (f: File) => {
    try {
      const dados = JSON.parse(await f.text())
      if (!dados || !dados.marca) throw new Error()
      if (!confirm('Isso vai trocar tudo o que está no app pelos dados do backup. Continuar?')) return
      substitui(normaliza({ ...dados, pronto: true }))
      alert('Pronto! Seus dados foram restaurados.')
    } catch {
      alert('Esse arquivo não é um backup do Seu Forninho.')
    }
  }
  const apagarExemplos = () => {
    if (!confirm('Apagar todas as encomendas, gastos, produtos e materiais? Sua marca e suas cores continuam.')) return
    muda((e) => ({ ...e, materiais: [], produtos: [], gastos: [], encomendas: [] }))
  }
  const recomecar = () => {
    if (!confirm('Apagar TUDO e começar do zero? Isso não tem volta. Baixe um backup antes se quiser guardar.')) return
    substitui(estadoVazio())
  }

  const tamanhos: { v: Tamanho; t: string; px: number }[] = [{ v: 'normal', t: 'Normal', px: 17 }, { v: 'grande', t: 'Grande', px: 19 }, { v: 'enorme', t: 'Bem grande', px: 21 }]
  const paginas = Object.keys(ROTULOS_PADRAO) as Pagina[]

  return (
    <div className="space-y-5">
      <Titulo titulo={m.rotulos.personalizar} sub="Deixe o painel com a sua cara. As cores dos seus sites ficam separadas, no Estilo de cada site." />

      <Bloco icone={Store} titulo="Sua marca">
        <EdLogo />
        <EdTextos comTipo />
      </Bloco>

      <button className="card p-5 w-full text-left flex items-center gap-4 suave" onClick={() => vai('cardapio')}>
        <BookOpen size={28} className="tinta-c shrink-0" />
        <span className="flex-1"><b className="text-lg">Cores, banner e blocos dos seus sites</b><br /><span className="muted text-sm">Cada site tem o próprio estilo, em {m.rotulos.cardapio}. Aqui embaixo é só o painel.</span></span>
        <ChevronRight className="tinta-c" />
      </button>

      <Bloco icone={Palette} titulo="Cores do painel">
        <EdCores />
      </Bloco>

      <Bloco icone={Type} titulo="Letras e tamanho" sub="Achou a letra pequena? Aumente aqui.">
        <div>
          <label className="rot">Tamanho da letra do app</label>
          <div className="grid grid-cols-3 gap-2">
            {tamanhos.map((t) => (
              <button key={t.v} onClick={() => set({ tamanho: t.v })} className="card p-3 font-bold" style={{ fontSize: t.px, borderColor: m.tamanho === t.v ? 'var(--c)' : undefined, borderWidth: 2, background: m.tamanho === t.v ? 'var(--c-suave)' : undefined }} aria-pressed={m.tamanho === t.v}>
                Aa <span className="block text-sm font-bold muted">{t.t}</span>
              </button>
            ))}
          </div>
        </div>
        <EdLetras />
      </Bloco>

      <Bloco icone={LayoutGrid} titulo="Formato">
        <EdFormato />
      </Bloco>

      <Bloco icone={Tags} titulo="Nomes e tipos" sub="Chame as coisas do seu jeito.">
        <div>
          <label className="rot">Nomes do menu</label>
          <div className="grid sm:grid-cols-2 gap-3">
            {paginas.map((p) => (
              <div key={p} className="flex items-center gap-2">
                <span className="muted text-sm w-24 shrink-0">{ROTULOS_PADRAO[p]}</span>
                <input className="inp" value={m.rotulos[p]} onChange={(e) => set({ rotulos: { ...m.rotulos, [p]: e.target.value || ROTULOS_PADRAO[p] } })} />
              </div>
            ))}
          </div>
        </div>
        <ListaEditavel rotulo="Tipos de produto (viram as seções do cardápio)" itens={m.catProdutos} muda={(l) => set({ catProdutos: l })} />
        <ListaEditavel rotulo="Tipos de gasto" itens={m.catGastos} muda={(l) => set({ catGastos: l })} />
      </Bloco>

      <Bloco icone={ShieldCheck} titulo="Seus dados" sub="Tudo fica salvo na sua conta e aparece igual em qualquer celular ou computador em que você entrar. Se quiser, baixe uma cópia também.">
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-p" onClick={baixarBackup}><Download size={20} /> Baixar cópia de segurança</button>
          {typeof navigator.canShare === 'function' && <button className="btn btn-s" onClick={() => salvarCopia(estado, true)}><Share size={20} /> Mandar pro WhatsApp ou Drive</button>}
          <button className="btn btn-s" onClick={() => arquivo.current?.click()}><Upload size={20} /> Restaurar cópia</button>
          <input ref={arquivo} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) restaurar(f) }} />
        </div>
        <div className="flex flex-wrap gap-2 pt-2 border-t linha">
          <button className="btn btn-perigo" onClick={apagarExemplos}>Apagar produtos, encomendas e gastos</button>
          <button className="btn btn-perigo" onClick={recomecar}><RotateCcw size={18} /> Começar do zero</button>
        </div>
      </Bloco>

      <Bloco icone={UserRound} titulo="Sua conta" sub={`Você entrou com ${emailAtual() || 'seu e-mail'}. Ao sair, seus dados continuam salvos na sua conta.`}>
        <button className="btn btn-s" onClick={() => { if (confirm('Sair da conta neste aparelho? Pra voltar, é só entrar com e-mail e senha.')) sair() }}><LogOut size={18} /> Sair da conta</button>
        <button className="btn btn-g" onClick={() => { if (confirm('Sair da conta em TODOS os aparelhos (celular, computador...)? Use isso se perdeu o celular ou acha que alguém entrou na sua conta. Os dados de cada aparelho continuam guardados nele.')) sair(true) }}><ShieldCheck size={18} /> Sair de todos os aparelhos</button>
      </Bloco>
    </div>
  )
}
