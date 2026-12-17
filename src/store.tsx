import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { get, set } from 'idb-keyval'
import { ErroSupabase, sessaoGuardada } from './supabase'
import { baixar, enviar, gravarMeta, guardarCopia, lerMeta, subirFotos, trocarFotos, type Meta, type Remoto } from './nuvem'
import type { Estado } from './tipos'
import { arrumaBlocos, blocosModelo, estadoVazio, novoSite, ROTULOS_PADRAO, seoVazio, temaDe, TIPOS_SITE, type Antigo } from './presets'
import type { LinkCardapio, Marca, Site } from './tipos'

/** sites salvos. Backups antigos tinham um link só (vira o primeiro cardápio);
 *  sites de antes dos blocos viram a página modelo do tipo, com o que ela já tinha escrito */
function sitesDe(x: Partial<Estado> & { link?: LinkCardapio | null }, marca: Marca): Site[] {
  if (Array.isArray(x.sites) && x.sites.length) {
    const lista = x.sites.slice(0, 3)
    return lista.map((s) => {
      const tipo = s.tipo ?? 'cardapio'
      const blocos = Array.isArray(s.blocos) && s.blocos.length ? s.blocos : blocosModelo(tipo, { marca, sites: lista as Site[] }, s as unknown as Antigo)
      return { id: s.id, tipo, nome: s.nome || TIPOS_SITE[tipo].nome, blocos: arrumaBlocos(blocos), whatsFlutuante: s.whatsFlutuante ?? tipo !== 'links', tema: { ...temaDe(marca), ...(s.tema ?? {}) }, logo: s.logo !== undefined ? s.logo : marca.logo, seo: { ...seoVazio(), ...(s.seo ?? {}) }, pub: s.pub ?? null }
    })
  }
  const velho = x.link && typeof x.link.slug === 'string' && typeof x.link.token === 'string' ? x.link : null
  return [{ ...novoSite('cardapio', [], marca), pub: velho }]
}

const CHAVE = 'fornada-v1'

type Ctx = {
  estado: Estado
  muda: (f: (e: Estado) => Estado) => void
  substitui: (e: Estado) => void
}
const C = createContext<Ctx | null>(null)

export function useEstado() {
  const c = useContext(C)
  if (!c) throw new Error('sem estado')
  return c
}

/** garante campos novos em backups antigos */
export function normaliza(x: (Partial<Estado> & { link?: LinkCardapio | null }) | null | undefined): Estado {
  const base = estadoVazio()
  if (!x || typeof x !== 'object') return base
  const rotulos = { ...ROTULOS_PADRAO, ...(x.marca?.rotulos ?? {}) }
  if (rotulos.cardapio === 'Cardápio') rotulos.cardapio = ROTULOS_PADRAO.cardapio // nome antigo vira "Meu site"
  const marca: Marca = { ...base.marca, ...(x.marca ?? {}), rotulos }
  return {
    ...base,
    ...x,
    versao: 1,
    marca,
    materiais: Array.isArray(x.materiais) ? x.materiais : [],
    produtos: Array.isArray(x.produtos) ? x.produtos.map((p) => ({ ...p, selo: p.selo ?? '', vendePor: p.vendePor ?? 'unidade' })) : [],
    gastos: Array.isArray(x.gastos) ? x.gastos : [],
    encomendas: Array.isArray(x.encomendas) ? x.encomendas : [],
    sites: sitesDe(x, marca),
  }
}

type Status = 'salvo' | 'salvando' | 'offline' | 'erro'
export type Nuvem = { status: Status; aviso: string; fechaAviso: () => void }
const N = createContext<Nuvem>({ status: 'salvo', aviso: '', fechaAviso: () => {} })
/** como está o salvamento na nuvem (pra mostrar no menu) */
export const useNuvem = () => useContext(N)

const ESPERA_ENVIO = 1500 // junta várias mudanças seguidas num envio só
const CONFERE_A_CADA = 60_000 // busca o que foi feito em outro aparelho

/** promessa com limite de tempo (internet ruim não trava a abertura) */
const comTempo = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, n) => setTimeout(() => n(new ErroSupabase('sem_internet')), ms))])

