import { useEffect, useState, type ReactNode } from 'react'
import { get, set, del } from 'idb-keyval'
import { ArrowLeft, ArrowRight, CheckCircle2, Download, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, ShieldCheck, WifiOff } from 'lucide-react'
import { hojeISO } from './util'
import './login.css'

/** página de vendas (mesmo endereço do app) */
export const SITE = location.origin + '/'
const CHAVE = 'fornada-licenca'
const CONFERIR_A_CADA = 3 * 864e5 // 3 dias
const SEM_INTERNET_ATE = 30 * 864e5 // funciona até 30 dias sem conferir

export type Licenca = { email: string; aparelho: string; conferidoEm: number }

let atual: Licenca | null = null
/** usado pra publicar o cardápio (o servidor confere de novo) */
export const licencaAtual = () => (atual ? { email: atual.email, aparelho: atual.aparelho } : null)
export const emailAtual = () => atual?.email ?? ''

/** sai da conta neste aparelho (os dados do app continuam guardados aqui) */
export async function sair() {
  await del(CHAVE)
  atual = null
  location.reload()
}

function novoAparelho() {
  const b = new Uint8Array(32)
  crypto.getRandomValues(b)
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}
async function meuAparelho() {
  const a = (await get<string>('fornada-aparelho')) || novoAparelho()
  await set('fornada-aparelho', a)
  return a
}

type Resposta = { status: string; mensagem?: string; email?: string }
async function chamar(url: string, corpo: object): Promise<Resposta> {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
  return r.json()
}

type Situacao = 'carregando' | 'entrar' | 'liberado' | 'bloqueado' | 'offline'

/** lê #/senha/<token> ou #/esqueci */
function rotaLogin() {
  const h = location.hash
  const m = h.match(/^#\/senha\/([a-f0-9]{64})$/)
  if (m) return { tela: 'senha' as const, token: m[1] }
  if (h === '#/esqueci') return { tela: 'esqueci' as const, token: '' }
  return { tela: 'entrar' as const, token: '' }
}

export function Portao({ children }: { children: ReactNode }) {
  const [sit, setSit] = useState<Situacao>('carregando')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    ;(async () => {
      // link de criar senha sempre abre a tela de senha, mesmo já logado
      if (rotaLogin().tela === 'senha') { setSit('entrar'); return }
      const l = (await get<Licenca>(CHAVE)) ?? null
      if (!l?.email) { setSit('entrar'); return }
      atual = l
      const velho = Date.now() - l.conferidoEm
      if (velho < CONFERIR_A_CADA) { setSit('liberado'); return }
      try {
        const r = await chamar('/api/licenca', { email: l.email, aparelho: l.aparelho })
        if (r.status === 'ok') { atual = { ...l, conferidoEm: Date.now() }; await set(CHAVE, atual); setSit('liberado') }
        else if (r.status === 'bloqueada' || r.status === 'nao_encontrado' || r.status === 'limite') { setAviso(r.mensagem ?? ''); setSit('bloqueado') }
        else setSit(velho < SEM_INTERNET_ATE ? 'liberado' : 'offline')
      } catch {
        setSit(velho < SEM_INTERNET_ATE ? 'liberado' : 'offline')
      }
    })()
  }, [])

  if (sit === 'carregando') return <div className="min-h-dvh grid place-items-center"><LoaderCircle className="animate-spin tinta-c" size={32} /></div>
  if (sit === 'liberado') return <>{children}</>
  if (sit === 'entrar') return <Login pronto={() => { history.replaceState(null, '', '/app'); setSit('liberado') }} />
  if (sit === 'offline') return (
    <Caixa icone={<WifiOff size={30} />} titulo="Conecte na internet">
      <p className="muted">Faz um tempinho que o app não confere o seu acesso. Ligue a internet e abra de novo. Seus dados continuam guardados aqui.</p>
      <button className="btn btn-p w-full" onClick={() => location.reload()}>Tentar de novo</button>
    </Caixa>
  )
  return (
    <Caixa icone={<ShieldCheck size={30} />} titulo="Acesso não liberado">
      <p className="muted">{aviso}</p>
      <BaixarDados />
      <a className="btn btn-p w-full" href={SITE}>Garantir meu acesso</a>
      <button className="btn btn-g w-full" onClick={sair}>Entrar com outra conta</button>
    </Caixa>
  )
}

/* ---------------- tela de login (mesmo formato do Tubarão) ---------------- */

