import { useEffect, useState } from 'react'
import { Download, Share, ShieldCheck, Smartphone, X } from 'lucide-react'
import { useEstado } from './store'
import { hojeISO } from './util'

/* Proteção dos dados: tudo fica no aparelho, então ajudamos a pessoa a não perder nada. */

type PromptInstalar = Event & { prompt: () => Promise<void> }
let promptInstalar: PromptInstalar | null = null
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptInstalar = e as PromptInstalar })

/** pede ao navegador pra não apagar os dados sozinho */
export function protegerDados() {
  navigator.storage?.persist?.().catch(() => {})
}

const instalado = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const dispensado = (k: string, dias: number) => Date.now() - Number(localStorage.getItem(k) || 0) < dias * 864e5
const dispensar = (k: string) => localStorage.setItem(k, String(Date.now()))

export const marcarBackup = () => localStorage.setItem('fornada-ultimo-backup', String(Date.now()))

/** baixa a cópia, ou abre o "compartilhar" do celular (salvar no WhatsApp, Drive, e-mail…) */
export async function salvarCopia(estado: unknown, compartilhar = false) {
  const nome = `fornada-backup-${hojeISO()}.json`
  const blob = new Blob([JSON.stringify(estado)], { type: 'application/json' })
  const arquivo = new File([blob], nome, { type: 'application/json' })
  if (compartilhar && navigator.canShare?.({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo], title: 'Cópia de segurança do Seu Forninho' }); marcarBackup(); return } catch { /* cancelou */ return }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  marcarBackup()
}

export function AvisosProtecao() {
  const { estado } = useEstado()
  const [, atualiza] = useState(0)
  const [verPassos, setVerPassos] = useState(false)
  useEffect(() => { protegerDados() }, [])

  const mostraInstalar = !instalado() && !dispensado('fornada-instalar', 5)
  const temDados = estado.encomendas.length + estado.produtos.length > 0
  const ultimo = Number(localStorage.getItem('fornada-ultimo-backup') || 0)
  const mostraBackup = temDados && Date.now() - ultimo > 14 * 864e5 && !dispensado('fornada-aviso-backup', 3)
  const podeCompartilhar = typeof navigator.canShare === 'function'

  if (!mostraInstalar && !mostraBackup) return null
  return (
    <div className="space-y-3 mb-5">
      {mostraInstalar && (
        <div className="card p-4 flex gap-3 items-start" style={{ borderColor: 'var(--c)', borderWidth: 2 }}>
          <Smartphone className="tinta-c shrink-0 mt-0.5" size={24} />
          <div className="flex-1 min-w-0 space-y-2">
            <p className="font-extrabold">Coloque o app na tela do seu celular</p>
            <p className="muted text-sm">Fica com ícone, abre mais rápido e {ehIphone() ? 'o iPhone não apaga seus dados.' : 'seus dados ficam mais protegidos.'}</p>
            {promptInstalar ? (
              <button className="btn btn-p" onClick={async () => { await promptInstalar?.prompt(); promptInstalar = null; atualiza((n) => n + 1) }}>Instalar agora</button>
            ) : verPassos ? (
              <ol className="text-sm list-decimal pl-5 space-y-1">
                {ehIphone() ? (
                  <><li>Abra este site no <b>Safari</b>.</li><li>Toque em <b>Compartilhar</b> <Share size={14} className="inline -mt-1" /> (o quadradinho com a setinha).</li><li>Toque em <b>Adicionar à Tela de Início</b> e depois em <b>Adicionar</b>.</li></>
                ) : (
                  <><li>Toque nos <b>3 pontinhos ⋮</b> no canto de cima do navegador.</li><li>Toque em <b>Adicionar à tela inicial</b> (ou <b>Instalar app</b>).</li></>
                )}
              </ol>
            ) : (
              <button className="btn btn-p" onClick={() => setVerPassos(true)}>Me mostra como</button>
            )}
          </div>
          <button className="btn btn-g !min-h-9 !px-2" aria-label="Agora não" onClick={() => { dispensar('fornada-instalar'); atualiza((n) => n + 1) }}><X size={18} /></button>
        </div>
      )}
      {mostraBackup && (
        <div className="card p-4 flex gap-3 items-start">
          <ShieldCheck className="tinta-c shrink-0 mt-0.5" size={24} />
          <div className="flex-1 min-w-0 space-y-2">
            <p className="font-extrabold">Guarde uma cópia dos seus dados</p>
            <p className="muted text-sm">Tudo fica salvo neste aparelho. Se trocar ou perder o celular, a cópia traz tudo de volta. Leva 2 segundos.</p>
            <div className="flex flex-wrap gap-2">
              {podeCompartilhar && <button className="btn btn-p" onClick={async () => { await salvarCopia(estado, true); atualiza((n) => n + 1) }}><Share size={18} /> Salvar no WhatsApp ou Drive</button>}
              <button className={`btn ${podeCompartilhar ? 'btn-g' : 'btn-p'}`} onClick={async () => { await salvarCopia(estado); atualiza((n) => n + 1) }}><Download size={18} /> Baixar cópia</button>
            </div>
          </div>
          <button className="btn btn-g !min-h-9 !px-2" aria-label="Depois" onClick={() => { dispensar('fornada-aviso-backup'); atualiza((n) => n + 1) }}><X size={18} /></button>
        </div>
      )}
    </div>
  )
}