type Abertura = { estado: Estado; meta: Meta; enviar: boolean; status: Status }

/** decide com quais dados o app abre: os da nuvem, os do aparelho ou nenhum */
async function abrir(): Promise<Abertura | 'sem_internet'> {
  const [local, meta, sessao] = await Promise.all([get(CHAVE).catch(() => null), lerMeta().catch(() => null), sessaoGuardada()])
  const uid = sessao?.user_id ?? ''
  // dados deste navegador são dela? (sem meta = de antes da nuvem, ficam com quem entrar)
  const localDela = !!local && (!meta || meta.uid === uid)
  const pendente = localDela && (!meta || meta.sujo)
  let remoto: Remoto | null
  try {
    remoto = await comTempo(baixar(), 10_000)
  } catch {
    if (localDela) return { estado: normaliza(local as Estado), meta: meta ?? { uid, versao: 0, sujo: true }, enviar: false, status: 'offline' }
    return 'sem_internet'
  }
  if (remoto) {
    // mudou aqui sem internet e ninguém salvou nada depois: vale o daqui
    if (pendente && meta && meta.uid === uid && meta.versao === remoto.versao) return { estado: normaliza(local as Estado), meta, enviar: true, status: 'salvando' }
    if (pendente) await guardarCopia(local).catch(() => {})
    return { estado: normaliza(remoto.dados), meta: { uid, versao: remoto.versao, sujo: false }, enviar: false, status: 'salvo' }
  }
  // primeira vez na nuvem: sobe o que ela já tinha neste navegador
  if (localDela) return { estado: normaliza(local as Estado), meta: { uid, versao: 0, sujo: true }, enviar: true, status: 'salvando' }
  if (local) await guardarCopia(local).catch(() => {})
  return { estado: estadoVazio(), meta: { uid, versao: 0, sujo: false }, enviar: false, status: 'salvo' }
}