function Login({ pronto }: { pronto: () => void }) {
  const [rota, setRota] = useState(rotaLogin)
  useEffect(() => {
    const f = () => setRota(rotaLogin())
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])

  const liberar = async (email: string, aparelho: string) => {
    atual = { email, aparelho, conferidoEm: Date.now() }
    await set(CHAVE, atual)
    pronto()
  }

  return (
    <div className="lg-tela">
      <Filetes />
      <div className="lg-grade">
        <section className="lg-painel" aria-hidden="true">
          <div className="lg-foto" />
          <img className="lg-mascote" src="/marca/heroi.webp" alt="" />
          <div className="lg-painel-txt">
            <span className="lg-marca"><img src="/marca/icone.png" alt="" /> <b>APPFORNADA</b></span>
            <h2 className="lg-h2">Seu negócio <em>sempre quentinho.</em></h2>
            <p>Encomendas, preços, gastos e o seu cardápio online, tudo num lugar só.</p>
            <div className="lg-faixa">
              <div><b>Encomendas</b><span>no dia certo</span></div>
              <div><b>Preço justo</b><span>sem prejuízo</span></div>
              <div><b>Cardápio</b><span>com seu link</span></div>
            </div>
          </div>
        </section>

        <main className="lg-lado">
          <p className="lg-topo">Ainda não tem? <a href={SITE}>Conheça o AppFornada <ArrowRight size={15} /></a></p>
          <div className="lg-form">
            <div className="lg-capa-cel"><img className="lg-mini" src="/marca/heroi.webp" alt="" /><span className="lg-marca lg-marca-cel"><img src="/marca/icone.png" alt="" /> <b>APPFORNADA</b></span></div>
            {rota.tela === 'senha' && <CriarSenha token={rota.token} liberar={liberar} />}
            {rota.tela === 'esqueci' && <Esqueci />}
            {rota.tela === 'entrar' && <Entrar liberar={liberar} />}
          </div>
          <p className="lg-seguro"><ShieldCheck size={15} /> Ambiente seguro, seus dados protegidos.</p>
          <p className="lg-rodape">© {new Date().getFullYear()} AppFornada · appfornada.online</p>
        </main>
      </div>
    </div>
  )
}

function Filetes() {
  return (
    <div className="lg-filetes" aria-hidden="true">
      
    </div>
  )
}

function Campo({ icone, children }: { icone: ReactNode; children: ReactNode }) {
  return <div className="lg-campo">{icone}{children}</div>
}

function CampoSenha({ valor, muda, auto, rotulo, placeholder }: { valor: string; muda: (v: string) => void; auto: string; rotulo: string; placeholder: string }) {
  const [ver, setVer] = useState(false)
  return (
    <label className="lg-rotulo">{rotulo}
      <Campo icone={<LockKeyhole size={19} />}>
        <input type={ver ? 'text' : 'password'} autoComplete={auto} placeholder={placeholder} value={valor} onChange={(e) => muda(e.target.value)} required minLength={6} />
        <button type="button" className="lg-olho" onClick={() => setVer(!ver)} aria-label={ver ? 'Esconder senha' : 'Mostrar senha'}>{ver ? <EyeOff size={19} /> : <Eye size={19} />}</button>
      </Campo>
    </label>
  )
}

function Erro({ msg }: { msg: string }) {
  return msg ? <p className="lg-erro" role="alert">{msg}</p> : null
}

function Entrar({ liberar }: { liberar: (email: string, aparelho: string) => Promise<void> }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [indo, setIndo] = useState(false)
  const [erro, setErro] = useState('')
  const [semSenha, setSemSenha] = useState(false)

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    setIndo(true); setErro(''); setSemSenha(false)
    try {
      const aparelho = await meuAparelho()
      const em = email.trim().toLowerCase()
      const r = await chamar('/api/conta', { acao: 'entrar', email: em, senha, aparelho })
      if (r.status === 'ok') return liberar(em, aparelho)
      setErro(r.mensagem || 'Não deu certo. Tente de novo.')
      if (r.status === 'sem_senha') setSemSenha(true)
    } catch {
      setErro('Sem internet. Conecte e tente de novo.')
    } finally { setIndo(false) }
  }

  return (
    <>
      <p className="lg-sobre">Sua conta</p>
      <h1 className="lg-h1">Que bom te ver de novo</h1>
      <p className="lg-sub">Entre com o e-mail da compra e a sua senha.</p>
      <form onSubmit={enviar} className="lg-campos">
        <label className="lg-rotulo">E-mail
          <Campo icone={<Mail size={19} />}>
            <input type="email" inputMode="email" autoComplete="email" placeholder="seuemail@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Campo>
        </label>
        <CampoSenha rotulo="Senha" valor={senha} muda={setSenha} auto="current-password" placeholder="Sua senha" />
        <div className="lg-linha"><a href="#/esqueci">Esqueci minha senha</a></div>
        <Erro msg={erro} />
        {semSenha && <p className="lg-dica">Toque em <a href="#/esqueci">Esqueci minha senha</a> que a gente manda o link pra criar.</p>}
        <button className="lg-botao" disabled={indo}>{indo ? <LoaderCircle className="animate-spin" size={20} /> : <>Entrar no app <ArrowRight size={19} /></>}</button>
      </form>
    </>
  )
}

function CriarSenha({ token, liberar }: { token: string; liberar: (email: string, aparelho: string) => Promise<void> }) {
  const [senha, setSenha] = useState('')
  const [conf, setConf] = useState('')
  const [indo, setIndo] = useState(false)
  const [erro, setErro] = useState('')

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (senha !== conf) return setErro('As duas senhas não estão iguais.')
    setIndo(true); setErro('')
    try {
      const aparelho = await meuAparelho()
      const r = await chamar('/api/conta', { acao: 'definir', token, senha, aparelho })
      if (r.status === 'ok' && r.email) return liberar(r.email, aparelho)
      setErro(r.mensagem || 'Não deu certo. Tente de novo.')
    } catch {
      setErro('Sem internet. Conecte e tente de novo.')
    } finally { setIndo(false) }
  }

  return (
    <>
      <p className="lg-sobre">Seu acesso</p>
      <h1 className="lg-h1">Crie sua senha</h1>
      <p className="lg-sub">Use pelo menos 6 letras ou números. É com ela que você entra no app.</p>
      <form onSubmit={enviar} className="lg-campos">
        <CampoSenha rotulo="Nova senha" valor={senha} muda={setSenha} auto="new-password" placeholder="Mínimo 6 caracteres" />
        <CampoSenha rotulo="Repita a senha" valor={conf} muda={setConf} auto="new-password" placeholder="Digite de novo" />
        <Erro msg={erro} />
        <button className="lg-botao" disabled={indo}>{indo ? <LoaderCircle className="animate-spin" size={20} /> : <>Salvar e entrar <ArrowRight size={19} /></>}</button>
      </form>
      <a className="lg-voltar" href="#/"><ArrowLeft size={16} /> Já tenho senha</a>
    </>
  )
}

function Esqueci() {
  const [email, setEmail] = useState('')
  const [indo, setIndo] = useState(false)
  const [foi, setFoi] = useState(false)
  const [erro, setErro] = useState('')

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    setIndo(true); setErro('')
    try {
      await chamar('/api/conta', { acao: 'esqueci', email: email.trim().toLowerCase() })
      setFoi(true)
    } catch {
      setErro('Sem internet. Conecte e tente de novo.')
    } finally { setIndo(false) }
  }

  if (foi) return (
    <>
      <CheckCircle2 className="lg-ok" size={44} />
      <h1 className="lg-h1">Confira seu e-mail</h1>
      <p className="lg-sub">Se <b>{email}</b> tiver acesso, enviamos um link pra criar uma nova senha. Ele vale por 2 horas.</p>
      <p className="lg-dica">Não chegou? Olhe a caixa de <b>spam</b> ou <b>lixo eletrônico</b>.</p>
      <a className="lg-voltar" href="#/"><ArrowLeft size={16} /> Voltar pro login</a>
    </>
  )

  return (
    <>
      <p className="lg-sobre">Recuperar acesso</p>
      <h1 className="lg-h1">Esqueceu a senha?</h1>
      <p className="lg-sub">Digite o e-mail da compra. A gente manda um link pra você criar uma nova.</p>
      <form onSubmit={enviar} className="lg-campos">
        <label className="lg-rotulo">E-mail
          <Campo icone={<Mail size={19} />}>
            <input type="email" inputMode="email" autoComplete="email" placeholder="seuemail@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Campo>
        </label>
        <Erro msg={erro} />
        <button className="lg-botao" disabled={indo || !email}>{indo ? <LoaderCircle className="animate-spin" size={20} /> : <>Mandar link <ArrowRight size={19} /></>}</button>
      </form>
      <a className="lg-voltar" href="#/"><ArrowLeft size={16} /> Voltar pro login</a>
    </>
  )
}

/* ---------------- telas de aviso ---------------- */

function BaixarDados() {
  const [tem, setTem] = useState(false)
  useEffect(() => { get('fornada-v1').then((d) => setTem(!!d)) }, [])
  if (!tem) return null
  return (
    <button className="btn btn-s w-full" onClick={async () => {
      const d = await get('fornada-v1')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' }))
      a.download = `fornada-backup-${hojeISO()}.json`
      a.click()
    }}><Download size={18} /> Baixar cópia dos meus dados</button>
  )
}

function Caixa({ icone, titulo, children }: { icone: ReactNode; titulo: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh grid place-items-center p-5">
      <div className="card p-7 w-full max-w-md text-center space-y-4">
        <div className="mx-auto w-fit rounded-full p-4" style={{ background: 'var(--c)', color: 'var(--c-ink)' }}>{icone}</div>
        <h1 className="titulo text-2xl font-extrabold">{titulo}</h1>
        {children}
      </div>
    </div>
  )
}