export function Provedor({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado | null>(null)
  const [semInternet, setSemInternet] = useState(false)
  const [status, setStatus] = useState<Status>('salvo')
  const [aviso, setAviso] = useState('')
  const r = useRef({
    meta: { uid: '', versao: 0, sujo: false } as Meta,
    estado: null as Estado | null,
    deFora: false, // a última mudança veio da nuvem (não precisa enviar de volta)
    mudancas: 0,
    enviando: false,
    deNovo: false,
    ultimoEnviado: '',
    tLocal: undefined as number | undefined,
    tEnvio: undefined as number | undefined,
  })

  const fechaAviso = useCallback(() => setAviso(''), [])
  const salvarMeta = (m: Meta) => { r.current.meta = m; gravarMeta(m).catch(() => {}) }

  /** troca tudo pelo que está na nuvem */
  const aplicar = (rem: Remoto) => {
    r.current.deFora = true
    salvarMeta({ ...r.current.meta, versao: rem.versao, sujo: false })
    setEstado(normaliza(rem.dados))
    setStatus('salvo')
  }

  const enviarAgora = async (): Promise<void> => {
    const c = r.current
    if (!c.estado || !c.meta.uid) return
    if (c.enviando) { c.deNovo = true; return }
    window.clearTimeout(c.tEnvio)
    c.enviando = true
    setStatus('salvando')
    const marca = c.mudancas
    try {
      const mapa = await subirFotos(c.estado, c.meta.uid)
      if (mapa.size) { c.deFora = false; setEstado((e) => (e ? trocarFotos(e, mapa) : e)) }
      const dados = trocarFotos(c.estado, mapa)
      const json = JSON.stringify(dados)
      if (json !== c.ultimoEnviado) {
        const versao = await enviar(dados, c.meta.versao)
        c.ultimoEnviado = json
        salvarMeta({ ...c.meta, versao, sujo: c.mudancas !== marca })
      } else salvarMeta({ ...c.meta, sujo: c.mudancas !== marca }) // a nuvem já tem exatamente isso
      setStatus('salvo')
    } catch (e) {
      const cod = e instanceof ErroSupabase ? e.codigo : ''
      if (cod === 'conflito') {
        // outro aparelho salvou antes: fica com o de lá
        const rem = await baixar().catch(() => null)
        if (rem) {
          await guardarCopia(c.estado).catch(() => {})
          aplicar(rem)
          setAviso('Seus dados foram atualizados com o que foi salvo em outro aparelho.')
        }
      } else if (cod === 'sem_internet') {
        setStatus('offline')
        c.tEnvio = window.setTimeout(() => void enviarAgora(), 20_000)
      } else if (cod === 'grande_demais') {
        setStatus('erro')
        setAviso('Seus dados ficaram grandes demais pra salvar na nuvem. Tire algumas fotos e tente de novo.')
      } else {
        setStatus('erro')
        c.tEnvio = window.setTimeout(() => void enviarAgora(), 30_000)
      }
    } finally {
      c.enviando = false
      if (c.deNovo) { c.deNovo = false; void enviarAgora() }
    }
  }

  /** busca o que foi feito em outro aparelho (ou envia o que está pendente aqui) */
  const conferir = async () => {
    const c = r.current
    if (!c.estado || !c.meta.uid || c.enviando) return
    if (c.meta.sujo) return enviarAgora()
    try {
      const rem = await baixar()
      if (rem && rem.versao !== c.meta.versao && !c.meta.sujo && !c.enviando) aplicar(rem)
      setStatus('salvo')
    } catch (e) {
      if (e instanceof ErroSupabase && e.codigo === 'sem_internet') setStatus('offline')
    }
  }

  // abre
  useEffect(() => {
    let vivo = true
    abrir().then((a) => {
      if (!vivo) return
      if (a === 'sem_internet') { setSemInternet(true); return }
      r.current.meta = a.meta
      r.current.deFora = !a.enviar
      if (a.meta.uid) gravarMeta(a.meta).catch(() => {})
      setStatus(a.status)
      setEstado(a.estado)
    })
    return () => { vivo = false }
  }, [])

  // cada mudança: guarda no aparelho na hora e manda pra nuvem logo depois
  useEffect(() => {
    if (!estado) return
    const c = r.current
    c.estado = estado
    const deFora = c.deFora
    c.deFora = false
    window.clearTimeout(c.tLocal)
    c.tLocal = window.setTimeout(() => {
      set(CHAVE, estado).catch(() => setAviso('Não consegui guardar uma cópia neste aparelho. Libere espaço.'))
    }, 250)
    if (deFora) {
      // primeira abertura com dados pendentes: envia
      if (c.meta.sujo) c.tEnvio = window.setTimeout(() => void enviarAgora(), 300)
      return
    }
    c.mudancas++
    if (!c.meta.sujo && c.meta.uid) salvarMeta({ ...c.meta, sujo: true })
    window.clearTimeout(c.tEnvio)
    c.tEnvio = window.setTimeout(() => void enviarAgora(), ESPERA_ENVIO)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado])

  // volta pra aba, volta a internet ou de tempos em tempos: confere a nuvem. Saindo da aba: envia o que falta
  useEffect(() => {
    const vis = () => { if (document.visibilityState === 'visible') void conferir(); else if (r.current.meta.sujo) void enviarAgora() }
    const on = () => void conferir()
    const t = window.setInterval(() => { if (document.visibilityState === 'visible') void conferir() }, CONFERE_A_CADA)
    document.addEventListener('visibilitychange', vis)
    window.addEventListener('online', on)
    window.addEventListener('focus', on)
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', vis); window.removeEventListener('online', on); window.removeEventListener('focus', on) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (semInternet)
    return (
      <div className="min-h-dvh grid place-items-center p-6 text-center">
        <div className="space-y-3 max-w-sm">
          <p className="font-bold">Conecte na internet pra carregar seus dados.</p>
          <button className="btn btn-p" onClick={() => location.reload()}>Tentar de novo</button>
        </div>
      </div>
    )

  if (!estado)
    return (
      <div className="min-h-dvh grid place-items-center text-stone-500">
        <p>Carregando seus dados…</p>
      </div>
    )

  return (
    <C.Provider value={{ estado, muda: (f) => setEstado((e) => (e ? f(e) : e)), substitui: (e) => setEstado(normaliza(e)) }}>
      <N.Provider value={{ status, aviso, fechaAviso }}>{children}</N.Provider>
    </C.Provider>
  )
}
